CREATE OR REPLACE FUNCTION public.ume_equipe_teto()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT CASE WHEN (SELECT auth.uid()) IS NULL THEN NULL
 ELSE COALESCE((SELECT equipe_ume FROM public.user_permissions WHERE user_id = (SELECT auth.uid())), 'padrao') END;
$$;
REVOKE ALL ON FUNCTION public.ume_equipe_teto() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ume_equipe_teto() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.pode_gerir_teto_caixa(_uid uuid, _caixa text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT _uid = (SELECT auth.uid()) AND public.is_staff_member(_uid)
 AND _caixa IN ('padrao', 'amaral') AND _caixa = public.ume_equipe_teto()
 AND (public.has_role(_uid, 'admin') OR EXISTS (SELECT 1 FROM public.meta_inbox_folders WHERE owner_id = _uid));
$$;
REVOKE ALL ON FUNCTION public.pode_gerir_teto_caixa(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.pode_gerir_teto_caixa(uuid, text) TO authenticated, service_role;

ALTER POLICY "staff le teto" ON public.ume_teto_parcelas_caixa
 USING (caixa = (SELECT public.ume_equipe_teto()) AND (SELECT public.is_staff_member((SELECT auth.uid()))));
ALTER POLICY "gestor insere teto" ON public.ume_teto_parcelas_caixa
 WITH CHECK (public.pode_gerir_teto_caixa((SELECT auth.uid()), caixa));
ALTER POLICY "gestor altera teto" ON public.ume_teto_parcelas_caixa
 USING (public.pode_gerir_teto_caixa((SELECT auth.uid()), caixa))
 WITH CHECK (public.pode_gerir_teto_caixa((SELECT auth.uid()), caixa));

CREATE OR REPLACE FUNCTION public.obter_teto_ume_equipe()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public
AS $$
DECLARE equipe text; teto integer;
BEGIN
 IF NOT COALESCE(public.is_staff_member((SELECT auth.uid())),false) THEN RAISE EXCEPTION 'Acesso não autorizado'; END IF;
 equipe := public.ume_equipe_teto();
 SELECT max_parcelas INTO teto FROM public.ume_teto_parcelas_caixa WHERE caixa = equipe;
 IF teto IS NULL THEN RAISE EXCEPTION 'Limite da equipe não configurado'; END IF;
 RETURN jsonb_build_object('equipe', equipe, 'max_parcelas', teto, 'pode_editar', public.pode_gerir_teto_caixa((SELECT auth.uid()), equipe));
END;
$$;
REVOKE ALL ON FUNCTION public.obter_teto_ume_equipe() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.obter_teto_ume_equipe() TO authenticated;
COMMENT ON TABLE public.ume_teto_parcelas_caixa IS 'Calculator limits scoped by user_permissions.equipe_ume (padrao/amaral). The global row and old folder rows are DEPRECATED and not accessible to app users.';
