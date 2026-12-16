// The assistant never sends a customer the same text twice. Pure helpers; the
// send guard in iago.ts reads the conversation's own recent assistant sends.
export type SaidaAnterior = { conteudo?: string | null; criado_em?: string | null };

export const JANELA_REPETICAO_MS = 24 * 3600_000;
/** A payment code may be sent again on request, never in a burst. */
export const JANELA_REPETICAO_PIX_MS = 10 * 60_000;

export const normalizarRepeticao = (valor: unknown) => String(valor || '')
  .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();

const temCodigoPagamento = (texto: string) => /000201\d{6,}|linha digitavel|\b\d{5}\.?\d{5}\s?\d{5}\.?\d{6}/i.test(texto);

/** Same or near-identical (one contains the other) text already sent inside the window. */
export function textoRepetido(texto: string, anteriores: SaidaAnterior[], agoraMs = Date.now()): boolean {
  const candidata = normalizarRepeticao(texto);
  if (!candidata) return false;
  const janela = temCodigoPagamento(texto) ? JANELA_REPETICAO_PIX_MS : JANELA_REPETICAO_MS;
  return anteriores.some((m) => {
    const quando = Date.parse(String(m.criado_em || ''));
    if (Number.isFinite(quando) && agoraMs - quando > janela) return false;
    const anterior = normalizarRepeticao(m.conteudo);
    if (!anterior) return false;
    return anterior === candidata || (anterior.length >= 30 && candidata.length >= 30
      && (anterior.includes(candidata) || candidata.includes(anterior)));
  });
}

/** WhatsApp system notices stored as incoming text; they are not customer speech. */
export function ehEventoSistema(texto: unknown): boolean {
  const t = String(texto || '').trim();
  return /^📞\s*Cliente (permitiu|recusou) ligações/i.test(t) || /^🚫\s*O cliente apagou esta mensagem/i.test(t);
}
