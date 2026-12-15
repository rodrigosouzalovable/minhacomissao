CREATE OR REPLACE FUNCTION public.proteger_dias_atraso_acordo() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE v_dados jsonb; v_dias integer;
BEGIN
  IF auth.role() = 'service_role' OR coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN
    IF NEW.dias_atraso IS DISTINCT FROM OLD.dias_atraso THEN
      RAISE EXCEPTION 'Somente o administrador pode alterar os dias de atraso.' USING ERRCODE = '42501';
    END IF;
  ELSIF auth.uid() IS NOT NULL AND NEW.empresa IS DISTINCT FROM 'ume_novo_mundo' THEN
    v_dados := public.novo_acordo_dados_sftp(NEW.cliente_cpf);
    v_dias := (v_dados->>'dias_atraso')::integer;
    IF v_dias IS NOT NULL AND NEW.dias_atraso IS DISTINCT FROM v_dias THEN
      RAISE EXCEPTION 'Os dias de atraso devem corresponder ao valor detectado na carteira. Atualize o CPF ou solicite ao administrador.' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END $function$;