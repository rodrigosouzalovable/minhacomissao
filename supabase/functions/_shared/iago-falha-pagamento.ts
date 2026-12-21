import { notificarAdmin } from './notificar-admin.ts';

export const TIPO_FALHA_IAGO = 'iago_falha_pagamento';
const OWNER = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
export function erroEntregaPagamento(envio: any): string | null {
  return envio?.erro || envio?.destinatarioInvalido || envio?.repetida || !envio?.mensagemId
    ? 'WhatsApp não confirmou o envio do boleto/PIX.' : null;
}
/** Provider helpers may throw; normalize refusal without allowing a generic financial retry. */
export async function enviarPagamentoComprovado(enviar: () => Promise<any>): Promise<any> {
  try { return await enviar(); }
  catch { return { mensagemId: null, erro: 'WhatsApp não confirmou o envio do boleto/PIX.' }; }
}
export function motivoPagamentoSeguro(motivo: unknown): string {
  const t = String(motivo || '');
  if (/422|ume_fechamento|ume_simulacao/.test(t)) return 'A UME recusou a solicitação; conferir a negociação no Backoffice.';
  if (/acordo_existente/.test(t)) return 'Há um acordo anterior; conferir antes de criar outro.';
  if (/boleto_nao_emitido|PAYMENT_ID|RENEGOTIATION_PAYMENT|identificador/.test(t)) return 'Não foi possível emitir a parcela com os códigos oficiais.';
  if (/envio|WhatsApp|destinatario/.test(t)) return 'WhatsApp não confirmou o envio do boleto/PIX.';
  if (/sem_parcelas/.test(t)) return 'Não há parcelas disponíveis na remessa atual.';
  return 'A operação ficou inconclusiva; conferir antes de emitir ou criar novamente.';
}
/** One owner-only alert per conversation/day, using the existing private queue and sender configuration. */
export async function avisarFalhaPagamentoIago(db: any, p: {
  contato: any; hoje: string; motivo: unknown; escolha?: string; data?: string | null; acordoId?: string | null;
}, notificar = notificarAdmin): Promise<void> {
  if (p.contato?.user_id !== OWNER || p.contato?.folder_id != null) return;
  try {
    const { data: cfg, error } = await db.from('admin_notificacoes_config').select('tipos_permitidos').eq('id', 1).maybeSingle();
    if (error || !cfg?.tipos_permitidos?.includes(TIPO_FALHA_IAGO)) return;
    await notificar(db, {
      tipo: TIPO_FALHA_IAGO,
      chaveIdempotencia: `iago-falha-pagamento:${p.contato.id}:${p.hoje}`,
      mensagem: [
        '⚠️ *IAGO — boleto/PIX não enviado ao cliente*',
        `Cliente: ${String(p.contato.nome || 'Cliente').slice(0, 100)}`,
        `CPF: ${String(p.contato.cpf || 'não identificado').slice(0, 20)}`,
        `Telefone: ${String(p.contato.telefone || '').slice(0, 20)}`,
        p.escolha ? `Condição: ${p.escolha}` : '', p.data ? `Primeiro pagamento: ${p.data}` : '',
        p.acordoId ? `Acordo registrado: ${p.acordoId}. NÃO criar outro acordo.` : 'Conferir se a UME registrou o acordo antes de repetir a operação.',
        `Motivo: ${motivoPagamentoSeguro(p.motivo)}`,
        'Abra a conversa na caixa PADRÃO e conclua o atendimento manualmente.',
      ].filter(Boolean).join('\n'),
    });
  } catch (e) { console.error('[IAGO] falha ao enfileirar aviso de pagamento', motivoPagamentoSeguro(e)); }
}