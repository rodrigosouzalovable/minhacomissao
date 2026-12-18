CREATE OR REPLACE FUNCTION public.carteira_sftp_candidatos_json(
  p_dias_ume integer, p_dias_odres integer, p_limite_ume integer, p_limite_odres integer)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
SET statement_timeout TO '120s'
AS $function$
WITH janela AS (SELECT now() - make_interval(days => greatest(1, p_dias_ume, p_dias_odres)) AS desde),
recentes AS (
  SELECT x.suf, max(x.ts) AS ult FROM (
    -- Campanhas do dono (inclui pendentes ainda não enviados)
    SELECT right(regexp_replace(coalesce(i.telefone,''), '\D', '', 'g'), 8) AS suf, j.created_at AS ts
    FROM envio_meta_job j JOIN envio_meta_job_item i ON i.job_id = j.id, janela
    WHERE j.user_id = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb'::uuid AND j.created_at >= janela.desde
    UNION ALL
    -- Envios confirmados de qualquer campanha (mesma regra da antirrepetição do disparo)
    SELECT right(regexp_replace(coalesce(i.telefone,''), '\D', '', 'g'), 8), i.processado_em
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
  SELECT c.cpf, c.nome, c.telefone,
    CASE c.carteira WHEN '201845262' THEN 'ume' ELSE 'odres_cred' END AS credor,
    par.avista, (current_date - par.venc)::int AS atraso,
    coalesce(c.primeiro_lote >= current_date - 7, false) AS novo, coalesce(sp.score, 0) AS score_ume
  FROM ume_carteira_clientes c JOIN par ON par.cpf = c.cpf
  LEFT JOIN ume_score_propensao sp ON sp.cpf = c.cpf
  WHERE c.carteira IN ('201845262', '217490215')
    AND c.telefone ~ '^55[1-9][0-9]9[0-9]{8}$' AND par.avista > 0
    AND (c.carteira <> '201845262' OR coalesce(sp.score, 0) >= 7 OR EXISTS (
      SELECT 1 FROM ume_carteira_parcelas pm WHERE pm.cpf = c.cpf
        AND pm.vencimento >= date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')::date
        AND pm.vencimento < (now() AT TIME ZONE 'America/Sao_Paulo')::date))
    AND NOT EXISTS (SELECT 1 FROM exaustos x WHERE x.suf = right(c.telefone, 8)
      AND (x.total >= 4 OR (c.carteira = '201845262' AND x.proprios >= 3)))
    AND NOT EXISTS (SELECT 1 FROM ativos a WHERE a.cpf = c.cpf)
    AND NOT EXISTS (
      SELECT 1 FROM recentes r WHERE r.suf = right(c.telefone, 8)
        AND r.ult >= now() - make_interval(days => greatest(1,
          CASE WHEN c.carteira = '201845262' THEN p_dias_ume ELSE p_dias_odres END)))
    AND NOT EXISTS (SELECT 1 FROM meta_destinatario_supressao s WHERE s.telefone_sufixo = right(c.telefone, 8))
),
-- A economia deve preceder o ranking/cota, para contatos inativos não consumirem vagas Odres.
odres_economia AS MATERIALIZED (
  SELECT public.economia_meta_filtrar(coalesce(array_agg(DISTINCT right(telefone, 8)), ARRAY[]::text[])) AS cortes
  FROM base WHERE credor = 'odres_cred'
),
odres_excluidos AS MATERIALIZED (
  SELECT jsonb_array_elements_text(coalesce(cortes->'respiro', '[]'::jsonb) || coalesce(cortes->'inativos', '[]'::jsonb)) AS suf
  FROM odres_economia
),
sc AS (
  SELECT b.*, (CASE WHEN b.score_ume >= 7 THEN 300 WHEN b.score_ume >= 5 THEN 50 ELSE 0 END
    + CASE WHEN b.novo THEN 100 ELSE 0 END
    + CASE WHEN b.atraso BETWEEN 1 AND 30 THEN 40 WHEN b.atraso BETWEEN 31 AND 90 THEN 35
           WHEN b.atraso BETWEEN 91 AND 180 THEN 25 WHEN b.atraso BETWEEN 181 AND 360 THEN 15
           WHEN b.atraso > 360 THEN 5 ELSE 10 END
    + CASE WHEN b.avista BETWEEN 100 AND 1500 THEN 20 WHEN b.avista > 1500 AND b.avista <= 3000 THEN 10 ELSE 5 END)::int AS score
  FROM base b
  WHERE b.credor <> 'odres_cred' OR NOT EXISTS (
    SELECT 1 FROM odres_excluidos e WHERE e.suf = right(b.telefone, 8))
),
uni AS (SELECT DISTINCT ON (right(sc.telefone, 8)) sc.* FROM sc ORDER BY right(sc.telefone, 8), sc.score DESC, sc.avista DESC),
rk AS (SELECT u.*, row_number() OVER (PARTITION BY u.credor ORDER BY u.score DESC, u.avista DESC, u.cpf) AS rn FROM uni u),
sel AS (
  SELECT rk.cpf, rk.nome, rk.telefone, rk.credor, round(rk.avista, 2) AS avista, rk.atraso, rk.novo, rk.score, rk.rn
  FROM rk
  WHERE (rk.credor = 'ume' AND rk.rn <= least(1500, greatest(0, p_limite_ume)))
     OR (rk.credor = 'odres_cred' AND rk.rn <= greatest(0, p_limite_odres))
)
SELECT coalesce(jsonb_agg(to_jsonb(sel) - 'rn' ORDER BY sel.rn, sel.credor), '[]'::jsonb) FROM sel;
$function$;

REVOKE ALL ON FUNCTION public.carteira_sftp_candidatos_json(integer, integer, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.carteira_sftp_candidatos_json(integer, integer, integer, integer) TO service_role;