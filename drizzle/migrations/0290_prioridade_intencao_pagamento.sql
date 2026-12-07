CREATE OR REPLACE FUNCTION public.meta_prioridade_pagamento_trg()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.direcao = 'entrada' AND NEW.conteudo IS NOT NULL AND length(NEW.conteudo) <= 300
     AND NEW.conteudo ~* '(quero\s+o\s+boleto|enviar\s+pix\s+agora|segunda\s+via|2[ªa]?\s*via|preciso\s+do\s+boleto|manda(r)?\s+o?\s*(boleto|pix)|envia(r)?\s+o?\s*(boleto|pix)|chave\s+pix|c[oó]digo\s+(de\s+barras|pix)|linha\s+digit[aá]vel|quero\s+pagar|pix\s+copia)' THEN
    UPDATE public.meta_whatsapp_contatos SET prioridade_pagamento_em = now()
     WHERE instancia_id = NEW.instancia_id AND telefone = NEW.telefone;
  ELSIF NEW.direcao = 'saida' AND NEW.origem_envio = 'humano' THEN
    UPDATE public.meta_whatsapp_contatos SET prioridade_pagamento_em = NULL
     WHERE instancia_id = NEW.instancia_id AND telefone = NEW.telefone AND prioridade_pagamento_em IS NOT NULL;
  END IF;
  RETURN NEW;
END $$;