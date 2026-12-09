CREATE OR REPLACE FUNCTION public.higienizacao_guardar_marcacao_manual() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_user uuid; v_contato public.meta_whatsapp_contatos%ROWTYPE; v_carteira text; v_cpf text;
BEGIN
 IF NEW.motivo NOT IN ('blacklist: não é o cliente','pessoa_errada: cliente informou que não é a pessoa procurada') OR NEW.instancia_id IS NULL THEN RETURN NEW; END IF;
 SELECT i.user_id INTO v_user FROM public.meta_whatsapp_instances i WHERE i.id=NEW.instancia_id AND i.partner_client_id IS NULL;
 IF v_user IS NULL OR NOT public.has_role(v_user,'admin'::public.app_role) THEN RETURN NEW; END IF;
 SELECT c.* INTO v_contato FROM public.meta_whatsapp_contatos c WHERE c.instancia_id=NEW.instancia_id AND public.phone_suffix8(c.telefone)=NEW.telefone_sufixo AND c.cpf IS NOT NULL ORDER BY c.atualizado_em DESC LIMIT 1;
 IF NOT FOUND THEN RETURN NEW; END IF;
 v_cpf:=public.cpf_normalize(v_contato.cpf);
 SELECT c.carteira INTO v_carteira FROM public.ume_carteira_clientes c WHERE c.cpf=v_cpf AND c.carteira IN ('201845262','217490215');
 IF v_carteira IS NULL THEN RETURN NEW; END IF;
 INSERT INTO public.higienizacao_contatos_inbox(user_id,cpf,telefone,telefone_sufixo,credor,status,motivo,evidencia,origem,instancia_id,contato_id,identificado_em)
 VALUES(v_user,v_cpf,NEW.telefone,NEW.telefone_sufixo,CASE WHEN v_carteira='201845262' THEN 'UME' ELSE 'ODRES CRED' END,'confirmado','Marcado como não é o cliente',NEW.motivo,'marcacao_manual',NEW.instancia_id,v_contato.id,NEW.atualizado_em)
 ON CONFLICT(user_id,cpf,telefone_sufixo,credor) DO UPDATE SET status='confirmado',motivo=EXCLUDED.motivo,evidencia=EXCLUDED.evidencia,origem=EXCLUDED.origem,contato_id=EXCLUDED.contato_id,identificado_em=EXCLUDED.identificado_em;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.higienizacao_guardar_marcacao_manual() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER higienizacao_marcacao_manual AFTER INSERT OR UPDATE OF motivo ON public.meta_destinatario_supressao FOR EACH ROW EXECUTE FUNCTION public.higienizacao_guardar_marcacao_manual();