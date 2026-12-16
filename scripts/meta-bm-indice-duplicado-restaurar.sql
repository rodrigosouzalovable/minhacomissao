-- Rollback source; apply through a migration only if a regression is measured.
CREATE INDEX IF NOT EXISTS idx_meta_envios_instancia_date
 ON public.meta_whatsapp_envios_log(instancia_id,enviado_em DESC);