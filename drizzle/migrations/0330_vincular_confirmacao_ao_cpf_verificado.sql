ALTER TABLE public.meta_whatsapp_contatos
  ADD COLUMN IF NOT EXISTS cpf_confirmado_cpf text;

UPDATE public.meta_whatsapp_contatos
SET cpf_confirmado_cpf = cpf
WHERE cpf_confirmado_em IS NOT NULL
  AND cpf_confirmado_cpf IS NULL;

COMMENT ON COLUMN public.meta_whatsapp_contatos.cpf_confirmado_cpf IS 'CPF ao qual a confirmação de identidade pertence; não muda quando a conversa passa a tratar de outro CPF.';
