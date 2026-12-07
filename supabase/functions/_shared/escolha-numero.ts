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

/** Resposta que é só um número (com "x", "vezes" ou "quero" opcionais). */
export function escolhaPorNumeroDaProposta(texto: string, opcoes: number[]): EscolhaNumero {
  const t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const m = t.match(/^(?:quero|pode ser|prefiro|fico com|em|no|na|o|a)?\s*(\d{1,2})\s*(?:x|vezes|parcelas?)?\s*[.!?]*$/);
  if (!m || !opcoes.length) return { tipo: 'nenhuma' };
  const n = Number(m[1]);
  if (opcoes.includes(n)) return { tipo: 'escolha', parcelas: n };
  return { tipo: 'duvida', numero: n };
}
