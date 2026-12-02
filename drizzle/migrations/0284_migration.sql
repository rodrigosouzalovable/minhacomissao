CREATE TABLE IF NOT EXISTS public.carteira_telefones_extra (
  cpf text NOT NULL,
  telefone text NOT NULL,
  origem text NOT NULL DEFAULT 'limit',
  criado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (cpf, telefone)
);
ALTER TABLE public.carteira_telefones_extra ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin gerencia telefones extra" ON public.carteira_telefones_extra
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.carteira_telefones_extra TO authenticated;
GRANT ALL ON public.carteira_telefones_extra TO service_role;

CREATE OR REPLACE FUNCTION public.cobmais_ficha(p_cpf text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_cpf text := regexp_replace(coalesce(p_cpf,''), '\D', '', 'g'); v_res jsonb;
BEGIN
  IF NOT public.cobmais_pode_acessar() THEN RAISE EXCEPTION 'Sem permissão para a aba COBMAIS'; END IF;
  SELECT jsonb_build_object(
    'cliente', (SELECT to_jsonb(c) - 'borrower_id' FROM ume_carteira_clientes c WHERE c.cpf = v_cpf),
    'telefones_extra', coalesce((SELECT jsonb_agg(jsonb_build_object('telefone', e.telefone, 'origem', e.origem, 'criado_em', e.criado_em) ORDER BY e.criado_em) FROM carteira_telefones_extra e WHERE e.cpf = v_cpf), '[]'::jsonb),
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
END $function$;