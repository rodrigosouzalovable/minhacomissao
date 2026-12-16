ALTER TABLE public.meta_whatsapp_contatos
  ADD COLUMN IF NOT EXISTS cpf_confirmado_em timestamptz,
  ADD COLUMN IF NOT EXISTS cpf_confirmado_origem text;

COMMENT ON COLUMN public.meta_whatsapp_contatos.cpf_confirmado_em IS 'Quando a associação entre o CPF e o telefone desta conversa foi confirmada por fonte oficial, acordo ativo ou administrador.';
COMMENT ON COLUMN public.meta_whatsapp_contatos.cpf_confirmado_origem IS 'Origem da confirmação da identidade: carteira_sftp, acordo_ativo, ume_oficial ou manual_admin.';