CREATE OR REPLACE FUNCTION public.cobmais_resumo()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v jsonb;
BEGIN
  IF NOT public.cobmais_pode_acessar() THEN RAISE EXCEPTION 'Sem permissão para a aba COBMAIS'; END IF;
  SELECT jsonb_build_object(
    'ume', count(*) FILTER (WHERE carteira = '201845262'),
    'odres', count(*) FILTER (WHERE carteira = '217490215'),
    'total', count(*) FILTER (WHERE carteira IN ('201845262','217490215')),
    'ultimo_lote', max(data_lote))
  INTO v FROM ume_carteira_clientes;
  RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.cobmais_resumo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cobmais_resumo() TO authenticated;