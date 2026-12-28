ALTER TABLE public.loterias_palpites ADD COLUMN solicitacao_id uuid NOT NULL DEFAULT '00000000-0000-0000-0000-000000000000';
ALTER TABLE public.loterias_palpites DROP CONSTRAINT loterias_palpites_modalidade_concurso_estrategia_key;
ALTER TABLE public.loterias_palpites ADD CONSTRAINT loterias_palpites_lote_key UNIQUE(modalidade,concurso,estrategia,solicitacao_id);
CREATE UNIQUE INDEX loterias_palpites_solicitacao_idx ON public.loterias_palpites(solicitacao_id) WHERE estrategia='solicitado';
COMMENT ON COLUMN public.loterias_palpites.solicitacao_id IS 'Identifica cada clique; UUID zero preserva a idempotência dos quatro palpites diários.';
CREATE OR REPLACE FUNCTION public.loterias_contexto_motor(p_modalidade text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object(
 'historico',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY concurso DESC) FROM (SELECT * FROM public.loterias_resultados WHERE modalidade=p_modalidade ORDER BY concurso DESC LIMIT 120) r),'[]'::jsonb),
 'frequencias',coalesce((SELECT jsonb_agg(to_jsonb(f)) FROM (SELECT n.value::int AS numero,count(*) AS vezes FROM public.loterias_resultados r CROSS JOIN LATERAL jsonb_array_elements_text(r.dezenas) n WHERE r.modalidade=p_modalidade GROUP BY n.value::int) f),'[]'::jsonb),
 'desempenho',coalesce((SELECT jsonb_agg(to_jsonb(d)) FROM (SELECT estrategia,count(*) AS conferidos,avg(premio) AS media_premio FROM (SELECT * FROM public.loterias_palpites WHERE modalidade=p_modalidade AND conferido_em IS NOT NULL AND premio IS NOT NULL AND estrategia IN ('frequentes','atrasadas','aleatorio') ORDER BY concurso DESC LIMIT 180) p GROUP BY estrategia) d),'[]'::jsonb));
$$;
REVOKE ALL ON FUNCTION public.loterias_contexto_motor(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.loterias_contexto_motor(text) TO service_role;
