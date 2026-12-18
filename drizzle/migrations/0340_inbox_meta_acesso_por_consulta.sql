-- Resolve the viewer's folder grants once per statement, not once per contact.
CREATE OR REPLACE FUNCTION public.meta_inbox_caixas_autorizadas()
RETURNS uuid[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT COALESCE(array_agg(f.id), ARRAY[]::uuid[])
 FROM public.meta_inbox_folders f
 WHERE f.owner_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.meta_inbox_folder_members m
               WHERE m.folder_id=f.id AND m.user_id=auth.uid());
$$;
REVOKE ALL ON FUNCTION public.meta_inbox_caixas_autorizadas() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.meta_inbox_caixas_autorizadas() TO authenticated, service_role;

ALTER POLICY meta_contatos_folder_member_select ON public.meta_whatsapp_contatos USING (
 (SELECT public.has_role(auth.uid(), 'admin'::public.app_role))
 OR (folder_id IS NULL AND (SELECT public.can_access_meta_inbox_default(auth.uid())))
 OR folder_id = ANY ((SELECT public.meta_inbox_caixas_autorizadas())::uuid[])
);
ALTER POLICY meta_contatos_folder_restrict ON public.meta_whatsapp_contatos USING (
 (SELECT public.has_role(auth.uid(), 'admin'::public.app_role))
 OR (folder_id IS NULL AND (SELECT public.can_access_meta_inbox_default(auth.uid())))
 OR folder_id = ANY ((SELECT public.meta_inbox_caixas_autorizadas())::uuid[])
) WITH CHECK (
 (SELECT public.has_role(auth.uid(), 'admin'::public.app_role))
 OR (folder_id IS NULL AND (SELECT public.can_access_meta_inbox_default(auth.uid())))
 OR folder_id = ANY ((SELECT public.meta_inbox_caixas_autorizadas())::uuid[])
);
