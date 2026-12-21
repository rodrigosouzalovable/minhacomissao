import { ehCredorNovoMundo } from './novo-mundo-prazo.ts';

export const BLOQUEIO_LEMBRETE_NOVO_MUNDO = 'Lembrete cancelado: vínculo com a Novo Mundo encerrado; não emitimos seus boletos.';
export function bloquearLembreteNovoMundo(empresa: unknown): boolean {
  return empresa === 'ume_novo_mundo' || ehCredorNovoMundo(empresa) || empresa === 'novo_mundo';
}

/** Indexed exact installment lookup; caller client preserves RLS for manual sends. */
export async function conferirCredorLembrete(db: any, pagamentoId: unknown): Promise<string | null> {
  if (pagamentoId == null) return null; // Non-reminder messages remain unchanged.
  if (typeof pagamentoId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(pagamentoId)) {
    throw new Error('Identificação do lembrete inválida');
  }
  const { data, error } = await db.from('pagamentos').select('acordos!inner(empresa)').eq('id', pagamentoId).maybeSingle();
  if (error) throw error;
  if (!data?.acordos) throw new Error('Não foi possível conferir o acordo deste lembrete');
  const acordo = Array.isArray(data.acordos) ? data.acordos[0] : data.acordos;
  return bloquearLembreteNovoMundo(acordo?.empresa) ? BLOQUEIO_LEMBRETE_NOVO_MUNDO : null;
}

/** Recovery jobs may mix creditors; the item's creditor takes precedence over the job fallback. */
export function bloquearItemLembreteNovoMundo(job: { nome_campanha?: string; credor?: string }, item: { credor?: string | null }): boolean {
  const nome = String(job.nome_campanha || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const lembrete = /^(Recuperacao quebrados|Repescagem 1ª parcela auto|Lembrete)/i.test(nome);
  return lembrete && bloquearLembreteNovoMundo(item.credor || job.credor);
}
