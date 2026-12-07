CREATE TABLE public.iago_boleto_envio_diario (
  cpf text NOT NULL,
  dia date NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (cpf, dia)
);
GRANT ALL ON public.iago_boleto_envio_diario TO service_role;
ALTER TABLE public.iago_boleto_envio_diario ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.iago_reservar_boleto_diario(p_cpf text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  INSERT INTO public.iago_boleto_envio_diario(cpf, dia)
  VALUES (p_cpf, (now() AT TIME ZONE 'America/Sao_Paulo')::date)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n > 0;
END $$;

CREATE OR REPLACE FUNCTION public.iago_liberar_boleto_diario(p_cpf text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.iago_boleto_envio_diario
  WHERE cpf = p_cpf AND dia = (now() AT TIME ZONE 'America/Sao_Paulo')::date;
$$;

REVOKE EXECUTE ON FUNCTION public.iago_reservar_boleto_diario(text) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.iago_liberar_boleto_diario(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iago_reservar_boleto_diario(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.iago_liberar_boleto_diario(text) TO service_role;