CREATE OR REPLACE FUNCTION public.meta_inbox_pode_limpar_apos(c public.meta_whatsapp_contatos, referencia timestamptz,p_dias integer)
RETURNS boolean LANGUAGE sql STABLE SET search_path=public AS $fn$
 SELECT p_dias IN (7,30) AND c.ultima_msg_entrada_em IS NULL AND c.fixado=false AND c.nao_lido=0
 AND c.ultima_mensagem_em<=referencia-make_interval(days=>p_dias)
 AND length(public.phone_suffix8(c.telefone))=8
 AND EXISTS(SELECT 1 FROM public.meta_whatsapp_instances i WHERE i.id=c.instancia_id AND i.user_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb')
 -- Never erase a shared/duplicated thread through suffix matching.
 AND NOT EXISTS(SELECT 1 FROM public.meta_whatsapp_contatos d WHERE d.instancia_id=c.instancia_id AND public.phone_suffix8(d.telefone)=public.phone_suffix8(c.telefone) AND d.id<>c.id)
 AND EXISTS(SELECT 1 FROM public.meta_whatsapp_mensagens m WHERE m.instancia_id=c.instancia_id AND public.phone_suffix8(m.telefone)=public.phone_suffix8(c.telefone) AND m.direcao='saida' AND m.template_nome IS NOT NULL)
 AND NOT EXISTS(SELECT 1 FROM public.meta_whatsapp_mensagens m WHERE m.instancia_id=c.instancia_id AND public.phone_suffix8(m.telefone)=public.phone_suffix8(c.telefone) AND (m.direcao IS DISTINCT FROM 'saida' OR m.template_nome IS NULL OR m.timestamp_msg>referencia-make_interval(days=>p_dias) OR m.origem_envio IN ('humano','iago')))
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
REVOKE ALL ON FUNCTION public.meta_inbox_pode_limpar_apos(public.meta_whatsapp_contatos,timestamptz,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.meta_inbox_pode_limpar_apos(public.meta_whatsapp_contatos,timestamptz,integer) TO service_role;

CREATE OR REPLACE FUNCTION public.meta_inbox_pode_limpar(c public.meta_whatsapp_contatos,referencia timestamptz)
RETURNS boolean LANGUAGE sql STABLE SET search_path=public AS $$ SELECT public.meta_inbox_pode_limpar_apos(c,referencia,30) $$;
REVOKE ALL ON FUNCTION public.meta_inbox_pode_limpar(public.meta_whatsapp_contatos,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.meta_inbox_pode_limpar(public.meta_whatsapp_contatos,timestamptz) TO service_role;
CREATE OR REPLACE FUNCTION public.meta_inbox_faxina_pode_limpar(c public.meta_whatsapp_contatos,referencia timestamptz)
RETURNS boolean LANGUAGE sql STABLE SET search_path=public AS $$ SELECT public.meta_inbox_pode_limpar_apos(c,referencia,7) $$;
REVOKE ALL ON FUNCTION public.meta_inbox_faxina_pode_limpar(public.meta_whatsapp_contatos,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.meta_inbox_faxina_pode_limpar(public.meta_whatsapp_contatos,timestamptz) TO service_role;
