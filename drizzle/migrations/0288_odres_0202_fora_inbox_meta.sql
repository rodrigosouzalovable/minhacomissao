CREATE OR REPLACE FUNCTION public.odres_0202_fora_inbox_meta()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF right(regexp_replace(coalesce(NEW.telefone,''), '\D', '', 'g'), 8) = '81810202' THEN
    NEW.inbox_meta_ativo := false;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_odres_0202_fora_inbox_meta ON public.user_whatsapp_instances;
CREATE TRIGGER trg_odres_0202_fora_inbox_meta BEFORE INSERT OR UPDATE ON public.user_whatsapp_instances
FOR EACH ROW EXECUTE FUNCTION public.odres_0202_fora_inbox_meta();