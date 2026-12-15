CREATE OR REPLACE FUNCTION public.proteger_dias_atraso_acordo()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_dados jsonb; v_dias integer;
BEGIN
  IF auth.role() = 'service_role' OR coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN
    IF NEW.dias_atraso IS DISTINCT FROM OLD.dias_atraso THEN
      RAISE EXCEPTION 'Somente o administrador pode alterar os dias de atraso.' USING ERRCODE = '42501';
    END IF;
  ELSIF auth.uid() IS NOT NULL THEN
    v_dados := public.novo_acordo_dados_sftp(NEW.cliente_cpf);
    v_dias := (v_dados->>'dias_atraso')::integer;
    IF v_dias IS NOT NULL AND NEW.dias_atraso IS DISTINCT FROM v_dias THEN
      RAISE EXCEPTION 'Os dias de atraso devem corresponder ao valor detectado na carteira. Atualize o CPF ou solicite ao administrador.' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.proteger_dias_atraso_acordo() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER ab_proteger_dias_atraso_acordo BEFORE INSERT OR UPDATE ON public.acordos FOR EACH ROW EXECUTE FUNCTION public.proteger_dias_atraso_acordo();
CREATE OR REPLACE FUNCTION public.editar_dias_atraso_acordo_proprio(p_acordo_id uuid, p_dias_atraso integer)
RETURNS public.acordos LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_acordo public.acordos%ROWTYPE; v_pct numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION 'Somente o administrador pode alterar os dias de atraso.' USING ERRCODE = '42501';
  END IF;
  IF p_dias_atraso IS NULL OR p_dias_atraso < 0 OR p_dias_atraso > 9999 THEN
    RAISE EXCEPTION 'Dias de atraso inválidos.' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_acordo FROM public.acordos WHERE id = p_acordo_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Acordo não encontrado.' USING ERRCODE = '22023'; END IF;
  IF v_acordo.dias_atraso = p_dias_atraso THEN RETURN v_acordo; END IF;
  v_pct := public.percentual_comissao_por_atraso(p_dias_atraso);
  PERFORM set_config('app.edicao_pagamento_global', 'sim', true);
  UPDATE public.pagamentos SET comissao_parcela = round(valor_parcela * v_pct / 100.0, 2) WHERE acordo_id = p_acordo_id;
  UPDATE public.acordos SET dias_atraso = p_dias_atraso, percentual_comissao = v_pct,
    comissao_total = (SELECT coalesce(sum(comissao_parcela), 0) FROM public.pagamentos WHERE acordo_id = p_acordo_id)
  WHERE id = p_acordo_id RETURNING * INTO v_acordo;
  PERFORM set_config('app.edicao_pagamento_global', '', true);
  RETURN v_acordo;
END $$;
REVOKE ALL ON FUNCTION public.editar_dias_atraso_acordo_proprio(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.editar_dias_atraso_acordo_proprio(uuid, integer) TO authenticated;