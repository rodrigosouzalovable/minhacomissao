CREATE INDEX IF NOT EXISTS idx_ume_carteira_parcelas_contrato ON public.ume_carteira_parcelas (contrato);
CREATE INDEX IF NOT EXISTS idx_sftp_ume_baixas_cpf ON public.sftp_ume_baixas (cpf) WHERE tipo = '08';

CREATE OR REPLACE FUNCTION public.cobmais_pode_acessar()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.user_permissions up
               WHERE up.user_id = auth.uid() AND '/cobmais' = ANY(up.abas_permitidas))
  )
$$;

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
  IF v_cpf IS NULL AND v_tel IS NULL AND v_contrato IS NULL AND (v_nome IS NULL OR length(v_nome) < 3) THEN
    RAISE EXCEPTION 'Informe nome (mín. 3 letras), CPF, telefone ou contrato';
  END IF;
  IF v_tel IS NOT NULL AND length(v_tel) < 8 THEN RAISE EXCEPTION 'Telefone precisa de pelo menos 8 dígitos'; END IF;

  WITH cli AS (
    SELECT c.cpf, c.nome FROM ume_carteira_clientes c
    WHERE (v_cpf IS NULL OR c.cpf = lpad(v_cpf, 11, '0') OR c.cpf = v_cpf)
      AND (v_nome IS NULL OR c.nome ILIKE '%' || v_nome || '%')
      AND (v_tel IS NULL OR right(c.telefone, 8) = v_tel
           OR EXISTS (SELECT 1 FROM unnest(c.telefones) t WHERE right(t, 8) = v_tel))
      AND (v_contrato IS NULL OR c.cpf IN (SELECT p.cpf FROM ume_carteira_parcelas p WHERE p.contrato = v_contrato))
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
    SELECT cli.nome, ctr.*, ac.id AS acordo_id, ac.operador
    FROM ctr JOIN cli ON cli.cpf = ctr.cpf LEFT JOIN ac ON ac.cpf = ctr.cpf
    WHERE (p_atraso_de IS NULL OR coalesce(ctr.atraso,0) >= p_atraso_de)
      AND (p_atraso_ate IS NULL OR coalesce(ctr.atraso,0) <= p_atraso_ate)
      AND (coalesce(p_acordo,'todos') = 'todos'
           OR (p_acordo = 'sim' AND ac.id IS NOT NULL) OR (p_acordo = 'nao' AND ac.id IS NULL))
  )
  SELECT jsonb_build_object(
    'total_contratos', (SELECT count(*) FROM lin),
    'total_clientes', (SELECT count(DISTINCT cpf) FROM lin),
    'itens', coalesce((SELECT jsonb_agg(jsonb_build_object(
        'cpf', cpf, 'nome', nome, 'contrato', contrato,
        'credor', CASE carteira WHEN '217490215' THEN 'ODRES CRED' WHEN '201845262' THEN 'UME' ELSE carteira END,
        'atraso', coalesce(atraso,0), 'parcelas', qtd, 'total', total, 'total_atraso', coalesce(total_atraso,0),
        'acordo', acordo_id IS NOT NULL, 'operador', operador) ORDER BY nome, contrato)
      FROM (SELECT * FROM lin ORDER BY nome, contrato LIMIT 200) x), '[]'::jsonb)
  ) INTO v_res;
  RETURN v_res;
END $$;

CREATE OR REPLACE FUNCTION public.cobmais_ficha(p_cpf text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_cpf text := regexp_replace(coalesce(p_cpf,''), '\D', '', 'g'); v_res jsonb;
BEGIN
  IF NOT public.cobmais_pode_acessar() THEN RAISE EXCEPTION 'Sem permissão para a aba COBMAIS'; END IF;
  SELECT jsonb_build_object(
    'cliente', (SELECT to_jsonb(c) - 'borrower_id' FROM ume_carteira_clientes c WHERE c.cpf = v_cpf),
    'parcelas', coalesce((SELECT jsonb_agg(jsonb_build_object(
        'installment_id', p.installment_id, 'contrato', p.contrato,
        'credor', CASE p.carteira WHEN '217490215' THEN 'ODRES CRED' WHEN '201845262' THEN 'UME' ELSE p.carteira END,
        'vencimento', p.vencimento, 'valor', p.valor,
        'atraso', greatest(0, current_date - p.vencimento), 'data_lote', p.data_lote)
        ORDER BY p.contrato, p.vencimento)
      FROM ume_carteira_parcelas p WHERE p.cpf = v_cpf), '[]'::jsonb),
    'pagamentos', coalesce((SELECT jsonb_agg(jsonb_build_object(
        'contrato', b.contrato, 'parcela', b.parcela_ref, 'vencimento', b.vencimento, 'valor', b.valor,
        'data_pagamento', b.data_pagamento, 'valor_pago', b.valor_pago, 'status', b.status,
        'arquivo', f.nome_arquivo, 'importado_em', b.criado_em) ORDER BY b.data_pagamento DESC NULLS LAST)
      FROM sftp_ume_baixas b LEFT JOIN sftp_ume_arquivos f ON f.id = b.arquivo_id
      WHERE b.cpf = v_cpf AND b.tipo = '08'), '[]'::jsonb),
    'acordos', coalesce((SELECT jsonb_agg(jsonb_build_object(
        'id', a.id, 'status', a.status, 'criado_em', a.criado_em, 'valor_total', a.valor_total,
        'parcelas', a.parcelas, 'empresa', a.empresa, 'operador', pr.nome) ORDER BY a.criado_em DESC)
      FROM acordos a LEFT JOIN profiles pr ON pr.id = a.user_id
      WHERE cpf_normalize(a.cliente_cpf) = v_cpf), '[]'::jsonb)
  ) INTO v_res;
  RETURN v_res;
END $$;

REVOKE ALL ON FUNCTION public.cobmais_pesquisar(text,text,text,text,text,int,int,text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cobmais_ficha(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cobmais_pode_acessar() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cobmais_pesquisar(text,text,text,text,text,int,int,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cobmais_ficha(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cobmais_pode_acessar() TO authenticated;