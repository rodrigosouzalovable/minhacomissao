// Uma recusa real de envio por pagamento (#131042) tira o número das campanhas por
// algumas horas, mesmo quando a consulta de saúde da Meta diz que a conta está
// disponível: essa consulta não reflete a pendência de faturamento da BM.
// Só vale para os números do admin; parceiros Meta ficam como estão.
export const DONO_ADMIN = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
export const MOTIVO_RECUSA_PAGAMENTO = 'Pagamento pendente na Meta (#131042): recusa real de envio';
export const HORAS_RECUSA_PAGAMENTO = 6;

export function ehTravaRecusaPagamento(motivo: unknown, ate: unknown, agora = Date.now()): boolean {
  return String(motivo || '').startsWith(MOTIVO_RECUSA_PAGAMENTO) && !!ate && new Date(String(ate)).getTime() > agora;
}

/** Decide o novo estado da pausa; null = não alterar (outra trava, manual ou parceiro). */
export function planoPausaRecusaPagamento(inst: any, agora = Date.now()) {
  if (!inst || inst.user_id !== DONO_ADMIN || inst.pool_fora_manual === true) return null;
  const ateAtual = inst.pausa_automatica_ate ? new Date(inst.pausa_automatica_ate).getTime() : 0;
  const motivo = String(inst.pausa_automatica_motivo || '');
  const outraPausaAtiva = ateAtual > agora && motivo && !/131042|payment|billing|pagamento|faturamento/i.test(motivo);
  if (outraPausaAtiva) return null;
  const ate = agora + HORAS_RECUSA_PAGAMENTO * 3600_000;
  if (ateAtual >= ate) return null;
  return { pausa_automatica_ate: new Date(ate).toISOString(), pausa_automatica_motivo: MOTIVO_RECUSA_PAGAMENTO };
}

export async function pausarPorRecusaPagamento(supabase: any, instId: string) {
  const { data: atual } = await supabase.from('meta_whatsapp_instances')
    .select('id, user_id, pool_fora_manual, pausa_automatica_ate, pausa_automatica_motivo').eq('id', instId).maybeSingle();
  const patch = planoPausaRecusaPagamento(atual);
  if (!patch) return false;
  await supabase.from('meta_whatsapp_instances').update(patch).eq('id', instId);
  return true;
}
