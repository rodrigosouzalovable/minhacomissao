// Novo Mundo encerra conosco em 14/12/2026: nenhum boleto/pagamento pode ser prometido depois disso.
export const NOVO_MUNDO_DATA_LIMITE = '2026-12-14';

export function ehCredorNovoMundo(credor: unknown): boolean {
  return /novo\s*mundo/i.test(String(credor || ''));
}

export function novoMundoPrazoEncerrado(hojeIso: string): boolean {
  return String(hojeIso).slice(0, 10) > NOVO_MUNDO_DATA_LIMITE;
}

export const REGRA_PROMPT_NOVO_MUNDO =
  'PRAZO NOVO MUNDO (OBRIGATÓRIO): a condição da Novo Mundo vale somente para pagamento até segunda-feira, 14/12. ' +
  'É PROIBIDO oferecer, aceitar ou prometer boleto, vencimento, parcela ou pagamento depois de 14/12, e é PROIBIDO oferecer parcelamento. ' +
  'Se o cliente pedir para pagar depois, explique com educação que não é possível: a condição é exclusiva até 14/12 e não conseguimos manter esse valor após essa data.';

export const RESPOSTA_PRAZO_NOVO_MUNDO =
  'Essa condição da Novo Mundo é exclusiva para pagamento até segunda-feira, 14/12, nosso último dia com esse desconto. Depois dessa data não conseguimos manter esse valor nem gerar boleto. Consegue pagar até o dia 14?';

export const RESPOSTA_NOVO_MUNDO_ENCERRADO =
  'Recebemos sua mensagem sobre a Novo Mundo. Vou verificar com a equipe e retornamos por aqui.';

function normalizar(t: string) {
  return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** true se o texto promete pagamento/boleto após 14/12 ou parcelamento. */
export function respostaNovoMundoViolaPrazo(texto: string): boolean {
  const t = normalizar(String(texto || ''));
  for (const m of t.matchAll(/\b(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?\b/g)) {
    const d = Number(m[1]), mes = Number(m[2]);
    let ano = m[3] ? Number(m[3]) : 2026;
    if (ano < 100) ano += 2000;
    if (mes < 1 || mes > 12 || d < 1 || d > 31) continue;
    const iso = `${ano}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (iso > NOVO_MUNDO_DATA_LIMITE) return true;
  }
  if (/\b(1[5-9]|2\d|3[01])\s+de\s+dezembro\b/.test(t)) return true;
  if (/\bde\s+(janeiro|fevereiro|marco)\b/.test(t) || /\b(mes que vem|proximo mes|ano que vem)\b/.test(t)) return true;
  if (/\b([2-9]|1\d|2[0-4])\s*x\b/.test(t) || /\bparcel(as|ado|amento|ar)\b/.test(t)) return true;
  return false;
}

export function aplicarPrazoNovoMundo(mensagens: string[], hojeIso: string): string[] {
  if (novoMundoPrazoEncerrado(hojeIso)) return [RESPOSTA_NOVO_MUNDO_ENCERRADO];
  if (mensagens.some(respostaNovoMundoViolaPrazo)) return [RESPOSTA_PRAZO_NOVO_MUNDO];
  return mensagens;
}
