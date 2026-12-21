-- One permanent claim per conversation; failures/unknown acceptance are never auto-retried.
ALTER TABLE public.iago_config ADD COLUMN aviso_espera_ativo boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.iago_config.aviso_espera_ativo IS 'Explicit owner approval for the final-hour Meta window notice; disabled by default.';
CREATE TABLE public.iago_avisos_espera (
 contato_id uuid PRIMARY KEY REFERENCES public.meta_whatsapp_contatos(id) ON DELETE CASCADE,
 reservado_em timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'reservado' CHECK (status IN ('reservado','enviado','falha','cancelado')),
 mensagem_id text
);
GRANT ALL ON public.iago_avisos_espera TO service_role;
REVOKE ALL ON public.iago_avisos_espera FROM anon, authenticated;
ALTER TABLE public.iago_avisos_espera ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.iago_avisos_espera IS 'Service-only, permanent deduplication for the PADRAO final-hour Meta window notice; no customer data exposed.';

CREATE OR REPLACE FUNCTION public.iago_aviso_espera_elegiveis(p_contato_id uuid DEFAULT NULL,
 p_antes_em timestamptz DEFAULT NULL, p_antes_id uuid DEFAULT NULL)
RETURNS SETOF public.meta_whatsapp_contatos
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT c.* FROM public.meta_whatsapp_contatos c
 JOIN public.meta_whatsapp_instances i ON i.id=c.instancia_id
 LEFT JOIN public.iago_conversa_estado e ON e.contato_id=c.id
 CROSS JOIN LATERAL (
   SELECT translate(lower(COALESCE(NULLIF(m.transcricao,''),m.conteudo,'')),
     'áàãâéêíóôõúüç','aaaaeeiooouuc') AS texto
   FROM public.meta_whatsapp_mensagens m
   WHERE m.instancia_id=c.instancia_id AND m.telefone=c.telefone AND m.direcao='entrada'
   ORDER BY m.criado_em DESC LIMIT 1
 ) entrada
 WHERE c.folder_id IS NULL AND c.arquivado=false AND c.nao_lido>0
 AND (p_contato_id IS NULL OR c.id=p_contato_id)
 AND (p_antes_em IS NULL OR (c.ultima_mensagem_em,c.id)<(p_antes_em,p_antes_id))
 AND c.ultima_mensagem_em >= now()-interval '24 hours'
 AND c.ultima_msg_entrada_em > now()-interval '24 hours'
 AND c.ultima_msg_entrada_em <= now()-interval '23 hours'
 AND (c.ultima_msg_saida_em IS NULL OR c.ultima_msg_saida_em<c.ultima_msg_entrada_em)
 AND i.ativo=true AND COALESCE(i.provider,'meta')<>'uazapi'
 AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=i.user_id AND r.role='admin')
 AND NOT EXISTS (SELECT 1 FROM public.user_permissions p WHERE p.user_id=i.user_id AND p.parceiro_meta=true)
 AND COALESCE(e.optout,false)=false
 AND entrada.texto<>''
 AND entrada.texto !~ '^(sair|parar|pare|stop|cancelar)( |$)'
 AND entrada.texto !~ '(numero errado|telefone errado|nao sou (o |a )?cliente|nao e (o |a )?cliente|nao conheco|mensagem automatica|estou ausente|nao estamos disponiveis|agradecemos sua mensagem|em breve retornar)'
 AND entrada.texto !~ '^(ja )?(paguei|quitei)( |$)'
 AND NOT EXISTS (SELECT 1 FROM public.meta_contato_qualificacao cq
   JOIN public.meta_qualificacoes q ON q.id=cq.qualificacao_id
   WHERE cq.contato_id=c.id AND q.nome IN ('Não é o Cliente','Alega Pagamento','Já Pagou'))
 AND COALESCE(e.etapa,'') NOT IN ('numero_errado','falecido','optout','pagamento_informado')
 AND COALESCE(e.contexto->>'pagamento_informado','false')<>'true'
 AND regexp_replace(COALESCE(c.cpf,''),'\D','','g')<>'01694121720'
 AND NOT EXISTS (SELECT 1 FROM public.meta_destinatario_supressao s
   WHERE s.telefone_sufixo=right(regexp_replace(COALESCE(c.telefone,''),'\D','','g'),8))
 AND NOT EXISTS (SELECT 1 FROM public.iago_avisos_espera a WHERE a.contato_id=c.id)
 ORDER BY c.ultima_mensagem_em DESC,c.id LIMIT 30;
$$;
CREATE OR REPLACE FUNCTION public.iago_aviso_espera_reservar(p_contato_id uuid)
RETURNS SETOF uuid LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=public AS $$
 INSERT INTO public.iago_avisos_espera(contato_id)
 SELECT id FROM public.iago_aviso_espera_elegiveis(p_contato_id)
 ON CONFLICT (contato_id) DO NOTHING RETURNING contato_id;
$$;
REVOKE ALL ON FUNCTION public.iago_aviso_espera_elegiveis(uuid,timestamptz,uuid),public.iago_aviso_espera_reservar(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iago_aviso_espera_elegiveis(uuid,timestamptz,uuid),public.iago_aviso_espera_reservar(uuid) TO service_role;
