-- Each destination list has one resumable import; uncertain provider writes never retry.
CREATE TABLE public.discador_3c_importacoes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES public.profiles(id),
 campanha_id integer NOT NULL CHECK(campanha_id>0),
 lista_id integer NOT NULL CHECK(lista_id>0),
 cursor_cpf text NOT NULL DEFAULT '',
 estado text NOT NULL DEFAULT 'pronto' CHECK(estado IN ('pronto','enviando','concluido','conferir')),
 importados integer NOT NULL DEFAULT 0,
 filtrados integer NOT NULL DEFAULT 0,
 examinados integer NOT NULL DEFAULT 0,
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 UNIQUE(owner_id,campanha_id,lista_id)
);
GRANT SELECT ON public.discador_3c_importacoes TO authenticated;
GRANT ALL ON public.discador_3c_importacoes TO service_role;
ALTER TABLE public.discador_3c_importacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY discador_importacoes_owner ON public.discador_3c_importacoes FOR SELECT TO authenticated
 USING(owner_id=(select auth.uid()) AND (select public.discador_3c_pode_acessar()));
CREATE TABLE public.discador_3c_destinos (
 importacao_id uuid NOT NULL REFERENCES public.discador_3c_importacoes(id),
 telefone_sufixo text NOT NULL CHECK(telefone_sufixo ~ '^[0-9]{8}$'),
 cpf text NOT NULL CHECK(cpf ~ '^[0-9]{11}$' AND cpf<>'01694121720'),
 PRIMARY KEY(importacao_id,telefone_sufixo)
);
GRANT ALL ON public.discador_3c_destinos TO service_role;
ALTER TABLE public.discador_3c_destinos ENABLE ROW LEVEL SECURITY;
CREATE INDEX discador_destinos_cpf_idx ON public.discador_3c_destinos(cpf);
CREATE FUNCTION public.discador_3c_reservar(p_id uuid) RETURNS boolean
 LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 WITH reservado AS (UPDATE public.discador_3c_importacoes SET estado='enviando',atualizado_em=now()
 WHERE id=p_id AND owner_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb'::uuid AND estado='pronto' RETURNING id)
 SELECT EXISTS(SELECT 1 FROM reservado);
 $$;
REVOKE ALL ON FUNCTION public.discador_3c_reservar(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.discador_3c_reservar(uuid) TO service_role;
CREATE FUNCTION public.discador_3c_reservar_destinos(p_id uuid,p_contatos jsonb) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
 DECLARE resultado jsonb; BEGIN
 IF jsonb_typeof(p_contatos)<>'array' OR jsonb_array_length(p_contatos)>100 THEN RAISE EXCEPTION 'Lote inválido'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.discador_3c_importacoes WHERE id=p_id AND estado='enviando' AND owner_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb'::uuid) THEN RAISE EXCEPTION 'Importação sem reserva'; END IF;
 WITH contatos AS (SELECT DISTINCT ON (right(c->>'phone',8)) c FROM jsonb_array_elements(p_contatos) c ORDER BY right(c->>'phone',8),c->>'identifier'),
 gravados AS (INSERT INTO public.discador_3c_destinos(importacao_id,telefone_sufixo,cpf)
 SELECT p_id,right(c->>'phone',8),c->>'identifier' FROM contatos
 ON CONFLICT DO NOTHING RETURNING telefone_sufixo)
 SELECT coalesce(jsonb_agg(c),'[]'::jsonb) INTO resultado FROM contatos JOIN gravados g ON g.telefone_sufixo=right(c->>'phone',8);
 RETURN resultado;
 END $$;
REVOKE ALL ON FUNCTION public.discador_3c_reservar_destinos(uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.discador_3c_reservar_destinos(uuid,jsonb) TO service_role;
ALTER TABLE public.discador_3c_config ADD COLUMN lista_id integer CHECK(lista_id>0);
CREATE TABLE public.discador_3c_chamada_atual (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id),
 agente_id integer NOT NULL CHECK(agente_id>0),
 chamada_id text NOT NULL,
 cpf text NOT NULL CHECK(cpf ~ '^[0-9]{11}$' AND cpf<>'01694121720'),
 campanha_id integer NOT NULL,
 conectado_em timestamptz NOT NULL,
 recebido_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.discador_3c_chamada_atual TO authenticated;
GRANT ALL ON public.discador_3c_chamada_atual TO service_role;
ALTER TABLE public.discador_3c_chamada_atual ENABLE ROW LEVEL SECURITY;
CREATE POLICY discador_chamada_propria ON public.discador_3c_chamada_atual FOR SELECT TO authenticated
 USING(user_id=(select auth.uid()) AND (select public.discador_3c_pode_acessar()) AND EXISTS(
 SELECT 1 FROM public.telefonia_3c_vinculos v WHERE v.user_id=discador_3c_chamada_atual.user_id AND v.agente_id=discador_3c_chamada_atual.agente_id));
ALTER PUBLICATION supabase_realtime ADD TABLE public.discador_3c_chamada_atual;
CREATE FUNCTION public.discador_3c_atualizar_chamada(p_user uuid,p_agente integer,p_chamada text,p_cpf text,p_campanha integer,p_conectado timestamptz)
 RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 INSERT INTO public.discador_3c_chamada_atual(user_id,agente_id,chamada_id,cpf,campanha_id,conectado_em)
 SELECT p_user,p_agente,p_chamada,p_cpf,p_campanha,p_conectado WHERE EXISTS(
 SELECT 1 FROM public.telefonia_3c_vinculos v JOIN public.profiles p ON p.id=v.user_id
 LEFT JOIN public.user_permissions up ON up.user_id=v.user_id
 WHERE v.user_id=p_user AND v.agente_id=p_agente AND p.ativo=true AND (
 p_user='ee649720-b8ce-47a2-859e-100a3a9ae6bb'::uuid OR (
 (public.has_role(p_user,'funcionario') OR public.has_role(p_user,'gestor'))
 AND '/cobmais'=ANY(up.abas_permitidas) AND NOT coalesce(up.parceiro_meta,false) AND coalesce(up.equipe_ume,'padrao')='padrao')))
 ON CONFLICT(user_id) DO UPDATE SET agente_id=EXCLUDED.agente_id,chamada_id=EXCLUDED.chamada_id,
 cpf=EXCLUDED.cpf,campanha_id=EXCLUDED.campanha_id,conectado_em=EXCLUDED.conectado_em,recebido_em=now()
 WHERE discador_3c_chamada_atual.chamada_id<>EXCLUDED.chamada_id AND discador_3c_chamada_atual.conectado_em<EXCLUDED.conectado_em;
 $$;
REVOKE ALL ON FUNCTION public.discador_3c_atualizar_chamada(uuid,integer,text,text,integer,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.discador_3c_atualizar_chamada(uuid,integer,text,text,integer,timestamptz) TO service_role;