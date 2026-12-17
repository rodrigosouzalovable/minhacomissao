-- Capture the current cursor and counts in the same statement as the lease.
CREATE FUNCTION public.discador_3c_reservar_snapshot(p_id uuid) RETURNS jsonb
 LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 WITH reservado AS (UPDATE public.discador_3c_importacoes SET estado='enviando',atualizado_em=now()
 WHERE id=p_id AND owner_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb'::uuid AND estado='pronto' RETURNING *)
 SELECT to_jsonb(reservado) FROM reservado;
 $$;
REVOKE ALL ON FUNCTION public.discador_3c_reservar_snapshot(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.discador_3c_reservar_snapshot(uuid) TO service_role;
COMMENT ON FUNCTION public.discador_3c_reservar(uuid) IS 'DEPRECATED: replaced by discador_3c_reservar_snapshot for cursor/count consistency.';