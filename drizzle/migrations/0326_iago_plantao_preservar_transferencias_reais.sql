CREATE OR REPLACE FUNCTION public.iago_assumir_plantao_padrao(p_contato_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.meta_whatsapp_contatos; v_iago uuid; v_owner uuid; v_original uuid; v_tenant uuid; v_hora int; v_dia int;
BEGIN
 v_hora := extract(hour from now() at time zone 'America/Sao_Paulo');
 v_dia := extract(dow from now() at time zone 'America/Sao_Paulo');
 IF v_dia NOT IN (0,6) AND v_hora >= 8 AND v_hora < 17 THEN RETURN false; END IF;
 SELECT * INTO c FROM public.meta_whatsapp_contatos WHERE id=p_contato_id FOR UPDATE;
 IF NOT FOUND OR c.folder_id IS NOT NULL THEN RETURN false; END IF;
 SELECT e.user_id INTO v_owner FROM public.meta_whatsapp_etiquetas e WHERE e.id='45a84789-38ec-4612-addc-7cb58832aafb' AND e.ativa;
 IF v_owner IS NULL OR NOT EXISTS(SELECT 1 FROM public.meta_whatsapp_instances i WHERE i.id=c.instancia_id AND i.user_id=v_owner) THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.meta_whatsapp_instances i JOIN public.user_whatsapp_instances u ON u.id=i.uazapi_instance_id WHERE i.id=c.instancia_id AND u.iago_desativado) THEN RETURN false; END IF;
 SELECT user_id INTO v_iago FROM public.iago_config WHERE ativo=true LIMIT 1;
 IF v_iago IS NULL OR NOT EXISTS(SELECT 1 FROM public.meta_inbox_default_members WHERE user_id=v_iago AND COALESCE(admin,false)=false) THEN RETURN false; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.meta_atendimento_fila f JOIN public.profiles p ON p.id=f.user_id JOIN public.user_permissions u ON u.user_id=f.user_id WHERE f.user_id=v_iago AND f.etiqueta_id='45a84789-38ec-4612-addc-7cb58832aafb' AND f.tenant_id=c.tenant_id AND f.ativo AND COALESCE(p.ativo,true) AND u.atende_inbox_meta) THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.iago_conversa_estado s WHERE s.contato_id=c.id AND (s.optout OR COALESCE((s.contexto->>'pagamento_informado')::boolean,false))) THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.meta_whatsapp_mensagens m WHERE m.instancia_id=c.instancia_id AND m.telefone=c.telefone AND m.direcao='saida' AND m.template_nome IS NULL AND m.user_id IS NOT NULL AND m.user_id<>v_iago AND m.origem_envio IS DISTINCT FROM 'iago' AND m.criado_em>now()-interval '10 minutes') THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.meta_whatsapp_mensagens m WHERE m.instancia_id=c.instancia_id AND m.telefone=c.telefone AND m.direcao='saida' AND m.template_nome IS NULL AND m.user_id IS NOT NULL AND m.user_id<>v_iago AND m.origem_envio IS DISTINCT FROM 'iago' AND m.criado_em>now()-interval '24 hours' AND (lower(m.tipo_conteudo) IN ('document','documento') OR m.conteudo ~* '\.pdf\y|br\.gov\.bcb\.pix|linha digit[aá]vel|pix copia e cola|segue (o )?boleto' OR m.conteudo ~ '\d{5}[.\s]?\d{5}\s?\d{5}[.\s]?\d{6}\s?\d{5}[.\s]?\d{6}\s?\d\s?\d{14}')) THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.iago_conversa_estado s WHERE s.contato_id=c.id AND s.contexto->>'transferencia_humana_definitiva'='true' AND (COALESCE(s.contexto->>'ultimo_motivo','') !~* '^cliente solicitou (falar com atendente( humano)?|atendimento humano)$' OR NOT EXISTS(SELECT 1 FROM public.meta_whatsapp_mensagens m WHERE m.instancia_id=c.instancia_id AND m.telefone=c.telefone AND m.direcao='entrada' AND m.criado_em>now()-interval '24 hours' AND m.conteudo ~* '^\s*falar\s+com\s+(o\s+)?atendente\s*[.!]?\s*$' AND NOT EXISTS(SELECT 1 FROM public.meta_whatsapp_mensagens x WHERE x.instancia_id=c.instancia_id AND x.telefone=c.telefone AND x.criado_em>m.criado_em AND (x.direcao='saida' OR (x.direcao='entrada' AND x.conteudo ~* 'quero.*humano|pessoa real|me transfere|prefiro.*atendente')))))) THEN RETURN false; END IF;
 SELECT ce.etiqueta_id INTO v_original FROM public.meta_whatsapp_contato_etiquetas ce JOIN public.meta_whatsapp_etiquetas e ON e.id=ce.etiqueta_id WHERE ce.contato_id=c.id AND e.nome ILIKE 'Atendente:%' AND ce.etiqueta_id<>'45a84789-38ec-4612-addc-7cb58832aafb' ORDER BY ce.criado_em,ce.id LIMIT 1;
 IF v_original IS NOT NULL THEN
 INSERT INTO public.iago_plantao_transferencia(contato_id,etiqueta_original_id,folder_id,assumido_em,devolvido_em) VALUES(c.id,v_original,NULL,now(),NULL) ON CONFLICT(contato_id) DO UPDATE SET etiqueta_original_id=CASE WHEN iago_plantao_transferencia.devolvido_em IS NULL THEN iago_plantao_transferencia.etiqueta_original_id ELSE excluded.etiqueta_original_id END, assumido_em=CASE WHEN iago_plantao_transferencia.devolvido_em IS NULL THEN iago_plantao_transferencia.assumido_em ELSE excluded.assumido_em END,devolvido_em=NULL;
 END IF;
 DELETE FROM public.meta_whatsapp_contato_etiquetas ce USING public.meta_whatsapp_etiquetas e WHERE ce.contato_id=c.id AND e.id=ce.etiqueta_id AND e.nome ILIKE 'Atendente:%' AND e.id<>'45a84789-38ec-4612-addc-7cb58832aafb';
 INSERT INTO public.meta_whatsapp_contato_etiquetas(contato_id,etiqueta_id,origem,tenant_id) VALUES(c.id,'45a84789-38ec-4612-addc-7cb58832aafb','auto_atendente',c.tenant_id) ON CONFLICT(contato_id,etiqueta_id) DO NOTHING;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.iago_assumir_plantao_padrao(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.iago_assumir_plantao_padrao(uuid) TO service_role;