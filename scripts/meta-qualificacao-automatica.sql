-- Event-driven owner-only classification. Tokens are one-time internal capabilities, never client-readable.
ALTER TABLE public.meta_whatsapp_contatos ADD COLUMN IF NOT EXISTS qualificacao_auto_em timestamptz;
ALTER TABLE public.meta_contato_qualificacao ADD COLUMN IF NOT EXISTS origem text NOT NULL DEFAULT 'manual';
CREATE TABLE public.meta_qualificacao_auto_config (
 owner_id uuid PRIMARY KEY,
 ativo boolean NOT NULL DEFAULT false,
 pausado boolean NOT NULL DEFAULT false,
 motivo_pausa text,
 atualizado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.meta_qualificacao_auto_config TO authenticated;
GRANT ALL ON public.meta_qualificacao_auto_config TO service_role;
ALTER TABLE public.meta_qualificacao_auto_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY meta_auto_config_owner ON public.meta_qualificacao_auto_config FOR SELECT TO authenticated
 USING(owner_id=(select auth.uid()) AND owner_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb');
CREATE POLICY meta_auto_config_update ON public.meta_qualificacao_auto_config FOR UPDATE TO authenticated
 USING(owner_id=(select auth.uid()) AND owner_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb') WITH CHECK(owner_id=(select auth.uid()));
INSERT INTO public.meta_qualificacao_auto_config(owner_id) VALUES('ee649720-b8ce-47a2-859e-100a3a9ae6bb');
CREATE TABLE public.meta_qualificacao_auto_estado (
 contato_id uuid PRIMARY KEY REFERENCES public.meta_whatsapp_contatos(id) ON DELETE CASCADE,
 versao bigint NOT NULL DEFAULT 0,
 processada bigint NOT NULL DEFAULT 0,
 mensagem_id uuid,
 token uuid NOT NULL DEFAULT gen_random_uuid(),
 lease_id uuid,
 lease_ate timestamptz,
 status text NOT NULL DEFAULT 'pendente',
 qualificacao text,
 evidencia text,
 erro text,
 atualizado_em timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.meta_qualificacao_auto_estado TO service_role;
GRANT SELECT(contato_id,versao,processada,status,qualificacao,evidencia,erro,atualizado_em) ON public.meta_qualificacao_auto_estado TO authenticated;
ALTER TABLE public.meta_qualificacao_auto_estado ENABLE ROW LEVEL SECURITY;
CREATE POLICY meta_auto_estado_owner ON public.meta_qualificacao_auto_estado FOR SELECT TO authenticated
 USING((select auth.uid())='ee649720-b8ce-47a2-859e-100a3a9ae6bb');
-- Current daily qualification reads use this index; partner reports retain created_at.
CREATE INDEX meta_qualificacao_atualizada_idx ON public.meta_contato_qualificacao(updated_at,contato_id);
CREATE FUNCTION public.meta_auto_qualificacao_elegivel(p_contato uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM meta_whatsapp_contatos c JOIN meta_whatsapp_instances i ON i.id=c.instancia_id
 LEFT JOIN meta_inbox_folders f ON f.id=c.folder_id
 WHERE c.id=p_contato AND i.user_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb'
 AND (c.folder_id IS NULL OR f.owner_id=i.user_id) AND c.origem_aquecimento IS NULL
 AND c.telefone !~ '(@g.us|status@broadcast|@newsletter)' AND length(phone_suffix8(c.telefone))=8
 AND NOT EXISTS(SELECT 1 FROM meta_instance_parceiros p WHERE p.instancia_id=i.id));
$$;
CREATE FUNCTION public.meta_auto_qualificacao_disparar(p_contato uuid,p_hops int DEFAULT 3) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s meta_qualificacao_auto_estado;
BEGIN
 IF p_hops<0 OR p_hops>3 THEN RETURN; END IF;
 SELECT * INTO s FROM meta_qualificacao_auto_estado WHERE contato_id=p_contato;
 IF NOT FOUND OR s.versao<=s.processada OR NOT meta_auto_qualificacao_elegivel(p_contato) THEN RETURN; END IF;
 IF NOT EXISTS(SELECT 1 FROM meta_qualificacao_auto_config WHERE ativo AND NOT pausado) THEN RETURN; END IF;
 PERFORM net.http_post(
  url:='https://cymdrkeukockakfzjeen.supabase.co/functions/v1/meta-qualificacao-webhook',
  headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||s.token),
  body:=jsonb_build_object('contato_id',p_contato,'hops',p_hops), timeout_milliseconds:=10000);
END; $$;
CREATE FUNCTION public.meta_auto_qualificacao_enfileirar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE cid uuid; em_execucao boolean;
BEGIN
 IF NEW.timestamp_msg < date_trunc('day',now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo'
 OR NEW.telefone ~ '(@g.us|status@broadcast|@newsletter)' OR NEW.direcao NOT IN ('entrada','saida')
 OR NEW.tipo_conteudo IN ('system','notification','status','reaction','reacao') THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND NEW.conteudo IS NOT DISTINCT FROM OLD.conteudo AND NEW.transcricao IS NOT DISTINCT FROM OLD.transcricao THEN RETURN NEW; END IF;
 IF NOT EXISTS(SELECT 1 FROM meta_qualificacao_auto_config WHERE ativo AND NOT pausado) THEN RETURN NEW; END IF;
 SELECT c.id INTO cid FROM meta_whatsapp_contatos c WHERE c.instancia_id=NEW.instancia_id
 AND phone_suffix8(c.telefone)=phone_suffix8(NEW.telefone) ORDER BY c.atualizado_em DESC,c.id LIMIT 1;
 IF cid IS NULL OR NOT meta_auto_qualificacao_elegivel(cid) THEN RETURN NEW; END IF;
 INSERT INTO meta_qualificacao_auto_estado(contato_id,versao,mensagem_id) VALUES(cid,1,NEW.id)
 ON CONFLICT(contato_id) DO UPDATE SET versao=meta_qualificacao_auto_estado.versao+1,mensagem_id=NEW.id,
 token=gen_random_uuid(),status='pendente',atualizado_em=now()
 RETURNING lease_ate>now() INTO em_execucao;
 IF NOT coalesce(em_execucao,false) THEN PERFORM meta_auto_qualificacao_disparar(cid,3); END IF;
 RETURN NEW;
EXCEPTION WHEN OTHERS THEN
 RAISE WARNING 'Automatic qualification enqueue failed: %',SQLSTATE;
 RETURN NEW; -- classification never interrupts message ingestion
END; $$;
CREATE TRIGGER meta_auto_qualificacao_mensagem AFTER INSERT OR UPDATE OF conteudo,transcricao ON public.meta_whatsapp_mensagens
 FOR EACH ROW EXECUTE FUNCTION public.meta_auto_qualificacao_enfileirar();
CREATE FUNCTION public.meta_auto_qualificacao_claim(p_contato uuid,p_token uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s meta_qualificacao_auto_estado; l uuid:=gen_random_uuid();
BEGIN
 IF NOT meta_auto_qualificacao_elegivel(p_contato) THEN RETURN NULL; END IF;
 IF NOT EXISTS(SELECT 1 FROM meta_qualificacao_auto_config WHERE ativo AND NOT pausado) THEN RETURN NULL; END IF;
 SELECT * INTO s FROM meta_qualificacao_auto_estado WHERE contato_id=p_contato FOR UPDATE;
 IF NOT FOUND OR s.token<>p_token OR s.versao<=s.processada OR s.lease_ate>now() THEN RETURN NULL; END IF;
 UPDATE meta_qualificacao_auto_estado SET lease_id=l,lease_ate=now()+interval '5 minutes',status='analisando',erro=NULL WHERE contato_id=p_contato;
 RETURN jsonb_build_object('lease',l);
END; $$;
CREATE FUNCTION public.meta_auto_qualificacao_contexto(p_contato uuid,p_lease uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c meta_whatsapp_contatos; s meta_qualificacao_auto_estado; mensagens jsonb; catalogo jsonb; manuais jsonb; financeiras jsonb:='{}'; empresa_alvo text;
BEGIN
 SELECT * INTO s FROM meta_qualificacao_auto_estado WHERE contato_id=p_contato AND lease_id=p_lease AND lease_ate>now();
 IF NOT FOUND OR s.processada>=s.versao OR NOT meta_auto_qualificacao_elegivel(p_contato) THEN RETURN NULL; END IF;
 IF NOT EXISTS(SELECT 1 FROM meta_qualificacao_auto_config WHERE ativo AND NOT pausado) THEN RETURN NULL; END IF;
 SELECT * INTO c FROM meta_whatsapp_contatos WHERE id=p_contato;
 SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.timestamp_msg,m.id),'[]') INTO mensagens FROM
 (SELECT id,direcao,left(coalesce(transcricao,conteudo,''),1600) AS texto,tipo_conteudo,timestamp_msg,origem_envio,template_nome FROM meta_whatsapp_mensagens
 WHERE instancia_id=c.instancia_id AND phone_suffix8(telefone)=phone_suffix8(c.telefone)
 AND timestamp_msg>=now()-interval '7 days' AND tipo_conteudo NOT IN ('system','notification','status','reaction','reacao')
 ORDER BY timestamp_msg DESC,id DESC LIMIT 24) m;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',q.id,'nome',q.nome,'parent_id',q.parent_id)),'[]') INTO catalogo
 FROM meta_qualificacoes q WHERE q.ativo AND (q.user_id IS NULL OR q.user_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb');
 SELECT coalesce(jsonb_agg(q.nome),'[]') INTO manuais FROM meta_contato_qualificacao x JOIN meta_qualificacoes q ON q.id=x.qualificacao_id
 WHERE x.contato_id=p_contato AND x.origem='manual' AND q.parent_id IS NULL;
 empresa_alvo:=CASE lower(c.credor) WHEN 'ume' THEN 'mundo_da_moda' WHEN 'odres_cred' THEN 'odres_cred' WHEN 'odres cred' THEN 'odres_cred' WHEN 'novo_mundo' THEN 'ume_novo_mundo' ELSE NULL END;
 IF c.cpf ~ '^\d{11}$' AND empresa_alvo IS NOT NULL THEN
 SELECT jsonb_build_object('acordo_confirmado',a.status IN ('ativo','quitado'),
 'pagamento_confirmado',a.status='quitado' AND EXISTS(SELECT 1 FROM pagamentos p WHERE p.acordo_id=a.id AND p.status='pago')
 AND NOT EXISTS(SELECT 1 FROM pagamentos p WHERE p.acordo_id=a.id AND p.status IS DISTINCT FROM 'pago'),
 'boleto_atrasado',a.status='ativo' AND EXISTS(SELECT 1 FROM pagamentos p WHERE p.acordo_id=a.id AND p.status IS DISTINCT FROM 'pago' AND p.data_prevista<(now() AT TIME ZONE 'America/Sao_Paulo')::date)) INTO financeiras
 FROM acordos a WHERE a.cliente_cpf=c.cpf AND a.empresa=empresa_alvo AND a.status IN ('ativo','quitado')
 AND (a.user_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb' OR a.termo_meta_contato_id=c.id)
 ORDER BY a.criado_em DESC,a.id LIMIT 1;
 END IF;
 RETURN jsonb_build_object('versao',s.versao,'mensagens',mensagens,'catalogo',catalogo,'manuais',manuais,'financeiras',coalesce(financeiras,'{}'));
END; $$;
CREATE FUNCTION public.meta_auto_qualificacao_aplicar(p_contato uuid,p_lease uuid,p_versao bigint,p_ids uuid[],p_evidencia text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s meta_qualificacao_auto_estado; q_nome text; manual boolean;
BEGIN
 SELECT * INTO s FROM meta_qualificacao_auto_estado WHERE contato_id=p_contato FOR UPDATE;
 IF NOT FOUND OR s.lease_id IS DISTINCT FROM p_lease OR s.lease_ate<=now() OR s.versao<>p_versao
 OR NOT meta_auto_qualificacao_elegivel(p_contato) OR NOT EXISTS(SELECT 1 FROM meta_qualificacao_auto_config WHERE ativo AND NOT pausado) THEN RETURN false; END IF;
 IF coalesce(array_length(p_ids,1),0)>4 THEN RAISE EXCEPTION 'Invalid qualification'; END IF;
 IF EXISTS(SELECT 1 FROM unnest(p_ids) x WHERE NOT EXISTS(SELECT 1 FROM meta_qualificacoes q WHERE q.id=x AND q.ativo AND (q.user_id IS NULL OR q.user_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb'))) THEN RAISE EXCEPTION 'Invalid qualification'; END IF;
 SELECT EXISTS(SELECT 1 FROM meta_contato_qualificacao x JOIN meta_qualificacoes q ON q.id=x.qualificacao_id WHERE x.contato_id=p_contato AND x.origem='manual' AND q.parent_id IS NULL) INTO manual;
 SELECT nome INTO q_nome FROM meta_qualificacoes WHERE id=ANY(p_ids) AND parent_id IS NULL LIMIT 1;
 IF NOT manual AND q_nome IS NOT NULL THEN
 DELETE FROM meta_contato_qualificacao WHERE contato_id=p_contato AND origem IN ('automatica','iago') AND NOT(qualificacao_id=ANY(p_ids));
 INSERT INTO meta_contato_qualificacao(contato_id,qualificacao_id,user_id,origem,created_at,updated_at)
 SELECT p_contato,x,'ee649720-b8ce-47a2-859e-100a3a9ae6bb','automatica',now(),now() FROM unnest(p_ids) x
 ON CONFLICT(contato_id,qualificacao_id) DO UPDATE SET updated_at=now() WHERE meta_contato_qualificacao.origem<>'manual';
 -- Existing Inbox channel observes this; no new subscriptions and unread is untouched.
 UPDATE meta_whatsapp_contatos SET atualizado_em=now(),qualificacao_auto_em=now() WHERE id=p_contato;
 END IF;
 UPDATE meta_qualificacao_auto_estado SET processada=p_versao,status=CASE WHEN manual THEN 'manual_preservada' WHEN q_nome IS NULL THEN 'sem_evidencia' ELSE 'concluido' END,
 qualificacao=q_nome,evidencia=left(p_evidencia,300),atualizado_em=now() WHERE contato_id=p_contato;
 RETURN true;
END; $$;
CREATE FUNCTION public.meta_auto_qualificacao_liberar(p_contato uuid,p_lease uuid,p_hops int,p_erro text DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE restante boolean;
BEGIN
 UPDATE meta_qualificacao_auto_estado SET lease_id=NULL,lease_ate=NULL,
 erro=left(p_erro,300),status=CASE WHEN p_erro IS NOT NULL THEN 'erro' ELSE status END WHERE contato_id=p_contato AND lease_id=p_lease
 RETURNING versao>processada INTO restante;
 IF restante AND p_hops>0 AND p_erro IS NULL THEN PERFORM meta_auto_qualificacao_disparar(p_contato,p_hops-1); END IF;
END; $$;
REVOKE ALL ON FUNCTION public.meta_auto_qualificacao_elegivel(uuid),public.meta_auto_qualificacao_disparar(uuid,int),public.meta_auto_qualificacao_enfileirar(),public.meta_auto_qualificacao_claim(uuid,uuid),public.meta_auto_qualificacao_contexto(uuid,uuid),public.meta_auto_qualificacao_aplicar(uuid,uuid,bigint,uuid[],text),public.meta_auto_qualificacao_liberar(uuid,uuid,int,text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.meta_auto_qualificacao_elegivel(uuid),public.meta_auto_qualificacao_disparar(uuid,int),public.meta_auto_qualificacao_claim(uuid,uuid),public.meta_auto_qualificacao_contexto(uuid,uuid),public.meta_auto_qualificacao_aplicar(uuid,uuid,bigint,uuid[],text),public.meta_auto_qualificacao_liberar(uuid,uuid,int,text) TO service_role;

CREATE FUNCTION public.meta_auto_qualificacao_primeiro_contato() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE m uuid;
BEGIN
 IF NOT meta_auto_qualificacao_elegivel(NEW.id) OR NOT EXISTS(SELECT 1 FROM meta_qualificacao_auto_config WHERE ativo AND NOT pausado) THEN RETURN NEW; END IF;
 SELECT id INTO m FROM meta_whatsapp_mensagens WHERE instancia_id=NEW.instancia_id AND phone_suffix8(telefone)=phone_suffix8(NEW.telefone)
 AND timestamp_msg>=date_trunc('day',now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo'
 AND tipo_conteudo NOT IN ('system','notification','status','reaction','reacao') ORDER BY timestamp_msg DESC,id DESC LIMIT 1;
 IF m IS NOT NULL THEN
 INSERT INTO meta_qualificacao_auto_estado(contato_id,versao,mensagem_id) VALUES(NEW.id,1,m) ON CONFLICT DO NOTHING;
 IF FOUND THEN PERFORM meta_auto_qualificacao_disparar(NEW.id,3); END IF;
 END IF;
 RETURN NEW;
EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Automatic first-contact qualification failed: %',SQLSTATE; RETURN NEW;
END; $$;
CREATE TRIGGER meta_auto_qualificacao_primeiro AFTER INSERT ON public.meta_whatsapp_contatos FOR EACH ROW EXECUTE FUNCTION public.meta_auto_qualificacao_primeiro_contato();
CREATE FUNCTION public.meta_auto_qualificacao_ativa(p_contato uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT meta_auto_qualificacao_elegivel(p_contato) AND EXISTS(SELECT 1 FROM meta_qualificacao_auto_config WHERE ativo);
$$;
REVOKE ALL ON FUNCTION public.meta_auto_qualificacao_primeiro_contato(),public.meta_auto_qualificacao_ativa(uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.meta_auto_qualificacao_ativa(uuid) TO service_role;
