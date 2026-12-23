ALTER TABLE public.alerta_promo_config ADD COLUMN apify_teto_mensal numeric NOT NULL DEFAULT 5 CHECK (apify_teto_mensal BETWEEN 0 AND 100);
CREATE TABLE public.alerta_promo_execucoes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tipo text NOT NULL CHECK(tipo IN ('buscar','postar')), chave text NOT NULL, estado text NOT NULL DEFAULT 'reservado', custo_reservado numeric NOT NULL DEFAULT 0, produto_id uuid REFERENCES public.alerta_promo_produtos(id), run_id text, dataset_id text, detalhe text, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(tipo,chave));
GRANT SELECT ON public.alerta_promo_execucoes TO authenticated;
GRANT ALL ON public.alerta_promo_execucoes TO service_role;
ALTER TABLE public.alerta_promo_execucoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY alerta_promo_execucoes_admin ON public.alerta_promo_execucoes FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE INDEX alerta_promo_execucoes_produto_idx ON public.alerta_promo_execucoes(produto_id);
CREATE INDEX alerta_promo_execucoes_tipo_data_idx ON public.alerta_promo_execucoes(tipo,created_at);
CREATE INDEX alerta_promo_execucoes_pendentes_idx ON public.alerta_promo_execucoes(estado,created_at) WHERE tipo='buscar';
CREATE OR REPLACE FUNCTION public.alerta_promo_reservar(p_tipo text,p_chave text,p_custo numeric DEFAULT 0,p_produto uuid DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.alerta_promo_config; e public.alerta_promo_execucoes; p public.alerta_promo_produtos; inicio timestamptz; qtd int;
BEGIN
IF p_tipo NOT IN ('buscar','postar') OR length(p_chave)>150 OR p_custo<0 THEN RAISE EXCEPTION 'Reserva inválida'; END IF;
PERFORM pg_advisory_xact_lock(91827361);
SELECT * INTO c FROM public.alerta_promo_config WHERE id=1;
IF NOT c.ativo THEN RETURN jsonb_build_object('skipped','inativo'); END IF;
IF EXISTS(SELECT 1 FROM public.alerta_promo_execucoes WHERE tipo=p_tipo AND chave=p_chave) THEN RETURN jsonb_build_object('skipped','ja_reservado'); END IF;
IF p_tipo='buscar' THEN
inicio := date_trunc('month',now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo';
IF p_custo + COALESCE((SELECT sum(custo_reservado) FROM public.alerta_promo_execucoes WHERE tipo='buscar' AND created_at>=inicio),0)>c.apify_teto_mensal THEN RETURN jsonb_build_object('skipped','teto_mensal'); END IF;
ELSE
inicio := date_trunc('day',now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo';
SELECT count(*) INTO qtd FROM public.alerta_promo_execucoes WHERE tipo='postar' AND created_at>=inicio;
qtd := qtd + (SELECT count(*) FROM public.alerta_promo_produtos x WHERE x.postado_em>=inicio AND NOT EXISTS(SELECT 1 FROM public.alerta_promo_execucoes y WHERE y.produto_id=x.id AND y.tipo='postar'));
IF qtd>=c.max_posts_dia THEN RETURN jsonb_build_object('skipped','limite_diario'); END IF;
SELECT * INTO p FROM public.alerta_promo_produtos WHERE status='aprovado' AND (p_produto IS NULL OR id=p_produto) ORDER BY desconto DESC NULLS LAST,created_at,id LIMIT 1 FOR UPDATE;
IF p.id IS NULL THEN RETURN jsonb_build_object('skipped','fila_vazia'); END IF;
UPDATE public.alerta_promo_produtos SET status='enviando' WHERE id=p.id;
END IF;
INSERT INTO public.alerta_promo_execucoes(tipo,chave,custo_reservado,produto_id) VALUES(p_tipo,p_chave,p_custo,p.id) RETURNING * INTO e;
RETURN jsonb_build_object('execucao',to_jsonb(e),'produto',CASE WHEN p.id IS NULL THEN NULL ELSE to_jsonb(p) END);
END $$;
REVOKE ALL ON FUNCTION public.alerta_promo_reservar(text,text,numeric,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.alerta_promo_reservar(text,text,numeric,uuid) TO service_role;