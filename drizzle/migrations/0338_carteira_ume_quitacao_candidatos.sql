-- Lote de quitação da UME: clientes com saldo principal até p_teto, com as mesmas travas da carteira
-- (acordo ativo, supressão, fadiga e exaustão), sem exigir propensão alta; maior propensão e maior saldo primeiro.
CREATE OR REPLACE FUNCTION public.carteira_ume_quitacao_candidatos_json(p_teto numeric, p_dias integer, p_limite integer)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
SET statement_timeout TO '120s'
AS $function$
WITH janela AS (SELECT now() - make_interval(days => greatest(1, p_dias)) AS desde),
recentes AS (
  SELECT x.suf FROM (
    SELECT right(regexp_replace(coalesce(i.telefone,''), '\D', '', 'g'), 8) AS suf
    FROM envio_meta_job j JOIN envio_meta_job_item i ON i.job_id = j.id, janela
    WHERE j.user_id = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb'::uuid AND j.created_at >= janela.desde
    UNION ALL
    SELECT right(regexp_replace(coalesce(i.telefone,''), '\D', '', 'g'), 8)
    FROM envio_meta_job_item i, janela
    WHERE i.status = 'enviado' AND i.processado_em >= janela.desde
  ) x GROUP BY 1
),
exaustos AS MATERIALIZED (
  SELECT e.suf, count(*) AS total, count(*) FILTER (WHERE e.dono) AS proprios FROM (
    SELECT right(regexp_replace(coalesce(i.telefone,''), '\D', '', 'g'), 8) AS suf,
      j.user_id = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb'::uuid AS dono
    FROM envio_meta_job_item i JOIN envio_meta_job j ON j.id = i.job_id
    WHERE i.status = 'enviado' AND i.processado_em >= now() - interval '30 days'
  ) e WHERE NOT EXISTS (
    SELECT 1 FROM meta_whatsapp_mensagens m WHERE phone_suffix8(m.telefone) = e.suf
      AND m.direcao = 'entrada' AND m.timestamp_msg >= now() - interval '30 days'
  ) GROUP BY e.suf HAVING count(*) >= 3
),
ativos AS (SELECT DISTINCT public.cpf_normalize(a.cliente_cpf) AS cpf FROM acordos a WHERE a.status = 'ativo'),
par AS (SELECT p.cpf, sum(p.valor) AS avista, min(p.vencimento) AS venc FROM ume_carteira_parcelas p GROUP BY p.cpf),
base AS (
  SELECT c.cpf, c.nome, c.telefone, 'ume'::text AS credor, par.avista, (current_date - par.venc)::int AS atraso,
    coalesce(c.primeiro_lote >= current_date - 7, false) AS novo, coalesce(sp.score, 0)::int AS score
  FROM ume_carteira_clientes c JOIN par ON par.cpf = c.cpf
  LEFT JOIN ume_score_propensao sp ON sp.cpf = c.cpf
  WHERE c.carteira = '201845262'
    AND c.telefone ~ '^55[1-9][0-9]9[0-9]{8}$' AND par.avista > 0 AND par.avista <= p_teto
    AND NOT EXISTS (SELECT 1 FROM exaustos x WHERE x.suf = right(c.telefone, 8) AND (x.total >= 4 OR x.proprios >= 3))
    AND NOT EXISTS (SELECT 1 FROM ativos a WHERE a.cpf = c.cpf)
    AND NOT EXISTS (SELECT 1 FROM recentes r WHERE r.suf = right(c.telefone, 8))
    AND NOT EXISTS (SELECT 1 FROM meta_destinatario_supressao s WHERE s.telefone_sufixo = right(c.telefone, 8))
),
uni AS (SELECT DISTINCT ON (right(b.telefone, 8)) b.* FROM base b ORDER BY right(b.telefone, 8), b.score DESC, b.avista DESC),
sel AS (
  SELECT u.cpf, u.nome, u.telefone, u.credor, round(u.avista, 2) AS avista, u.atraso, u.novo, u.score,
    row_number() OVER (ORDER BY u.score DESC, u.avista DESC, u.cpf) AS rn
  FROM uni u
)
SELECT coalesce(jsonb_agg(to_jsonb(sel) - 'rn' ORDER BY sel.rn), '[]'::jsonb)
FROM sel WHERE sel.rn <= least(1500, greatest(0, p_limite));
$function$;

REVOKE ALL ON FUNCTION public.carteira_ume_quitacao_candidatos_json(numeric, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.carteira_ume_quitacao_candidatos_json(numeric, integer, integer) TO service_role;
