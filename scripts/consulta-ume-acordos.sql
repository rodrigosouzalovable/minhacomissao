-- Read-only, caller-scoped lookup using the existing normalized CPF index.
CREATE OR REPLACE FUNCTION public.consulta_ume_acordos(p_cpf text, p_offset integer DEFAULT 0)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH candidatos AS (
    SELECT a.id, a.empresa, a.status, a.criado_em, a.valor_total,
      row_number() OVER (ORDER BY (a.status = 'ativo') DESC NULLS LAST, a.criado_em DESC, a.id DESC) AS pos
    FROM public.acordos a
    WHERE auth.uid() IS NOT NULL
      AND length(public.cpf_normalize(p_cpf)) = 11
      AND public.cpf_normalize(a.cliente_cpf) = public.cpf_normalize(p_cpf)
    ORDER BY (a.status = 'ativo') DESC NULLS LAST, a.criado_em DESC, a.id DESC
    LIMIT 21 OFFSET greatest(coalesce(p_offset, 0), 0)
  )
  SELECT jsonb_build_object(
    'itens', coalesce(jsonb_agg(to_jsonb(c) - 'pos' ORDER BY c.pos)
      FILTER (WHERE c.pos <= greatest(coalesce(p_offset, 0), 0) + 20), '[]'::jsonb),
    'mais', count(*) > 20
  ) FROM candidatos c;
$$;
REVOKE ALL ON FUNCTION public.consulta_ume_acordos(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consulta_ume_acordos(text, integer) TO authenticated;