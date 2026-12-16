// Deterministic payment-date dialogue: no AI and no accounting due-date edits.
export type EtapaPix = 'hoje' | 'data' | null;
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const etiquetaRodrigoPix = (tags: string[]) => tags.some(t => norm(t.replace(/^atendente:\s*/i, '')) === 'rodrigo ribeiro de souza');
export const credorPixData = (s: string) => /^(ume|odres(?: cred)?)$/i.test(s.trim());
export function pedidoPixData(texto: string): boolean {
  const t = norm(texto);
  if (/^(pix|boleto)[.!?]*$/.test(t)) return true;
  if (/^(quero o boleto|sim[,! ]*enviar pix agora|preciso da (2[aª]?|segunda) via)[.!?]*$/.test(t)) return true;
  if (/mensagem automatica|resposta automatica|fora do horario|promocao|oferta imperdivel/.test(t)) return false;
  if (/\b(nao quero|nao preciso|ja paguei|paguei|comprovante)\b/.test(t)) return false;
  return /\b(pix|boleto|segunda via|2ª via|linha digitavel)\b/.test(t) && /\b(quero|preciso|manda|mande|envia|envie|enviar|pode|gerar|gera|solicito|me passa|me da|pagar|pagamento|cad[eê])\b/.test(t);
}
function isoValido(y: number, m: number, d: number): string | null {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? dt.toISOString().slice(0, 10) : null;
}
export function dataPix(texto: string, hoje: string): string | null {
  const t = norm(texto), base = new Date(`${hoje}T12:00:00Z`);
  const soma = (dias: number) => { const d = new Date(base); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
  const iso = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return isoValido(+iso[1], +iso[2], +iso[3]);
  const br = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?\b/);
  if (br) return isoValido(br[3] ? (+br[3] < 100 ? 2000 + +br[3] : +br[3]) : base.getUTCFullYear(), +br[2], +br[1]);
  const dia = t.match(/\bdia\s+(\d{1,2})\b/) || t.match(/^(\d{1,2})$/);
  if (dia) { const d = +dia[1]; const proximo = d < base.getUTCDate() ? 1 : 0; const mes = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + proximo, 1)); return isoValido(mes.getUTCFullYear(), mes.getUTCMonth() + 1, d); }
  if (/depois de amanha/.test(t)) return soma(2);
  if (/\bamanha\b/.test(t)) return soma(1);
  const dias = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
  const semana = dias.findIndex(d => new RegExp(`\\b${d}\\b`).test(t));
  if (semana >= 0) { let offset = (semana - base.getUTCDay() + 7) % 7; if (/proxim|semana que vem/.test(t) && offset === 0) offset = 7; return soma(offset); }
  if (/\bhoje\b/.test(t) && !/nao/.test(t)) return hoje;
  return null;
}
export type DecisaoPix = { acao: 'perguntar'; etapa: Exclude<EtapaPix, null>; mensagem: string } | { acao: 'emitir'; data: string };
export function decidirPixData(texto: string, etapa: EtapaPix, hoje: string): DecisaoPix {
  // An explicit payment date in free text already answers the question; the button alone does not.
  const dataConfirmada = dataPix(texto, hoje);
  if (pedidoPixData(texto) && dataConfirmada && dataConfirmada >= hoje && !/\bnao\b/.test(norm(texto))) return { acao: 'emitir', data: dataConfirmada };
  if (!etapa || pedidoPixData(texto)) return { acao: 'perguntar', etapa: 'hoje', mensagem: 'Você consegue realizar o pagamento hoje?' };
  const t = norm(texto), data = dataPix(texto, hoje);
  if (data && data >= hoje) return { acao: 'emitir', data };
  if (etapa === 'hoje' && /^(sim|s|consigo|posso|pode|ok|claro)(\b|[!.])/.test(t) && !/\bnao\b/.test(t)) return { acao: 'emitir', data: hoje };
  return { acao: 'perguntar', etapa: 'data', mensagem: data && data < hoje
    ? 'Essa data já passou. Em qual dia, a partir de hoje, você consegue fazer o pagamento?'
    : 'Em qual dia você consegue fazer o pagamento? Pode informar a data ou dizer, por exemplo, amanhã ou sexta-feira.' };
}

// Keep emission and sends ordered; the caller owns its existing message claim.
export async function executarPixData(decisao: DecisaoPix, deps: {
  salvar: (etapa: EtapaPix) => Promise<void>;
  enviar: (texto: string) => Promise<void>;
  emitir: (data: string) => Promise<string>;
}): Promise<void> {
  if (decisao.acao === 'perguntar') {
    await deps.salvar(decisao.etapa);
    await deps.enviar(decisao.mensagem);
  } else {
    const mensagem = await deps.emitir(decisao.data);
    await deps.enviar(mensagem);
    await deps.salvar(null);
  }
}
