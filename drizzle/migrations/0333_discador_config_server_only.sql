-- Campaign destinations must be verified by the authenticated server handler.
REVOKE INSERT, UPDATE, DELETE ON public.discador_3c_config FROM authenticated, anon;
GRANT SELECT ON public.discador_3c_config TO authenticated;
GRANT ALL ON public.discador_3c_config TO service_role;