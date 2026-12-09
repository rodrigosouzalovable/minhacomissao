CREATE OR REPLACE FUNCTION public.meta_concluir_nao_lido_apos_saida()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.direcao <> 'saida' OR NEW.status_envio = 'erro' OR COALESCE(NEW.origem_envio, '') = 'iago' THEN
    RETURN NEW;
  END IF;

  UPDATE public.meta_whatsapp_contatos AS c
  SET ultima_msg_saida_em = GREATEST(COALESCE(c.ultima_msg_saida_em, NEW.timestamp_msg), NEW.timestamp_msg),
      nao_lido = CASE
        WHEN c.ultima_msg_entrada_em IS NULL OR NEW.timestamp_msg >= c.ultima_msg_entrada_em THEN 0
        ELSE c.nao_lido
      END,
      atualizado_em = GREATEST(COALESCE(c.atualizado_em, NEW.timestamp_msg), NEW.timestamp_msg)
  WHERE c.instancia_id = NEW.instancia_id
    AND (
      (NEW.bsuid IS NOT NULL AND c.bsuid = NEW.bsuid)
      OR (
        NEW.telefone IS NOT NULL
        AND public.phone_suffix8(c.telefone) = public.phone_suffix8(NEW.telefone)
      )
    );

  RETURN NEW;
END;
$function$;