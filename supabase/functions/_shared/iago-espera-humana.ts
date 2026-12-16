type EstadoHumano = {
  etapa?: string | null;
  aguardando_humano?: boolean | null;
  contexto?: Record<string, unknown> | null;
};

/** Legacy button handoffs remain recoverable; doubts never are. */
export function esperaHumanaProtegida(estado: EstadoHumano | null | undefined): boolean {
  if (!estado) return false;
  const ctx = estado.contexto || {};
  if (ctx.conferencia_humana_pendente === true || estado.etapa === 'identidade_nao_confirmada'
    || estado.etapa === 'pix_data_revisao_humana') return true;
  const botaoAntigo = /^cliente solicitou (?:falar com atendente(?: humano)?|atendimento humano)$/i
    .test(String(ctx.ultimo_motivo || ''));
  return !botaoAntigo && (estado.aguardando_humano === true || ctx.transferencia_humana_definitiva === true);
}

/** Persist before changing tags. Re-read instead of overwriting newer claims. No customer sends. */
export async function registrarEsperaHumana(db: any, contatoId: string, motivo: string,
  etapa = 'aguardando_humano'): Promise<void> {
  const { data, error: leitura } = await db.from('iago_conversa_estado')
    .select('contexto').eq('contato_id', contatoId).single();
  if (leitura) throw leitura;
  const { error } = await db.from('iago_conversa_estado').update({
    etapa, aguardando_humano: true, followup_em: null, followup_feito: true, followup_etapa: 3,
    contexto: { ...(data?.contexto || {}), conferencia_humana_pendente: true,
      transferencia_humana_definitiva: true, ultimo_motivo: motivo,
      entrada_pendente: null, pix_data_etapa: null },
  }).eq('contato_id', contatoId);
  if (error) throw error;
}