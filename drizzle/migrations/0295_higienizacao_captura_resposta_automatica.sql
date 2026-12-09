CREATE OR REPLACE FUNCTION public.higienizacao_classificar_resposta(p_texto text) RETURNS text[] LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$
DECLARE t text;
BEGIN
 t := regexp_replace(translate(lower(left(coalesce(p_texto,''),4000)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '\s+', ' ', 'g');
 IF t ~ 'nao sou (obrigad|caloteir|inadimpl|devedor)' THEN RETURN NULL; END IF;
 IF (t ~ 'nao conheco' AND t ~ '\m(acordo|divida|empresa|odres|ume|loja|boleto)\M' AND t !~ '\m(pessoa|senhor|senhora|cliente|ninguem|esse cara)\M') OR (t ~ 'pessoa errada' AND t ~ '(mandar.{0,15}boleto|meu e.mail|eu.{0,10}pagar|minha divida)') THEN
  RETURN ARRAY['revisar','Contestação — conferir identidade'];
 END IF;
 IF t ~ '\m(nao (sou (o|a) (cliente|pessoa|titular)|conheco|me chamo)|numero (errado|equivocado)|pessoa errada|nao e (o|a) (cliente|pessoa)|esse numero nao (e|pertence)|nao pertence a|desconheco (essa|esta|esse|este) (pessoa|cliente)|nao (tem|existe) (ninguem|nenhum cliente) com esse nome)\M' THEN
  RETURN ARRAY['confirmado','Não é/não conhece o cliente'];
 END IF;
 IF t ~ '\m(sou|trabalho como) vendedor(a)?\M' AND t ~ '\m(numero|telefone|cadastr|cliente)\M' THEN RETURN ARRAY['revisar','Vendedor/loja — conferir vínculo']; END IF;
 IF t ~ '(casa do celular|loja de celular)' AND t ~ '(agradece (o|seu)|bem.vindo|como podemos ajudar|estamos felizes com seu contato)' THEN RETURN ARRAY['revisar','Resposta comercial de loja']; END IF;
 IF t ~ '\m(nao sou|engano|desconheco|nao e ele|nao e ela|chip novo|comprei (esse|este) chip)\M' THEN RETURN ARRAY['revisar','Possível contato errado']; END IF;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.higienizacao_classificar_resposta(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.higienizacao_classificar_resposta(text) TO service_role;

CREATE OR REPLACE FUNCTION public.higienizacao_guardar_resposta_automatica() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_class text[]; v_user uuid; v_contato public.meta_whatsapp_contatos%ROWTYPE; v_suffix text; v_cpf text; v_carteira text;
BEGIN
 IF NEW.direcao IS DISTINCT FROM 'entrada' OR NEW.instancia_id IS NULL OR coalesce(NEW.conteudo,'')='' OR coalesce(NEW.telefone,'') ~ '(@g\.us|broadcast|status)' THEN RETURN NEW; END IF;
 v_class := public.higienizacao_classificar_resposta(NEW.conteudo);
 IF v_class IS NULL THEN RETURN NEW; END IF;
 v_suffix := public.phone_suffix8(NEW.telefone);
 IF length(v_suffix) IS DISTINCT FROM 8 THEN RETURN NEW; END IF;
 SELECT i.user_id INTO v_user FROM public.meta_whatsapp_instances i WHERE i.id=NEW.instancia_id AND i.partner_client_id IS NULL;
 IF v_user IS NULL OR NOT public.has_role(v_user,'admin'::public.app_role) THEN RETURN NEW; END IF;
 SELECT c.* INTO v_contato FROM public.meta_whatsapp_contatos c WHERE c.instancia_id=NEW.instancia_id AND public.phone_suffix8(c.telefone)=v_suffix AND c.cpf IS NOT NULL ORDER BY c.atualizado_em DESC LIMIT 1;
 IF NOT FOUND THEN RETURN NEW; END IF;
 v_cpf:=public.cpf_normalize(v_contato.cpf);
 SELECT c.carteira INTO v_carteira FROM public.ume_carteira_clientes c WHERE c.cpf=v_cpf AND c.carteira IN ('201845262','217490215');
 IF v_carteira IS NULL THEN RETURN NEW; END IF;
 INSERT INTO public.higienizacao_contatos_inbox(user_id,cpf,telefone,telefone_sufixo,credor,status,motivo,evidencia,origem,instancia_id,contato_id,mensagem_id,identificado_em)
 VALUES(v_user,v_cpf,NEW.telefone,v_suffix,CASE WHEN v_carteira='201845262' THEN 'UME' ELSE 'ODRES CRED' END,v_class[1],v_class[2],left(NEW.conteudo,2000),'resposta_automatica',NEW.instancia_id,v_contato.id,NEW.id,coalesce(NEW.timestamp_msg,NEW.criado_em,now()))
 ON CONFLICT(user_id,cpf,telefone_sufixo,credor) DO UPDATE SET status=EXCLUDED.status,motivo=EXCLUDED.motivo,evidencia=EXCLUDED.evidencia,origem=EXCLUDED.origem,contato_id=EXCLUDED.contato_id,mensagem_id=EXCLUDED.mensagem_id,identificado_em=EXCLUDED.identificado_em
 WHERE (higienizacao_contatos_inbox.status <> 'confirmado' OR EXCLUDED.status='confirmado') AND EXCLUDED.identificado_em >= higienizacao_contatos_inbox.identificado_em AND higienizacao_contatos_inbox.origem <> 'marcacao_manual';
 RETURN NEW;
EXCEPTION WHEN OTHERS THEN
 RAISE WARNING 'higienizacao_capture_failed sqlstate=%', SQLSTATE;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.higienizacao_guardar_resposta_automatica() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER higienizacao_resposta_automatica AFTER INSERT ON public.meta_whatsapp_mensagens FOR EACH ROW WHEN (NEW.direcao='entrada') EXECUTE FUNCTION public.higienizacao_guardar_resposta_automatica();
COMMENT ON FUNCTION public.higienizacao_guardar_resposta_automatica() IS 'Owner-admin evidence-only automatic capture authorized 2026-12-09. Indexed instance/suffix and CPF lookup only after conservative text classification; never changes suppression, sends messages or prevents message ingestion.';