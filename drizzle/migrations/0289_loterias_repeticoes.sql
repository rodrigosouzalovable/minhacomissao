CREATE TABLE public.loterias_repeticoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  palpite_id uuid NOT NULL REFERENCES public.loterias_palpites(id) ON DELETE CASCADE,
  modalidade text NOT NULL,
  concurso integer NOT NULL,
  aviso_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (palpite_id, concurso)
);
GRANT SELECT ON public.loterias_repeticoes TO authenticated;
GRANT ALL ON public.loterias_repeticoes TO service_role;
ALTER TABLE public.loterias_repeticoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins veem repeticoes" ON public.loterias_repeticoes FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE INDEX loterias_palpites_mod_concurso_idx ON public.loterias_palpites (modalidade, concurso DESC);