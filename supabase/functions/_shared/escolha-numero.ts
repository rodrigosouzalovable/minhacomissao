// Interpreta respostas curtas ("14", "14x", "quero 14") à proposta de parcelamento.
// Puro: sem acesso a banco, para ser testável.

/** Opções de parcelas citadas numa mensagem de proposta ("3x de R$ 488,84 • 14x de R$ 104,75"). */
export function opcoesDaProposta(texto: string): number[] {
  const out = new Set<number>();
  for (const m of String(texto || '').matchAll(/\b(\d{1,2})\s*x\s*de\s*R\$/gi)) {
    const n = Number(m[1]);
    if (n >= 2 && n <= 24) out.add(n);
  }
  return [...out].sort((a, b) => a - b);
}

export type EscolhaNumero =
  | { tipo: 'escolha'; parcelas: number }
  | { tipo: 'duvida'; numero: number }
  | { tipo: 'nenhuma' };

/** An explicit generic parceling choice identifies a plan only when the
 * delivered proposal has exactly one eligible option. */
export function escolhaParceladoUnico(texto: string, opcoes: number[]): number | null {
  const t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const validas = [...new Set(opcoes)].filter(n => n >= 2 && n <= 10 && n % 2 === 0);
  return /^(?:quero |prefiro |pode ser )?parcelad[oa][.!\s]*$/.test(t) && validas.length === 1 ? validas[0] : null;
}

/** Resposta que é só um número (com "x", "vezes" ou "quero" opcionais). */
export function escolhaPorNumeroDaProposta(texto: string, opcoes: number[], contexto: { novaNegociacao?: boolean; aguardandoData?: boolean } = {}): EscolhaNumero {
  const t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const m = t.match(/^(?:quero|pode ser|prefiro|fico com|em|no|na|o|a)?\s*(\d{1,2})\s*(?:x|vezes|parcelas?)?\s*[.!?]*$/);
  if (!m) return { tipo: 'nenhuma' };
  const n = Number(m[1]);
  if (contexto.novaNegociacao) {
    // A bare number while waiting for a date is ambiguous; explicit units are not.
    if (contexto.aguardandoData && !/x|vezes|parcelas?/.test(t)) return { tipo: 'nenhuma' };
    return n >= 2 ? { tipo: 'escolha', parcelas: n } : { tipo: 'nenhuma' };
  }
  if (!opcoes.length) return { tipo: 'nenhuma' };
  if (opcoes.includes(n)) return { tipo: 'escolha', parcelas: n };
  return { tipo: 'duvida', numero: n };
}
