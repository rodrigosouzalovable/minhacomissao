import { dataPix, type MensagemTurnoPix } from './pix-data.ts';

export const PERGUNTA_DATA_REPESCAGEM = 'Claro! Qual a melhor data para o pagamento?';
export const DATA_INVALIDA_REPESCAGEM = 'Me informe a data desejada para o pagamento, por favor.';
export const DATA_FORA_REPESCAGEM = 'Não consigo alterar para essa data. Você consegue escolher uma data mais próxima?';
export const CONFIRMAR_PEDIDO_REPESCAGEM = 'Você ainda deseja alterar a data do pagamento?';

export function isoRepescagem(data: unknown): data is string {
  if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const d = new Date(`${data}T12:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === data;
}
export function diaPedidoRepescagem(timestamp: unknown): string | null {
  if (typeof timestamp !== 'string' || !timestamp.includes('T')) return null;
  const d = new Date(timestamp);
  if (!Number.isFinite(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
  const part = (tipo: string) => parts.find(p => p.type === tipo)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function limiteRepescagem(pedido: string): string | null {
  if (!isoRepescagem(pedido)) return null;
  const d = new Date(`${pedido}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 5);
  return d.toISOString().slice(0, 10);
}
export function dataPermitidaRepescagem(data: unknown, hoje: string, pedido: string | null): data is string {
  const limite = pedido && limiteRepescagem(pedido);
  return isoRepescagem(data) && isoRepescagem(hoje) && !!limite && pedido! <= hoje && data >= hoje && data <= limite;
}
export function extrairDataRepescagem(texto: string, hoje: string): string | null {
  // Preserve dotted/dashed Brazilian dates without changing ISO dates.
  if (/\b\d{4}-\d{2}-\d{2}\b/.test(texto)) return dataPix(texto, hoje);
  return dataPix(texto.replace(/\b(\d{1,2})[.-](\d{1,2})(?:[.-](\d{2}|\d{4}))?\b/g,
    (_, d, m, y) => `${d}/${m}${y ? `/${y}` : ''}`), hoje);
}
export function pedidoAlteracaoRepescagem(texto: string, hoje: string): boolean {
  return /alterar|mudar|trocar|outra data|outro dia|data/i.test(texto) && !extrairDataRepescagem(texto, hoje);
}
type MensagemRepescagem = MensagemTurnoPix & { id?: string; wa_message_id?: string };
const ehLembreteRepescagem = (m: MensagemRepescagem) => m.direcao === 'saida' && (/parcela_vencida/i.test(m.template_nome || '') || /acordo foi formalizado mas identificamos que a parcela venceu/i.test(m.conteudo || ''));
/** A new reminder is a new request cycle; a repeated reply to the same one is not. */
export function contextoRepescagemAtual(contexto: Record<string, unknown>, mensagens: MensagemRepescagem[]): Record<string, unknown> {
  const lembrete = [...mensagens].reverse().find(ehLembreteRepescagem);
  if (!lembrete) return contexto;
  const id = lembrete.id || lembrete.wa_message_id;
  const dia = diaPedidoRepescagem(lembrete.criado_em);
  const mudou = contexto.repescagem_template_id && id && contexto.repescagem_template_id !== id;
  const antigo = isoRepescagem(contexto.repescagem_pedido_em) && dia && contexto.repescagem_pedido_em < dia;
  return {
    ...contexto,
    ...(mudou || antigo ? { repescagem_pedido_em: null, repescagem_aguardando_data: false, repescagem_confirmar_novo_pedido: false } : {}),
    ...(id ? { repescagem_template_id: id } : {}),
  };
}
/** Recover the first request after the latest reminder, never a later repeated click. */
export function recuperarPedidoRepescagem(contexto: Record<string, unknown>, mensagens: MensagemRepescagem[], hoje: string): string | null {
  contexto = contextoRepescagemAtual(contexto, mensagens);
  if (isoRepescagem(contexto.repescagem_pedido_em)) return contexto.repescagem_pedido_em <= hoje ? contexto.repescagem_pedido_em : null;
  let inicio = -1;
  mensagens.forEach((m, i) => {
    if (ehLembreteRepescagem(m)) inicio = i;
  });
  if (inicio < 0) return null; // A truncated history cannot prove this is the original request.
  const pedido = mensagens.slice(inicio + 1).find(m => m.direcao === 'entrada' && pedidoAlteracaoRepescagem(m.transcricao || m.conteudo || '', hoje));
  const dia = diaPedidoRepescagem(pedido?.criado_em);
  return dia && dia <= hoje ? dia : null;
}
/** Validate both the requested date and the official response before any send/accounting write. */
export async function executarAlteracaoRepescagem(data: string, hoje: string, pedido: string | null, deps: {
  emitir: (data: string) => Promise<{ vencimento: unknown } | null>;
  enviarSalvar: () => Promise<void>;
}): Promise<boolean> {
  if (!dataPermitidaRepescagem(data, hoje, pedido)) return false;
  const resultado = await deps.emitir(data);
  if (!resultado || !dataPermitidaRepescagem(resultado.vencimento, hoje, pedido)) return false;
  await deps.enviarSalvar();
  return true;
}
