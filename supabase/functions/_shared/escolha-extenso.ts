/** Explicit customer installment units; never turns a date or an offer into consent. */
export function parcelasPorExtenso(texto: string): number | null {
  const t = String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const numeros: Record<string, number> = { duas: 2, dois: 2, quatro: 4, seis: 6, oito: 8, dez: 10,
    doze: 12, quatorze: 14, catorze: 14, dezesseis: 16, dezoito: 18 };
  const encontrados = [...t.matchAll(/\b(duas|dois|quatro|seis|oito|dez|doze|quatorze|catorze|dezesseis|dezoito)\s+(?:vezes|parcelas)\b/g)];
  if (encontrados.length !== 1) return null;
  const m = encontrados[0], antes = t.slice(0, m.index).split(/[.!?;,]/).at(-1) || '';
  if (/\b(?:nao|nem|talvez|ate|se|ou)\b/.test(antes) || /\b(?:ou|se)\b/.test(t.slice(m.index! + m[0].length))) return null;
  return numeros[m[1]];
}