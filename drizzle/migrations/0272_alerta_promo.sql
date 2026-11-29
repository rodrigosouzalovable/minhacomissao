CREATE TABLE public.alerta_promo_config (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  instance_id uuid,
  grupo_jid text,
  grupo_nome text,
  buscas text[] NOT NULL DEFAULT ARRAY['air fryer','fone bluetooth','smartwatch','kit ferramentas','organizador cozinha'],
  desconto_minimo int NOT NULL DEFAULT 20,
  preco_maximo numeric,
  max_posts_dia int NOT NULL DEFAULT 12,
  aprovacao_manual boolean NOT NULL DEFAULT true,
  afiliado_parametros text,
  ativo boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.alerta_promo_config (id) VALUES (1);

CREATE TABLE public.alerta_promo_produtos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ml_id text NOT NULL UNIQUE,
  titulo text NOT NULL,
  preco numeric NOT NULL,
  preco_original numeric,
  desconto int,
  imagem text,
  permalink text NOT NULL,
  link_afiliado text,
  frete_gratis boolean DEFAULT false,
  full_envio boolean DEFAULT false,
  busca text,
  mensagem text,
  status text NOT NULL DEFAULT 'pendente',
  erro text,
  postado_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX alerta_promo_produtos_status_idx ON public.alerta_promo_produtos (status, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.alerta_promo_config TO authenticated;
GRANT ALL ON public.alerta_promo_config TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.alerta_promo_produtos TO authenticated;
GRANT ALL ON public.alerta_promo_produtos TO service_role;

ALTER TABLE public.alerta_promo_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerta_promo_produtos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins gerenciam config alerta promo" ON public.alerta_promo_config
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins gerenciam produtos alerta promo" ON public.alerta_promo_produtos
  FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));