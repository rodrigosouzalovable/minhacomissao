CREATE OR REPLACE FUNCTION public.pode_gerir_teto_caixa(_uid uuid, _caixa text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT public.has_role(_uid, 'admin')
    OR (_caixa = 'global' AND EXISTS (SELECT 1 FROM public.meta_inbox_folders f WHERE f.owner_id = _uid))
    OR (_caixa NOT IN ('padrao','global') AND EXISTS (
      SELECT 1 FROM public.meta_inbox_folders f WHERE f.id::text = _caixa AND f.owner_id = _uid));
$function$;
GRANT EXECUTE ON FUNCTION public.pode_gerir_teto_caixa(uuid, text) TO authenticated;
COMMENT ON TABLE public.ume_teto_parcelas_caixa IS 'Only the row caixa=global is used; per-box rows are DEPRECATED.';