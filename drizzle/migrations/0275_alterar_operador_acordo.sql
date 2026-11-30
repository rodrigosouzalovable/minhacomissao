CREATE TABLE public.acordo_operador_auditoria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  acordo_id uuid NOT NULL,
  operador_anterior uuid,
  operador_novo uuid NOT NULL,
  alterado_por uuid NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.acordo_operador_auditoria TO authenticated;
GRANT ALL ON public.acordo_operador_auditoria TO service_role;
ALTER TABLE public.acordo_operador_auditoria ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins leem auditoria de operador" ON public.acordo_operador_auditoria
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.alterar_operador_acordo(p_acordo_id uuid, p_novo_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_anterior uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Apenas administradores podem alterar o operador';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_novo_user_id) THEN
    RAISE EXCEPTION 'Operador inválido';
  END IF;
  SELECT user_id INTO v_anterior FROM public.acordos WHERE id = p_acordo_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Acordo não encontrado'; END IF;
  IF v_anterior = p_novo_user_id THEN RETURN; END IF;
  UPDATE public.acordos SET user_id = p_novo_user_id WHERE id = p_acordo_id;
  INSERT INTO public.acordo_operador_auditoria(acordo_id, operador_anterior, operador_novo, alterado_por)
  VALUES (p_acordo_id, v_anterior, p_novo_user_id, auth.uid());
END $$;
REVOKE ALL ON FUNCTION public.alterar_operador_acordo(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.alterar_operador_acordo(uuid, uuid) TO authenticated;