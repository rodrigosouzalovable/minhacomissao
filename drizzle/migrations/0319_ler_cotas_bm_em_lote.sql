CREATE OR REPLACE FUNCTION public.meta_bm_cotas_owner(p_owner uuid,p_bm uuid DEFAULT NULL)
RETURNS TABLE(bm_id uuid,nome text,tier_diario integer,tier_ilimitado boolean,enviados_24h bigint,restantes bigint,instancias bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE inst_id uuid;
BEGIN
 IF p_owner IS DISTINCT FROM 'ee649720-b8ce-47a2-859e-100a3a9ae6bb'::uuid THEN RAISE EXCEPTION 'Operação não autorizada'; END IF;
 FOR inst_id IN SELECT i.id FROM meta_whatsapp_instances i LEFT JOIN meta_bm_resumo_instancias r ON r.instancia_id=i.id
  WHERE i.user_id=p_owner AND i.ativo AND i.provider='meta' AND i.meta_bm_id IS NOT NULL AND (p_bm IS NULL OR i.meta_bm_id=p_bm) AND r.instancia_id IS NULL LOOP
  PERFORM meta_bm_inicializar_resumo(inst_id);
 END LOOP;
 RETURN QUERY WITH base AS (
  SELECT i.id,i.meta_bm_id,i.messaging_limit_manual,i.saude_tier FROM meta_whatsapp_instances i
  WHERE i.user_id=p_owner AND i.ativo AND i.provider='meta' AND i.meta_bm_id IS NOT NULL AND (p_bm IS NULL OR i.meta_bm_id=p_bm)
 ), horas AS (
  SELECT h.instancia_id,sum(h.quantidade) uso FROM meta_bm_resumo_horas h JOIN base i ON i.id=h.instancia_id
  WHERE h.hora>date_trunc('hour',now()-interval '24 hours') GROUP BY h.instancia_id
 ), fronteira AS (
  SELECT l.instancia_id,count(*) uso FROM meta_whatsapp_envios_log l JOIN base i ON i.id=l.instancia_id
  WHERE l.enviado_em>now()-interval '24 hours' AND l.enviado_em<date_trunc('hour',now()-interval '24 hours')+interval '1 hour' AND COALESCE(l.status,'')<>'failed'
  GROUP BY l.instancia_id
 ), inst AS (
  SELECT i.meta_bm_id bm,count(*) qtd,max(meta_tier_valor(COALESCE(i.messaging_limit_manual,i.saude_tier))) tier_max,sum(COALESCE(h.uso,0)+COALESCE(f.uso,0)) uso
  FROM base i LEFT JOIN horas h ON h.instancia_id=i.id LEFT JOIN fronteira f ON f.instancia_id=i.id GROUP BY i.meta_bm_id
 ), reservas AS (
  SELECT r.bm_id bm,count(*) qtd FROM meta_bm_cota_reservas r
  WHERE r.criado_em>now()-interval '24 hours' AND r.estado IN ('reservado','incerto') AND (p_bm IS NULL OR r.bm_id=p_bm)
   AND NOT EXISTS(SELECT 1 FROM meta_whatsapp_envios_log l WHERE l.id=r.id)
  GROUP BY r.bm_id
 ), calc AS (
  SELECT b.id,b.nome,CASE WHEN b.tier_ilimitado THEN 999999 WHEN b.tier_manual THEN b.tier_diario ELSE COALESCE(i.tier_max,b.tier_diario) END limite,
   (b.tier_ilimitado OR COALESCE(i.tier_max,0)>=999999) ilimitado,COALESCE(i.uso,0)+COALESCE(r.qtd,0) uso,COALESCE(i.qtd,0) qtd
  FROM meta_business_managers b LEFT JOIN inst i ON i.bm=b.id LEFT JOIN reservas r ON r.bm=b.id
  WHERE b.ativo AND b.criado_por=p_owner AND (p_bm IS NULL OR b.id=p_bm)
 ) SELECT c.id,c.nome,c.limite::integer,c.ilimitado,c.uso::bigint,CASE WHEN c.ilimitado THEN 999999 ELSE GREATEST(c.limite-c.uso,0) END::bigint,c.qtd::bigint FROM calc c ORDER BY c.nome;
END $$;
