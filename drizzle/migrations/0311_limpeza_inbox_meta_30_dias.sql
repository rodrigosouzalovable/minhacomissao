-- Daily owner-only retention. No campaign/financial evidence is cascaded away.
CREATE INDEX IF NOT EXISTS meta_limpeza_antigos_idx ON public.meta_whatsapp_contatos(instancia_id, ultima_mensagem_em, id)
 WHERE ultima_msg_entrada_em IS NULL AND fixado=false AND nao_lido=0;
CREATE INDEX IF NOT EXISTS meta_limpeza_acordos_termo_idx ON public.acordos(termo_meta_contato_id) WHERE termo_meta_contato_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS meta_limpeza_devedor_termo_idx ON public.acordos_devedor(termo_meta_contato_id) WHERE termo_meta_contato_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS meta_limpeza_acordos_tel_idx ON public.acordos(public.phone_suffix8(cliente_telefone));
CREATE INDEX IF NOT EXISTS meta_limpeza_devedor_tel_idx ON public.acordos_devedor(public.phone_suffix8(cliente_telefone));
CREATE INDEX IF NOT EXISTS meta_limpeza_devedor_cpf_idx ON public.acordos_devedor(public.cpf_normalize(devedor_cpf));
CREATE INDEX IF NOT EXISTS meta_limpeza_retornos_cpf_idx ON public.retornos(public.cpf_normalize(cliente_cpf));
CREATE INDEX IF NOT EXISTS meta_limpeza_retornos_tel_idx ON public.retornos(public.phone_suffix8(cliente_telefone));
CREATE INDEX IF NOT EXISTS meta_limpeza_retornos_contato_idx ON public.retornos(meta_contato_id) WHERE meta_contato_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS meta_limpeza_chamadas_contato_idx ON public.whatsapp_chamadas(contato_id) WHERE contato_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS meta_limpeza_recuperacao_contato_idx ON public.meta_recuperacao_log(contato_id) WHERE contato_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS meta_limpeza_higiene_contato_idx ON public.higienizacao_contatos_inbox(contato_id) WHERE contato_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS meta_limpeza_higiene_msg_idx ON public.higienizacao_contatos_inbox(mensagem_id) WHERE mensagem_id IS NOT NULL;

CREATE TABLE public.meta_inbox_limpeza_estado (
 id boolean PRIMARY KEY DEFAULT true CHECK(id),
 cursor_em timestamptz,
 cursor_id uuid,
 executado_em timestamptz,
 examinadas integer NOT NULL DEFAULT 0,
 removidas integer NOT NULL DEFAULT 0,
 mensagens_removidas integer NOT NULL DEFAULT 0,
 protegidas integer NOT NULL DEFAULT 0,
 total_removidas bigint NOT NULL DEFAULT 0,
 duracao_ms integer NOT NULL DEFAULT 0
);
GRANT ALL ON public.meta_inbox_limpeza_estado TO service_role;
ALTER TABLE public.meta_inbox_limpeza_estado ENABLE ROW LEVEL SECURITY;
INSERT INTO public.meta_inbox_limpeza_estado(id) VALUES (true);

CREATE OR REPLACE FUNCTION public.meta_inbox_pode_limpar(c public.meta_whatsapp_contatos, referencia timestamptz)
RETURNS boolean LANGUAGE sql STABLE SET search_path=public AS $fn$
 SELECT c.ultima_msg_entrada_em IS NULL AND c.fixado=false AND c.nao_lido=0
 AND c.ultima_mensagem_em<=referencia-interval '30 days'
 AND length(public.phone_suffix8(c.telefone))=8
 AND EXISTS(SELECT 1 FROM public.meta_whatsapp_instances i WHERE i.id=c.instancia_id AND i.user_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb')
 -- Never erase a shared/duplicated thread through suffix matching.
 AND NOT EXISTS(SELECT 1 FROM public.meta_whatsapp_contatos d WHERE d.instancia_id=c.instancia_id AND public.phone_suffix8(d.telefone)=public.phone_suffix8(c.telefone) AND d.id<>c.id)
 AND EXISTS(SELECT 1 FROM public.meta_whatsapp_mensagens m WHERE m.instancia_id=c.instancia_id AND public.phone_suffix8(m.telefone)=public.phone_suffix8(c.telefone) AND m.direcao='saida' AND m.template_nome IS NOT NULL)
 AND NOT EXISTS(SELECT 1 FROM public.meta_whatsapp_mensagens m WHERE m.instancia_id=c.instancia_id AND public.phone_suffix8(m.telefone)=public.phone_suffix8(c.telefone) AND (m.direcao IS DISTINCT FROM 'saida' OR m.template_nome IS NULL OR m.timestamp_msg>referencia-interval '30 days' OR m.origem_envio IN ('humano','iago')))
 AND NOT EXISTS(SELECT 1 FROM public.meta_mensagem_custos k WHERE k.contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.meta_whatsapp_mensagens m JOIN public.meta_mensagem_custos k ON k.mensagem_id=m.id WHERE m.instancia_id=c.instancia_id AND public.phone_suffix8(m.telefone)=public.phone_suffix8(c.telefone))
 AND NOT EXISTS(SELECT 1 FROM public.acordos a WHERE a.termo_meta_contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.acordos a WHERE public.phone_suffix8(a.cliente_telefone)=public.phone_suffix8(c.telefone))
 AND NOT EXISTS(SELECT 1 FROM public.acordos a WHERE c.cpf IS NOT NULL AND public.cpf_normalize(a.cliente_cpf)=public.cpf_normalize(c.cpf))
 AND NOT EXISTS(SELECT 1 FROM public.acordos_devedor a WHERE a.termo_meta_contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.acordos_devedor a WHERE public.phone_suffix8(a.cliente_telefone)=public.phone_suffix8(c.telefone))
 AND NOT EXISTS(SELECT 1 FROM public.acordos_devedor a WHERE c.cpf IS NOT NULL AND public.cpf_normalize(a.devedor_cpf)=public.cpf_normalize(c.cpf))
 AND NOT EXISTS(SELECT 1 FROM public.retornos r WHERE c.cpf IS NOT NULL AND public.cpf_normalize(r.cliente_cpf)=public.cpf_normalize(c.cpf))
 AND NOT EXISTS(SELECT 1 FROM public.retornos r WHERE r.meta_contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.retornos r WHERE public.phone_suffix8(r.cliente_telefone)=public.phone_suffix8(c.telefone))
 AND NOT EXISTS(SELECT 1 FROM public.whatsapp_chamadas a WHERE a.contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.meta_recuperacao_log a WHERE a.contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.meta_contato_qualificacao a WHERE a.contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.meta_whatsapp_contato_etiquetas a WHERE a.contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.meta_ia_conversas_estado a WHERE a.contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.clara_conversa_estado a WHERE a.contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.meta_call_permissions a WHERE a.contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.iago_conversa_estado a WHERE a.contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.higienizacao_contatos_inbox a WHERE a.contato_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM public.meta_whatsapp_mensagens m JOIN public.higienizacao_contatos_inbox a ON a.mensagem_id=m.id WHERE m.instancia_id=c.instancia_id AND public.phone_suffix8(m.telefone)=public.phone_suffix8(c.telefone));
$fn$;
REVOKE ALL ON FUNCTION public.meta_inbox_pode_limpar(public.meta_whatsapp_contatos,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.meta_inbox_pode_limpar(public.meta_whatsapp_contatos,timestamptz) TO service_role;

CREATE OR REPLACE FUNCTION public.meta_inbox_limpar_lote(limite integer DEFAULT 1000)
RETURNS jsonb LANGUAGE plpgsql SET search_path=public SET statement_timeout='20s' SET lock_timeout='1s' AS $fn$
<<lote>>
DECLARE
 s public.meta_inbox_limpeza_estado%ROWTYPE;
 c public.meta_whatsapp_contatos%ROWTYPE;
 inicio timestamptz:=clock_timestamp();
 ref timestamptz:=now();
 examinadas integer:=0; removidas integer:=0; msgs integer:=0; n integer;
 limite_seguro integer:=LEAST(GREATEST(COALESCE(limite,1000),1),1000);
BEGIN
 IF NOT pg_try_advisory_xact_lock(610302026) THEN RETURN jsonb_build_object('pulado','execucao_em_andamento'); END IF;
 SELECT * INTO s FROM public.meta_inbox_limpeza_estado WHERE id=true FOR UPDATE;
 FOR c IN
  SELECT candidato.* FROM public.meta_whatsapp_contatos candidato
  JOIN public.meta_whatsapp_instances i ON i.id=candidato.instancia_id
  WHERE i.user_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb'
   AND candidato.ultima_msg_entrada_em IS NULL AND candidato.fixado=false AND candidato.nao_lido=0
   AND candidato.ultima_mensagem_em<=ref-interval '30 days'
   AND (s.cursor_em IS NULL OR (candidato.ultima_mensagem_em,candidato.id)>(s.cursor_em,s.cursor_id))
  ORDER BY candidato.ultima_mensagem_em,candidato.id LIMIT limite_seguro FOR UPDATE OF candidato SKIP LOCKED
 LOOP
  EXIT WHEN clock_timestamp()-inicio>interval '12 seconds';
  examinadas:=examinadas+1; s.cursor_em:=c.ultima_mensagem_em; s.cursor_id:=c.id;
  IF public.meta_inbox_pode_limpar(c,ref) THEN
   DELETE FROM public.meta_whatsapp_mensagens m
   WHERE m.instancia_id=c.instancia_id AND public.phone_suffix8(m.telefone)=public.phone_suffix8(c.telefone);
   GET DIAGNOSTICS n=ROW_COUNT; msgs:=msgs+n;
   DELETE FROM public.meta_whatsapp_contatos WHERE id=c.id;
   removidas:=removidas+1;
  END IF;
 END LOOP;
 IF examinadas=0 THEN s.cursor_em:=NULL; s.cursor_id:=NULL; END IF;
 UPDATE public.meta_inbox_limpeza_estado SET cursor_em=s.cursor_em,cursor_id=s.cursor_id,
  executado_em=clock_timestamp(),examinadas=lote.examinadas,
  removidas=lote.removidas,mensagens_removidas=msgs,
  protegidas=lote.examinadas-lote.removidas,
  total_removidas=total_removidas+lote.removidas,
  duracao_ms=(extract(epoch FROM clock_timestamp()-inicio)*1000)::integer WHERE id=true;
 RETURN jsonb_build_object('examinadas',examinadas,'removidas',removidas,'mensagens_removidas',msgs,'protegidas',examinadas-removidas);
END;
$fn$;
REVOKE ALL ON FUNCTION public.meta_inbox_limpar_lote(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.meta_inbox_limpar_lote(integer) TO service_role;
