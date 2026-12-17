-- Libera somente esperas criadas exclusivamente pela antiga trava CPF+telefone.
-- Outras transferências humanas, opt-outs e estados ambíguos permanecem intactos.
DELETE FROM public.meta_whatsapp_contato_etiquetas ce
USING public.iago_conversa_estado s, public.meta_whatsapp_etiquetas e
WHERE ce.contato_id = s.contato_id
  AND ce.etiqueta_id = e.id
  AND lower(e.nome) = 'aguardando humano'
  AND s.etapa = 'identidade_nao_confirmada'
  AND s.contexto->>'ultimo_motivo' IN (
    'cadastro precisa de conferência: identidade_nao_confirmada',
    'cadastro precisa de conferência: conflito_com_cpf_confirmado',
    'cadastro precisa de conferência: consulta_inconclusiva'
  );

UPDATE public.iago_conversa_estado
SET etapa = 'conversando',
    aguardando_humano = false,
    contexto = jsonb_set(
      jsonb_set(coalesce(contexto, '{}'::jsonb), '{conferencia_humana_pendente}', 'false'::jsonb, true),
      '{transferencia_humana_definitiva}', 'false'::jsonb, true
    )
WHERE etapa = 'identidade_nao_confirmada'
  AND contexto->>'ultimo_motivo' IN (
    'cadastro precisa de conferência: identidade_nao_confirmada',
    'cadastro precisa de conferência: conflito_com_cpf_confirmado',
    'cadastro precisa de conferência: consulta_inconclusiva'
  );
