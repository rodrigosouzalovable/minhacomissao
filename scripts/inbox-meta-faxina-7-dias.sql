-- Separate one-time cursor; dry run until backup has been confirmed.
CREATE TABLE public.meta_inbox_faxina_estado (LIKE public.meta_inbox_limpeza_estado INCLUDING ALL);
ALTER TABLE public.meta_inbox_faxina_estado ADD COLUMN referencia timestamptz NOT NULL DEFAULT now(), ADD COLUMN simulacao boolean NOT NULL DEFAULT true, ADD COLUMN concluido boolean NOT NULL DEFAULT false;
GRANT ALL ON public.meta_inbox_faxina_estado TO service_role;
REVOKE ALL ON public.meta_inbox_faxina_estado FROM anon,authenticated;
ALTER TABLE public.meta_inbox_faxina_estado ENABLE ROW LEVEL SECURITY;
INSERT INTO public.meta_inbox_faxina_estado(id) VALUES(true);
CREATE OR REPLACE FUNCTION public.meta_inbox_faxina_pode_limpar(c public.meta_whatsapp_contatos, referencia timestamptz)
RETURNS boolean LANGUAGE sql STABLE SET search_path=public AS $fn$
 SELECT c.ultima_msg_entrada_em IS NULL AND c.fixado=false AND c.nao_lido=0
 AND c.ultima_mensagem_em<=referencia-interval '7 days'
 AND length(public.phone_suffix8(c.telefone))=8
 AND EXISTS(SELECT 1 FROM public.meta_whatsapp_instances i WHERE i.id=c.instancia_id AND i.user_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb')
 -- Never erase a shared/duplicated thread through suffix matching.
 AND NOT EXISTS(SELECT 1 FROM public.meta_whatsapp_contatos d WHERE d.instancia_id=c.instancia_id AND public.phone_suffix8(d.telefone)=public.phone_suffix8(c.telefone) AND d.id<>c.id)
 AND EXISTS(SELECT 1 FROM public.meta_whatsapp_mensagens m WHERE m.instancia_id=c.instancia_id AND public.phone_suffix8(m.telefone)=public.phone_suffix8(c.telefone) AND m.direcao='saida' AND m.template_nome IS NOT NULL)
 AND NOT EXISTS(SELECT 1 FROM public.meta_whatsapp_mensagens m WHERE m.instancia_id=c.instancia_id AND public.phone_suffix8(m.telefone)=public.phone_suffix8(c.telefone) AND (m.direcao IS DISTINCT FROM 'saida' OR m.template_nome IS NULL OR m.timestamp_msg>referencia-interval '7 days' OR m.origem_envio IN ('humano','iago')))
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
REVOKE ALL ON FUNCTION public.meta_inbox_faxina_pode_limpar(public.meta_whatsapp_contatos,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.meta_inbox_faxina_pode_limpar(public.meta_whatsapp_contatos,timestamptz) TO service_role;

CREATE OR REPLACE FUNCTION public.meta_inbox_faxina_lote(limite integer DEFAULT 1000)
RETURNS jsonb LANGUAGE plpgsql SET search_path=public SET statement_timeout='20s' SET lock_timeout='1s' AS $fn$
<<lote>>
DECLARE
 s public.meta_inbox_faxina_estado%ROWTYPE;
 c public.meta_whatsapp_contatos%ROWTYPE;
 inicio timestamptz:=clock_timestamp();
 ref timestamptz;
 examinadas integer:=0; removidas integer:=0; msgs integer:=0; n integer;
 limite_seguro integer:=LEAST(GREATEST(COALESCE(limite,1000),1),5000);
BEGIN
 IF NOT pg_try_advisory_xact_lock(610302026) THEN RETURN jsonb_build_object('pulado','execucao_em_andamento'); END IF;
 SELECT * INTO s FROM public.meta_inbox_faxina_estado WHERE id=true FOR UPDATE;
 ref:=s.referencia;
 IF s.concluido THEN RETURN jsonb_build_object('concluido',true); END IF;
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
  IF public.meta_inbox_faxina_pode_limpar(c,ref) THEN
   IF NOT s.simulacao THEN
   DELETE FROM public.meta_whatsapp_mensagens m
   WHERE m.instancia_id=c.instancia_id AND public.phone_suffix8(m.telefone)=public.phone_suffix8(c.telefone);
   GET DIAGNOSTICS n=ROW_COUNT; msgs:=msgs+n;
   DELETE FROM public.meta_whatsapp_contatos WHERE id=c.id;
   END IF;
   removidas:=removidas+1;
  END IF;
 END LOOP;
 IF examinadas=0 THEN s.concluido:=true; END IF;
 UPDATE public.meta_inbox_faxina_estado SET concluido=s.concluido,cursor_em=s.cursor_em,cursor_id=s.cursor_id,
  executado_em=clock_timestamp(),examinadas=lote.examinadas,
  removidas=lote.removidas,mensagens_removidas=msgs,
  protegidas=lote.examinadas-lote.removidas,
  total_removidas=total_removidas+lote.removidas,
  duracao_ms=(extract(epoch FROM clock_timestamp()-inicio)*1000)::integer WHERE id=true;
 RETURN jsonb_build_object('concluido',s.concluido,'simulacao',s.simulacao,'examinadas',examinadas,'removidas',removidas,'mensagens_removidas',msgs,'protegidas',examinadas-removidas);
END;
$fn$;
REVOKE ALL ON FUNCTION public.meta_inbox_faxina_lote(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.meta_inbox_faxina_lote(integer) TO service_role;
