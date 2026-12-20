CREATE OR REPLACE FUNCTION public.cobmais_pesquisar(
  p_nome text DEFAULT NULL, p_cpf text DEFAULT NULL, p_telefone text DEFAULT NULL,
  p_contrato text DEFAULT NULL, p_credor text DEFAULT NULL,
  p_atraso_de int DEFAULT NULL, p_atraso_ate int DEFAULT NULL, p_acordo text DEFAULT 'todos')
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_cpf text := nullif(regexp_replace(coalesce(p_cpf,''), '\D', '', 'g'), '');
  v_tel text := nullif(right(regexp_replace(coalesce(p_telefone,''), '\D', '', 'g'), 8), '');
  v_nome text := nullif(trim(coalesce(p_nome,'')), '');
  v_contrato text := nullif(trim(coalesce(p_contrato,'')), '');
  v_cart text := CASE p_credor WHEN 'odres' THEN '217490215' WHEN 'ume' THEN '201845262' ELSE NULL END;
  v_res jsonb;
BEGIN
  IF NOT public.cobmais_pode_acessar() THEN RAISE EXCEPTION 'Sem permissão para a aba COBMAIS'; END IF;
  IF v_cpf IS NULL AND v_tel IS NULL AND v_contratO IS NULL AND (v_nome IS NULL OR length(v_nome) < 3) THEN
    RAISE EXCEPTION 'Informe nome (mín. 3 letras), CPF, telefone ou contrato';
  END IF;
  IF v_tel IS NOT NULL AND length(v_tel) < 8 THEN RAISE EXCEPTION 'Telefone precisa de pelo menos 8 dígitos'; END IF;

  WITH cli AS (
    SELECT c.cpf, c.nome, c.carteira FROM ume_carteira_clientes c
    WHERE c.carteira IN ('201845262', '217490215')
      AND (v_cpf IS NULL OR c.cpf = lpad(v_cpf, 11, '0') OR c.cpf = v_cpf)
      AND (v_nome IS NULL OR c.nome ILIKE '%' || v_nome || '%')
      AND (v_tel IS NULL OR right(c.telefone, 8) = v_tel
           OR EXISTS (SELECT 1 FROM unnest(c.telefones) t WHERE right(t, 8) = v_tel))
      AND (v_contrato IS NULL OR c.cpf IN (SELECT p.cpf FROM ume_carteira_parcelas p WHERE p.contrato = v_contrato))
    ORDER BY c.nome, c.cpf
    LIMIT 300
  ), ctr AS (
    SELECT p.cpf, p.contrato, p.carteira, count(*) AS qtd, sum(p.valor) AS total,
           sum(p.valor) FILTER (WHERE p.vencimento < current_date) AS total_atraso,
           greatest(0, current_date - min(p.vencimento) FILTER (WHERE p.vencimento < current_date)) AS atraso
    FROM ume_carteira_parcelas p JOIN cli ON cli.cpf = p.cpf
    WHERE (v_cart IS NULL OR p.carteira = v_cart)
      AND (v_contrato IS NULL OR p.contrato = v_contrato)
    GROUP BY 1,2,3
  ), ac AS (
    SELECT DISTINCT ON (cpf_normalize(a.cliente_cpf)) cpf_normalize(a.cliente_cpf) AS cpf, a.id, pr.nome AS operador
    FROM acordos a LEFT JOIN profiles pr ON pr.id = a.user_id
    WHERE a.status = 'ativo' AND cpf_normalize(a.cliente_cpf) IN (SELECT cpf FROM cli)
    ORDER BY cpf_normalize(a.cliente_cpf), a.criado_em DESC
  ), lin AS (
    SELECT cli.nome, cli.cpf, ctr.contrato, coalesce(ctr.carteira, cli.carteira) AS carteira,
           coalesce(ctr.qtd, 0) AS qtd, ctr.total, ctr.total_atraso, ctr.atraso,
           ctr.cpf IS NULL AS sem_parcelas_lote, ac.id AS acordo_id, ac.operador
    FROM cli LEFT JOIN ctr ON cli.cpf = ctr.cpf LEFT JOIN ac ON ac.cpf = cli.cpf
    WHERE (v_cart IS NULL OR coalesce(ctr.carteira,cli.carteira) = v_cart)
      AND (v_contrato IS NULL OR ctr.contrato = v_contrato)
      AND (p_atraso_de IS NULL OR (ctr.cpf IS NOT NULL AND coalesce(ctr.atraso,0) >= p_atraso_de))
      AND (p_atraso_ate IS NULL OR (ctr.cpf IS NOT NULL AND coalesce(ctr.atraso,0) <= p_atraso_ate))
      AND (coalesce(p_acordo,'todos') = 'todos'
           OR (p_acordo = 'sim' AND ac.id IS NOT NULL) OR (p_acordo = 'nao' AND ac.id IS NULL))
  )
  SELECT jsonb_build_object(
    'total_contratos', (SELECT count(*) FROM lin WHERE NOT sem_parcelas_lote),
    'total_resultados', (SELECT count(*) FROM lin),
    'total_clientes', (SELECT count(DISTINCT cpf) FROM lin),
    'itens', coalesce((SELECT jsonb_agg(jsonb_build_object(
        'cpf', cpf, 'nome', nome, 'contrato', contrato,
        'credor', CASE carteira WHEN '217490215' THEN 'ODRES CRED' WHEN '201845262' THEN 'UME' ELSE carteira END,
        'sem_parcelas_lote', sem_parcelas_lote, 'atraso', CASE WHEN sem_parcelas_lote THEN NULL ELSE coalesce(atraso,0) END, 'parcelas', qtd, 'total', total, 'total_atraso', coalesce(total_atraso,0),
        'acordo', acordo_id IS NOT NULL, 'operador', operador) ORDER BY nome, cpf, contrato)
      FROM (SELECT * FROM lin ORDER BY nome, cpf, contrato LIMIT 200) x), '[]'::jsonb)
  ) INTO v_res;
  RETURN v_res;
END $$;