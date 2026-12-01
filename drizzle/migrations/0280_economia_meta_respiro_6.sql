CREATE OR REPLACE FUNCTION public.economia_meta_filtrar(p_sufixos text[])
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' SET statement_timeout TO '60s' AS $$
WITH alvo AS MATERIALIZED (SELECT DISTINCT x AS suf FROM unnest(p_sufixos) x WHERE length(x) = 8),
env AS MATERIALIZED (
  SELECT a.suf, i.processado_em, i.wa_message_id, i.instancia_id
  FROM envio_meta_job_item i JOIN alvo a ON a.suf = right(regexp_replace(i.telefone, '\D', '', 'g'), 8)
  WHERE i.status = 'enviado' AND i.processado_em >= now() - interval '30 days'
),
cont AS (SELECT suf, count(*) AS n FROM env GROUP BY suf),
ativos AS MATERIALIZED (
  SELECT DISTINCT al.suf FROM acordos a
  JOIN alvo al ON al.suf = right(regexp_replace(coalesce(a.cliente_telefone,''), '[^0-9]', '', 'g'), 8)
  WHERE a.status = 'ativo'
),
resp AS MATERIALIZED (
  SELECT DISTINCT al.suf FROM meta_whatsapp_mensagens m
  JOIN alvo al ON al.suf = phone_suffix8(m.telefone)
  WHERE m.direcao = 'entrada' AND m.timestamp_msg >= now() - interval '30 days'
),
respiro AS (
  SELECT c.suf FROM cont c
  WHERE c.n >= 6 AND NOT EXISTS (SELECT 1 FROM resp r WHERE r.suf = c.suf)
    AND NOT EXISTS (SELECT 1 FROM ativos a WHERE a.suf = c.suf)
),
ult AS (
  SELECT e.*, row_number() OVER (PARTITION BY e.suf ORDER BY e.processado_em DESC) AS rn FROM env e
  WHERE e.wa_message_id IS NOT NULL AND e.processado_em < now() - interval '24 hours'
),
inativos AS (
  SELECT u.suf FROM ult u
  JOIN meta_whatsapp_mensagens m ON m.wa_message_id = u.wa_message_id AND m.instancia_id = u.instancia_id
  WHERE u.rn <= 2 AND m.status_envio = 'enviada'
  GROUP BY u.suf HAVING count(*) = 2
)
SELECT jsonb_build_object(
  'respiro', coalesce((SELECT jsonb_agg(suf) FROM respiro), '[]'::jsonb),
  'inativos', coalesce((SELECT jsonb_agg(i.suf) FROM inativos i
     WHERE NOT EXISTS (SELECT 1 FROM ativos a WHERE a.suf = i.suf)
       AND NOT EXISTS (SELECT 1 FROM resp r WHERE r.suf = i.suf)), '[]'::jsonb));
$$;
REVOKE ALL ON FUNCTION public.economia_meta_filtrar(text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.economia_meta_filtrar(text[]) TO service_role;