// Novo Mundo encerra conosco em 14/12/2026: nenhum boleto/pagamento pode ser prometido depois disso.
export const NOVO_MUNDO_DATA_LIMITE = '2026-12-14';

export function ehCredorNovoMundo(credor: unknown): boolean {
  return /novo\s*mundo/i.test(String(credor || ''));
}

export function novoMundoPrazoEncerrado(hojeIso: string): boolean {
  return String(hojeIso).slice(0, 10) > NOVO_MUNDO_DATA_LIMITE;
}

export const NOVO_MUNDO_VINCULO_ENCERRADO_EM = '2026-12-18';

export const REGRA_PROMPT_NOVO_MUNDO =
  'NOVO MUNDO (OBRIGATÓRIO): nosso vínculo foi encerrado em 18/12/2026. Não representamos mais a Novo Mundo e não emitimos seus boletos. ' +
  'Para solicitar boleto para pagamento, o cliente deve contatar diretamente a Novo Mundo exclusivamente por ligação ao (11) 4020-4055. ' +
  'Não indicar WhatsApp, nosso portal, transferência para nossa equipe ou prometer emissão/retorno com boleto.';

export const RESPOSTA_PRAZO_NOVO_MUNDO =
  'Essa condição da Novo Mundo é exclusiva para pagamento até segunda-feira, 14/12, nosso último dia com esse desconto. Depois dessa data não conseguimos manter esse valor nem gerar boleto. Consegue pagar até o dia 14?';

export const RESPOSTA_NOVO_MUNDO_ENCERRADO =
  'Nosso atendimento não emite mais boletos da Novo Mundo, pois nosso vínculo com a empresa foi encerrado. Para solicitar seu boleto para pagamento, entre em contato diretamente com a Novo Mundo, exclusivamente por ligação para o telefone (11) 4020-4055.';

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

/** Only confirmed creditor evidence may trigger the payment redirect. */
export function orientarBoletoNovoMundo(credor: unknown, ambiguo: boolean, pedidoPagamento: boolean): boolean {
  return !ambiguo && pedidoPagamento && ehCredorNovoMundo(credor);
}
