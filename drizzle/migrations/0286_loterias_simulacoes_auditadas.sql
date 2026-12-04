CREATE TABLE public.loterias_resultados (
 modalidade text NOT NULL, concurso integer NOT NULL, data_sorteio date NOT NULL, proximo_concurso integer, proxima_data date, dezenas jsonb NOT NULL DEFAULT '[]', segundo_sorteio jsonb NOT NULL DEFAULT '[]', extras jsonb NOT NULL DEFAULT '{}', premios jsonb NOT NULL DEFAULT '[]', fonte text NOT NULL, capturado_em timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(modalidade,concurso)
);
GRANT SELECT ON public.loterias_resultados TO authenticated;
GRANT ALL ON public.loterias_resultados TO service_role;
ALTER TABLE public.loterias_resultados ENABLE ROW LEVEL SECURITY;
CREATE POLICY loterias_resultados_admin ON public.loterias_resultados FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE TABLE public.loterias_palpites (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), modalidade text NOT NULL, concurso integer NOT NULL, data_alvo date NOT NULL, estrategia text NOT NULL, versao text NOT NULL DEFAULT 'v1', dezenas jsonb NOT NULL, extras jsonb NOT NULL DEFAULT '{}', base_ate integer NOT NULL, amostra integer NOT NULL DEFAULT 0, criado_em timestamptz NOT NULL DEFAULT now(), conferido_em timestamptz, acertos integer, faixas jsonb NOT NULL DEFAULT '[]', premio numeric, custo numeric, aviso_em timestamptz, UNIQUE(modalidade,concurso,estrategia)
);
GRANT SELECT ON public.loterias_palpites TO authenticated;
GRANT ALL ON public.loterias_palpites TO service_role;
ALTER TABLE public.loterias_palpites ENABLE ROW LEVEL SECURITY;
CREATE POLICY loterias_palpites_admin ON public.loterias_palpites FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE INDEX loterias_palpites_pendentes ON public.loterias_palpites(modalidade,concurso) WHERE conferido_em IS NULL;
CREATE INDEX loterias_palpites_alertas ON public.loterias_palpites(modalidade,concurso) WHERE aviso_em IS NULL AND premio > 0;
CREATE TABLE public.loterias_sync (
 modalidade text PRIMARY KEY, ultimo_sucesso timestamptz, ultima_tentativa timestamptz, erro text, total_historico integer NOT NULL DEFAULT 0, historico_completo boolean NOT NULL DEFAULT false, fonte text, atualizado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.loterias_sync TO authenticated;
GRANT ALL ON public.loterias_sync TO service_role;
ALTER TABLE public.loterias_sync ENABLE ROW LEVEL SECURITY;
CREATE POLICY loterias_sync_admin ON public.loterias_sync FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE TABLE public.loterias_config (
 id integer PRIMARY KEY DEFAULT 1, ativo boolean NOT NULL DEFAULT true, alertas boolean NOT NULL DEFAULT true, lock_ate timestamptz, lock_id uuid, ultima_execucao timestamptz
);
GRANT SELECT, UPDATE(ativo,alertas) ON public.loterias_config TO authenticated;
GRANT ALL ON public.loterias_config TO service_role;
ALTER TABLE public.loterias_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY loterias_config_admin ON public.loterias_config FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
INSERT INTO public.loterias_config(id) VALUES(1);
CREATE FUNCTION public.loterias_claim_execucao(p_lock uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN UPDATE public.loterias_config SET lock_ate=now()+interval '10 minutes',lock_id=p_lock WHERE id=1 AND ativo AND (lock_ate IS NULL OR lock_ate<now()); RETURN FOUND; END $$;
REVOKE ALL ON FUNCTION public.loterias_claim_execucao(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.loterias_claim_execucao(uuid) TO service_role;