CREATE OR REPLACE FUNCTION public.amaral_marcar_acordo(_contato uuid, _marcado boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _qual uuid := 'cc1df1df-38b3-4be8-a020-b74ba2271388';
BEGIN
 IF _uid IS NULL OR _marcado IS NULL OR NOT EXISTS (SELECT 1 FROM public.user_permissions WHERE user_id=_uid AND (equipe_ume='amaral' OR (user_id='a3e72fe9-5522-42ce-a0ce-fc1113a45f20' AND parceiro_meta))) THEN
  RAISE EXCEPTION 'Somente a equipe Thiago (Amaral) pode marcar acordos.' USING ERRCODE='42501';
 END IF;
 IF NOT EXISTS (SELECT 1 FROM public.meta_whatsapp_contatos c JOIN public.meta_whatsapp_instances i ON i.id=c.instancia_id WHERE c.id=_contato AND i.user_id='a3e72fe9-5522-42ce-a0ce-fc1113a45f20' AND public.can_view_meta_contato_folder(_uid,c.folder_id)) THEN
  RAISE EXCEPTION 'Conversa não autorizada da equipe Amaral.' USING ERRCODE='42501';
 END IF;
 IF _marcado THEN
  INSERT INTO public.meta_contato_qualificacao(contato_id,qualificacao_id,user_id) VALUES (_contato,_qual,_uid) ON CONFLICT (contato_id,qualificacao_id) DO NOTHING;
 ELSE
  DELETE FROM public.meta_contato_qualificacao WHERE contato_id=_contato AND qualificacao_id=_qual;
 END IF;
 RETURN _marcado;
END $$;
REVOKE ALL ON FUNCTION public.amaral_marcar_acordo(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.amaral_marcar_acordo(uuid,boolean) TO authenticated;