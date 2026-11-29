CREATE TABLE public.alerta_promo_ml_token (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  access_token text,
  refresh_token text,
  expira_em timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.alerta_promo_ml_token TO service_role;
ALTER TABLE public.alerta_promo_ml_token ENABLE ROW LEVEL SECURITY;