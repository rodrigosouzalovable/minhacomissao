const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const perguntaSobreGolpe = (texto: string): boolean => /\b(golpe|golpista|fraude|fraudulento)\b|link.*(?:seguro|oficial|confiavel)|(?:seguro|oficial|confiavel).*link/.test(norm(texto));
const urls = (texto: string) => (texto.match(/https:\/\/[^\s<>]+/g) || []).map(u => u.replace(/[),;.!*]+$/, ''));

/** Certify only an exact invoice URL issued by the API and actually sent in this thread. */
export function respostaLinkOficial(texto: string, credor: string, identidadeOk: boolean,
  historico: Array<{ direcao: string; conteudo?: string | null }>,
  registros: Array<{ invoice_url: string | null; origem: string; ambiente: string }>): string | null {
  if (!identidadeOk || !perguntaSobreGolpe(texto)) return null;
  const nome = /^ume$/i.test(credor.trim()) ? 'UME' : /^odres[ _]?cred$/i.test(credor.trim()) ? 'ODRES CRED' : null;
  if (!nome) return null;
  const enviadas = historico.filter(m => m.direcao === 'saida').flatMap(m => urls(m.conteudo || ''));
  const oficiais = registros.filter(r => r.ambiente === 'prd' &&
    ['iago_acordo', 'iago_boleto_imediato', 'iago_repescagem', 'atendente', 'iago'].includes(r.origem))
    .map(r => r.invoice_url).filter((u): u is string => !!u && enviadas.includes(u));
  const mencionadas = urls(texto);
  if (!oficiais.length || (mencionadas.length && mencionadas.some(u => !oficiais.includes(u)))) return null;
  return `Entendo sua preocupação. O link do boleto que enviamos nesta conversa é oficial da ${nome}, emitido pelo sistema de pagamentos da ${nome}. Antes de pagar, confira os dados do beneficiário no seu banco.`;
}