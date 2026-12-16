CREATE INDEX IF NOT EXISTS idx_meta_mensagens_instancia_suffix
 ON public.meta_whatsapp_mensagens(instancia_id,public.phone_suffix8(telefone));
CREATE INDEX IF NOT EXISTS idx_meta_mensagens_inst_criado
 ON public.meta_whatsapp_mensagens(instancia_id,criado_em DESC);