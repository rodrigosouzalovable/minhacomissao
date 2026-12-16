-- Global keyset order avoids sorting every historical conversation before a small batch.
CREATE INDEX IF NOT EXISTS meta_limpeza_ordem_idx
 ON public.meta_whatsapp_contatos(ultima_mensagem_em,id) INCLUDE(instancia_id)
 WHERE ultima_msg_entrada_em IS NULL AND fixado=false AND nao_lido=0;
