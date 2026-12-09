DROP POLICY "staff le config ume" ON public.ume_config_global;
DROP POLICY "admin altera config ume" ON public.ume_config_global;
CREATE POLICY "staff le config ume" ON public.ume_config_global FOR SELECT TO authenticated
  USING ((select public.is_staff_member((select auth.uid()))));
CREATE POLICY "admin altera config ume" ON public.ume_config_global FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));