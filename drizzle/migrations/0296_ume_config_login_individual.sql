CREATE TABLE public.ume_config_global (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  login_individual_obrigatorio boolean NOT NULL DEFAULT false,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.ume_config_global (id, login_individual_obrigatorio) VALUES (true, false);
ALTER TABLE public.ume_config_global ENABLE ROW LEVEL SECURITY;
GRANT SELECT, UPDATE ON public.ume_config_global TO authenticated;
GRANT ALL ON public.ume_config_global TO service_role;
CREATE POLICY "staff le config ume" ON public.ume_config_global FOR SELECT TO authenticated
  USING (public.is_staff_member(auth.uid()));
CREATE POLICY "admin altera config ume" ON public.ume_config_global FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));