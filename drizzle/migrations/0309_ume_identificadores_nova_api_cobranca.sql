ALTER TABLE public.acordos ADD COLUMN IF NOT EXISTS ume_renegotiation_id text;
ALTER TABLE public.pagamentos ADD COLUMN IF NOT EXISTS ume_payment_id text;
COMMENT ON COLUMN public.acordos.ume_renegotiation_id IS 'Identificador da renegociação na API external-integrations da UME.';
COMMENT ON COLUMN public.pagamentos.ume_payment_id IS 'Identificador da parcela do acordo na API external-integrations da UME.';