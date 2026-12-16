-- Event-driven owner-only exact rolling quotas. Partners keep their existing path.
CREATE TABLE public.meta_bm_resumo_instancias (
 instancia_id uuid PRIMARY KEY REFERENCES public.meta_whatsapp_instances(id),
 inicializado_em timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.meta_bm_resumo_horas (
 instancia_id uuid NOT NULL REFERENCES public.meta_whatsapp_instances(id),
 hora timestamptz NOT NULL,
 quantidade bigint NOT NULL DEFAULT 0,
 PRIMARY KEY(instancia_id,hora)
);
CREATE TABLE public.meta_bm_cota_reservas (
 id uuid PRIMARY KEY,
 instancia_id uuid NOT NULL REFERENCES public.meta_whatsapp_instances(id),
 bm_id uuid NOT NULL REFERENCES public.meta_business_managers(id),
 criado_em timestamptz NOT NULL DEFAULT now(),
 estado text NOT NULL DEFAULT 'reservado'
);
CREATE INDEX meta_bm_cota_reservas_bm_data_idx ON public.meta_bm_cota_reservas(bm_id,criado_em);
CREATE INDEX meta_bm_cota_reservas_inst_idx ON public.meta_bm_cota_reservas(instancia_id);
GRANT ALL ON public.meta_bm_resumo_instancias, public.meta_bm_resumo_horas, public.meta_bm_cota_reservas TO service_role;
REVOKE ALL ON public.meta_bm_resumo_instancias, public.meta_bm_resumo_horas, public.meta_bm_cota_reservas FROM anon,authenticated;
ALTER TABLE public.meta_bm_resumo_instancias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meta_bm_resumo_horas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meta_bm_cota_reservas ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.meta_bm_inicializar_resumo(p_instancia uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM meta_whatsapp_instances WHERE id=p_instancia AND user_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb') THEN RAISE EXCEPTION 'Instância fora da operação própria'; END IF;
 IF EXISTS(SELECT 1 FROM meta_bm_resumo_instancias WHERE instancia_id=p_instancia) THEN RETURN; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_instancia::text,716));
 IF EXISTS(SELECT 1 FROM meta_bm_resumo_instancias WHERE instancia_id=p_instancia) THEN RETURN; END IF;
 INSERT INTO meta_bm_resumo_horas(instancia_id,hora,quantidade)
 SELECT p_instancia,date_trunc('hour',enviado_em),count(*) FROM meta_whatsapp_envios_log
 WHERE instancia_id=p_instancia AND enviado_em>=date_trunc('hour',now()-interval '24 hours') AND COALESCE(status,'')<>'failed'
 GROUP BY date_trunc('hour',enviado_em);
 INSERT INTO meta_bm_resumo_instancias(instancia_id) VALUES(p_instancia);
END $$;

CREATE FUNCTION public.meta_bm_atualizar_resumo() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE inst uuid; h timestamptz;
BEGIN
 -- Locks in stable order when an update moves a log to another instance.
 FOR inst IN SELECT DISTINCT x FROM unnest(ARRAY[CASE WHEN TG_OP<>'INSERT' THEN OLD.instancia_id END,CASE WHEN TG_OP<>'DELETE' THEN NEW.instancia_id END]) x WHERE x IS NOT NULL ORDER BY x LOOP
  IF EXISTS(SELECT 1 FROM meta_whatsapp_instances WHERE id=inst AND user_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb') THEN
   PERFORM pg_advisory_xact_lock(hashtextextended(inst::text,716));
  END IF;
 END LOOP;
 IF TG_OP<>'INSERT' AND COALESCE(OLD.status,'')<>'failed' AND EXISTS(SELECT 1 FROM meta_bm_resumo_instancias WHERE instancia_id=OLD.instancia_id) THEN
  UPDATE meta_bm_resumo_horas SET quantidade=quantidade-1 WHERE instancia_id=OLD.instancia_id AND hora=date_trunc('hour',OLD.enviado_em);
 END IF;
 IF TG_OP<>'DELETE' AND COALESCE(NEW.status,'')<>'failed' AND NEW.enviado_em>=date_trunc('hour',now()-interval '48 hours') AND EXISTS(SELECT 1 FROM meta_bm_resumo_instancias WHERE instancia_id=NEW.instancia_id) THEN
  INSERT INTO meta_bm_resumo_horas(instancia_id,hora,quantidade) VALUES(NEW.instancia_id,date_trunc('hour',NEW.enviado_em),1)
  ON CONFLICT(instancia_id,hora) DO UPDATE SET quantidade=meta_bm_resumo_horas.quantidade+1;
 END IF;
 FOR inst IN SELECT DISTINCT x FROM unnest(ARRAY[CASE WHEN TG_OP<>'INSERT' THEN OLD.instancia_id END,CASE WHEN TG_OP<>'DELETE' THEN NEW.instancia_id END]) x WHERE x IS NOT NULL LOOP
  DELETE FROM meta_bm_resumo_horas WHERE instancia_id=inst AND hora<date_trunc('hour',now()-interval '48 hours');
 END LOOP;
 RETURN NULL;
END $$;

CREATE FUNCTION public.meta_bm_uso_instancia(p_instancia uuid) RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE corte timestamptz:=now()-interval '24 hours'; n bigint;
BEGIN
 PERFORM meta_bm_inicializar_resumo(p_instancia);
 SELECT COALESCE(sum(quantidade),0) INTO n FROM meta_bm_resumo_horas WHERE instancia_id=p_instancia AND hora>date_trunc('hour',corte);
 RETURN n+(SELECT count(*) FROM meta_whatsapp_envios_log WHERE instancia_id=p_instancia AND enviado_em>corte AND enviado_em<date_trunc('hour',corte)+interval '1 hour' AND COALESCE(status,'')<>'failed');
END $$;

CREATE FUNCTION public.meta_bm_cotas_owner(p_owner uuid,p_bm uuid DEFAULT NULL)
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

CREATE FUNCTION public.meta_bm_reservar_cota(p_instancia uuid,p_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE bm uuid; c record;
BEGIN
 SELECT i.meta_bm_id INTO bm FROM meta_whatsapp_instances i WHERE i.id=p_instancia AND i.user_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb' AND i.ativo AND i.provider='meta';
 IF bm IS NULL OR p_id IS NULL THEN RETURN jsonb_build_object('ok',false,'motivo','Instância/BM inválida'); END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(bm::text,717));
 IF EXISTS(SELECT 1 FROM meta_bm_cota_reservas WHERE id=p_id) THEN RETURN jsonb_build_object('ok',false,'motivo','Reserva já utilizada'); END IF;
 SELECT * INTO c FROM meta_bm_cotas_owner('ee649720-b8ce-47a2-859e-100a3a9ae6bb',bm) WHERE bm_id=bm;
 IF NOT FOUND OR (NOT c.tier_ilimitado AND c.restantes<=0) THEN RETURN jsonb_build_object('ok',false,'motivo','Cota da BM indisponível ou esgotada'); END IF;
 INSERT INTO meta_bm_cota_reservas(id,instancia_id,bm_id) VALUES(p_id,p_instancia,bm);
 DELETE FROM meta_bm_cota_reservas WHERE bm_id=bm AND criado_em<now()-interval '48 hours';
 RETURN jsonb_build_object('ok',true);
END $$;
CREATE FUNCTION public.meta_bm_finalizar_cota(p_id uuid,p_estado text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF p_estado NOT IN ('incerto','falhou','registrado') THEN RAISE EXCEPTION 'Estado inválido'; END IF;
 IF p_estado='registrado' AND NOT EXISTS(SELECT 1 FROM meta_whatsapp_envios_log WHERE id=p_id) THEN RAISE EXCEPTION 'Envio ainda sem registro'; END IF;
 UPDATE meta_bm_cota_reservas SET estado=p_estado WHERE id=p_id AND estado IN ('reservado','incerto');
END $$;
REVOKE ALL ON FUNCTION public.meta_bm_inicializar_resumo(uuid),public.meta_bm_atualizar_resumo(),public.meta_bm_uso_instancia(uuid),public.meta_bm_cotas_owner(uuid,uuid),public.meta_bm_reservar_cota(uuid,uuid),public.meta_bm_finalizar_cota(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.meta_bm_inicializar_resumo(uuid),public.meta_bm_uso_instancia(uuid),public.meta_bm_cotas_owner(uuid,uuid),public.meta_bm_reservar_cota(uuid,uuid),public.meta_bm_finalizar_cota(uuid,text) TO service_role;
