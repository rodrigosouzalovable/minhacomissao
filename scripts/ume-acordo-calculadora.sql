CREATE OR REPLACE FUNCTION public.registrar_acordo_ume_api(p_dados jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := nullif(p_dados->>'solicitanteId', '')::uuid;
  v_operador uuid;
  v_cpf text := regexp_replace(coalesce(p_dados->>'cpf', ''), '\D', '', 'g');
  v_nome text := upper(trim(coalesce(p_dados->>'nome', '')));
  v_telefone text := regexp_replace(coalesce(p_dados->>'telefone', ''), '\D', '', 'g');
  v_empresa text := p_dados->>'empresa';
  v_renegociacao text := trim(coalesce(p_dados->>'renegotiationId', ''));
  v_total numeric;
  v_parcelas integer;
  v_primeiro date;
  v_dias integer;
  v_pct numeric;
  v_centavos integer;
  v_base integer;
  v_valor numeric;
  v_comissao_total numeric := 0;
  v_acordo_id uuid;
  v_existente uuid;
  v_numero integer;
  v_payment text;
  v_vencimento date;
  v_data_oficial date;
  v_valor_oficial numeric;
  v_ultimo_dia integer;
  v_pagamentos jsonb := p_dados->'payments';
  v_origem text := CASE WHEN p_dados->>'origem' = 'inbox' THEN 'Inbox' ELSE 'Calculadora UME' END;
BEGIN
  IF v_uid IS NULL OR NOT COALESCE(public.is_staff_member(v_uid), false) THEN
    RAISE EXCEPTION 'Acesso não autorizado' USING ERRCODE = '42501';
  END IF;
  IF v_cpf !~ '^[0-9]{11}$' OR length(v_nome) < 3 OR length(v_telefone) < 10 OR length(v_telefone) > 13 THEN
    RAISE EXCEPTION 'Dados do cliente inválidos' USING ERRCODE = '22023';
  END IF;
  IF v_empresa NOT IN ('mundo_da_moda', 'odres_cred') THEN
    RAISE EXCEPTION 'Credor inválido' USING ERRCODE = '22023';
  END IF;
  IF v_renegociacao = '' OR length(v_renegociacao) > 200 THEN
    RAISE EXCEPTION 'Identificador oficial da renegociação ausente' USING ERRCODE = '22023';
  END IF;
  v_total := nullif(p_dados->>'total', '')::numeric;
  v_parcelas := nullif(p_dados->>'parcelas', '')::integer;
  v_primeiro := nullif(p_dados->>'primeiroVencimento', '')::date;
  v_dias := nullif(p_dados->>'diasAtraso', '')::integer;
  IF v_total IS NULL OR v_total <= 0 OR v_parcelas IS NULL OR v_parcelas < 1 OR v_parcelas > 18
     OR v_primeiro IS NULL OR v_dias IS NULL OR v_dias < 1 OR v_dias > 9999 THEN
    RAISE EXCEPTION 'Dados financeiros inválidos' USING ERRCODE = '22023';
  END IF;
  IF v_pagamentos IS NULL OR jsonb_typeof(v_pagamentos) <> 'array' OR jsonb_array_length(v_pagamentos) <> v_parcelas THEN
    RAISE EXCEPTION 'A UME não devolveu os identificadores de todas as parcelas' USING ERRCODE = '22023';
  END IF;
  FOR v_numero IN 1..v_parcelas LOOP
    v_payment := trim(coalesce(v_pagamentos->(v_numero-1)->>'paymentId', ''));
    IF v_payment = '' OR (v_pagamentos->(v_numero-1)->>'number')::integer <> v_numero THEN
      RAISE EXCEPTION 'Identificador oficial ausente na parcela %', v_numero USING ERRCODE = '22023';
    END IF;
  END LOOP;

  v_operador := coalesce(nullif(p_dados->>'operadorId', '')::uuid, v_uid);
  IF v_operador <> v_uid AND NOT COALESCE(public.has_role(v_uid, 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION 'Somente o administrador pode lançar para outro operador' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_operador AND ativo = true) THEN
    RAISE EXCEPTION 'Operador inválido ou inativo' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(v_renegociacao));
  SELECT id INTO v_existente FROM public.acordos WHERE ume_renegotiation_id = v_renegociacao LIMIT 1;
  IF v_existente IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.acordos WHERE id = v_existente AND cpf_normalize(cliente_cpf) = v_cpf) THEN
      RAISE EXCEPTION 'A renegociação oficial já está vinculada a outro CPF' USING ERRCODE = '23505';
    END IF;
    RETURN jsonb_build_object('acordoId', v_existente, 'jaExistia', true);
  END IF;

  v_pct := public.percentual_comissao_por_atraso(v_dias);
  v_centavos := round(v_total * 100)::integer;
  v_base := floor(v_centavos / v_parcelas)::integer;
  INSERT INTO public.acordos (
    user_id, cliente_nome, cliente_cpf, cliente_telefone, valor_total, parcelas, valor_parcela,
    data_primeiro_pagamento, dias_atraso, percentual_comissao, comissao_total, observacoes, empresa,
    ume_renegotiation_id, telefone_confirmado_em, telefone_confirmado_por,
    termo_formalizacao_status, termo_meta_contato_id
  ) VALUES (
    v_operador, v_nome, v_cpf, v_telefone, v_total, v_parcelas, v_base / 100.0,
    v_primeiro, v_dias, v_pct, 0,
    'Acordo efetivado pela API oficial da UME — ' || v_origem,
    v_empresa, v_renegociacao, now(), v_uid, 'pendente', nullif(p_dados->>'conversaId', '')::uuid
  ) RETURNING id INTO v_acordo_id;

  FOR v_numero IN 1..v_parcelas LOOP
    v_valor := (CASE WHEN v_numero = v_parcelas THEN v_centavos - v_base * (v_parcelas - 1) ELSE v_base END) / 100.0;
    v_valor_oficial := nullif(v_pagamentos->(v_numero-1)->>'value', '')::numeric;
    IF v_valor_oficial IS NOT NULL THEN
      IF v_valor_oficial <= 0 THEN RAISE EXCEPTION 'Valor oficial inválido na parcela %', v_numero USING ERRCODE = '22023'; END IF;
      v_valor := v_valor_oficial;
    END IF;
    v_comissao_total := v_comissao_total + round(v_valor * v_pct / 100.0, 2);
    v_vencimento := (date_trunc('month', v_primeiro) + ((v_numero - 1) || ' months')::interval)::date;
    v_ultimo_dia := extract(day from (date_trunc('month', v_vencimento) + interval '1 month - 1 day'))::integer;
    v_vencimento := make_date(
      extract(year from v_vencimento)::integer,
      extract(month from v_vencimento)::integer,
      least(extract(day from v_primeiro)::integer, v_ultimo_dia)
    );
    v_data_oficial := nullif(v_pagamentos->(v_numero-1)->>'dueDate', '')::date;
    IF v_data_oficial IS NOT NULL THEN v_vencimento := v_data_oficial; END IF;
    INSERT INTO public.pagamentos (
      acordo_id, numero_parcela, data_prevista, valor_parcela, comissao_parcela, status, ume_payment_id
    ) VALUES (
      v_acordo_id, v_numero, v_vencimento,
      v_valor, round(v_valor * v_pct / 100.0, 2), 'pendente',
      v_pagamentos->(v_numero-1)->>'paymentId'
    );
  END LOOP;
  UPDATE public.acordos SET comissao_total = v_comissao_total WHERE id = v_acordo_id;
  RETURN jsonb_build_object('acordoId', v_acordo_id, 'jaExistia', false);
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_acordo_ume_api(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.registrar_acordo_ume_api(jsonb) TO service_role;
COMMENT ON FUNCTION public.registrar_acordo_ume_api(jsonb) IS 'Somente via função autenticada: registro local atômico e idempotente após efetivação UME comprovada, com operador, telefone, atraso e IDs oficiais validados no servidor.';
