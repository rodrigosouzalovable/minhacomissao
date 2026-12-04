CREATE FUNCTION public.loterias_painel(p_modalidade text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v jsonb;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Acesso restrito ao administrador'; END IF;
 SELECT jsonb_build_object(
 'total_historico',(SELECT count(*) FROM public.loterias_resultados WHERE modalidade=p_modalidade),
 'ultimo',(SELECT to_jsonb(r) FROM public.loterias_resultados r WHERE modalidade=p_modalidade ORDER BY concurso DESC LIMIT 1),
 'historico',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY concurso DESC) FROM (SELECT * FROM public.loterias_resultados WHERE modalidade=p_modalidade ORDER BY concurso DESC LIMIT 120) r),'[]'::jsonb),
 'frequencias',coalesce((SELECT jsonb_agg(to_jsonb(f) ORDER BY numero) FROM (SELECT n.value::int AS numero,count(*) AS vezes FROM public.loterias_resultados r CROSS JOIN LATERAL jsonb_array_elements_text(r.dezenas) n WHERE r.modalidade=p_modalidade GROUP BY n.value::int) f),'[]'::jsonb),
 'palpites',coalesce((SELECT jsonb_agg(to_jsonb(p) ORDER BY concurso DESC,estrategia) FROM (SELECT * FROM public.loterias_palpites WHERE modalidade=p_modalidade ORDER BY concurso DESC,estrategia LIMIT 160) p),'[]'::jsonb),
 'desempenho',coalesce((SELECT jsonb_agg(to_jsonb(d)) FROM (SELECT estrategia,count(*) AS conferidos,count(*) FILTER(WHERE premio>0) AS premiados,sum(premio) AS premios,sum(custo) AS custos,count(*) FILTER(WHERE custo IS NULL) AS custos_pendentes FROM public.loterias_palpites WHERE modalidade=p_modalidade AND conferido_em IS NOT NULL GROUP BY estrategia) d),'[]'::jsonb)
 ) INTO v;
 RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.loterias_painel(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.loterias_painel(text) TO authenticated,service_role;
CREATE FUNCTION public.loterias_contexto_motor(p_modalidade text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT jsonb_build_object('historico',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY concurso DESC) FROM (SELECT * FROM public.loterias_resultados WHERE modalidade=p_modalidade ORDER BY concurso DESC LIMIT 120) r),'[]'::jsonb),'frequencias',coalesce((SELECT jsonb_agg(to_jsonb(f)) FROM (SELECT n.value::int AS numero,count(*) AS vezes FROM public.loterias_resultados r CROSS JOIN LATERAL jsonb_array_elements_text(r.dezenas) n WHERE r.modalidade=p_modalidade GROUP BY n.value::int) f),'[]'::jsonb),'desempenho',coalesce((SELECT jsonb_agg(to_jsonb(d)) FROM (SELECT estrategia,count(*) AS conferidos,avg(premio) AS media_premio FROM (SELECT * FROM public.loterias_palpites WHERE modalidade=p_modalidade AND conferido_em IS NOT NULL AND premio IS NOT NULL AND estrategia<>'principal' ORDER BY concurso DESC LIMIT 180) p GROUP BY estrategia) d),'[]'::jsonb)) $$;
REVOKE ALL ON FUNCTION public.loterias_contexto_motor(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.loterias_contexto_motor(text) TO service_role;