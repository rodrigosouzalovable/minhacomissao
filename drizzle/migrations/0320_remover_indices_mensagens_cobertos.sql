-- Preserve composite indexes with the same leading columns and ordering.
SET LOCAL lock_timeout='1s';
DROP INDEX public.idx_meta_mensagens_instancia_suffix;
DROP INDEX public.idx_meta_mensagens_inst_criado;