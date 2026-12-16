-- Serialize new messages with deletion of old threads. Only old owner threads are updated.
CREATE OR REPLACE FUNCTION public.meta_inbox_proteger_entrada_limpeza() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $fn$
BEGIN
 IF EXISTS(SELECT 1 FROM public.meta_whatsapp_instances i WHERE i.id=NEW.instancia_id AND i.user_id='ee649720-b8ce-47a2-859e-100a3a9ae6bb') THEN
  UPDATE public.meta_whatsapp_contatos c
  SET ultima_mensagem_em=GREATEST(c.ultima_mensagem_em,NEW.timestamp_msg,now()),
      ultima_msg_entrada_em=CASE WHEN NEW.direcao='entrada' THEN GREATEST(c.ultima_msg_entrada_em,NEW.timestamp_msg,now()) ELSE c.ultima_msg_entrada_em END
  WHERE c.instancia_id=NEW.instancia_id AND public.phone_suffix8(c.telefone)=public.phone_suffix8(NEW.telefone)
   AND c.ultima_msg_entrada_em IS NULL AND c.ultima_mensagem_em<=now()-interval '30 days';
 END IF;
 RETURN NEW;
END;
$fn$;
REVOKE ALL ON FUNCTION public.meta_inbox_proteger_entrada_limpeza() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER meta_inbox_proteger_entrada_limpeza BEFORE INSERT ON public.meta_whatsapp_mensagens
 FOR EACH ROW EXECUTE FUNCTION public.meta_inbox_proteger_entrada_limpeza();

