import { dataPix, type MensagemTurnoPix } from './pix-data.ts';
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const limiteEntrada = (hoje: string) => new Date(Date.parse(`${hoje}T12:00:00Z`) + 10 * 86400000).toISOString().slice(0, 10);
const br = (d: string) => d.split('-').reverse().join('/');
export type DecisaoNegociacao = { acao: 'confirmar' | 'perguntar' | 'limite' | 'encerrar' | 'fechar'; data: string | null; mensagem: string };

/** Customer dates survive IAGO's intermediate questions, never a human reply,
 * new campaign, closure or a previous day's negotiation. No outgoing date is evidence. */
export function dataClienteNaNegociacao(mensagens: Array<MensagemTurnoPix & { origem_envio?: string | null; template_nome?: string | null }>, hoje: string): string | null {
  let data: string | null = null;
  for (const m of mensagens.slice(-200)) {
    const dia = new Date(String(m.criado_em || '')).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
    if (dia !== hoje) continue;
    const texto = String(m.transcricao || m.conteudo || '');
    const t = norm(texto);
    if (m.direcao === 'saida') {
      if (m.origem_envio !== 'iago' || m.template_nome || /foi formalizado|acordo.*formalizado|quando puder negociar|encerrar o atendimento/.test(t)) data = null;
      continue;
    }
    if (m.direcao !== 'entrada') continue;
    if (/mes que vem|proximo mes|dia util|dias uteis|\bnao\b|ja paguei|paguei|sair|nova negociacao|outro acordo/.test(t)) { data = null; continue; }
    const escolhida = dataPix(texto, hoje, false);
    if (escolhida) data = escolhida;
  }
  return data;
}

/** A blocked identity never invokes finance; doubts hand off silently. */
export async function fecharNegociacaoAutorizada<T extends { ok: boolean; motivo?: string }>(identidadeOk: boolean, fechar: () => Promise<T>): Promise<{ resultado: T | null; mensagem: string }> {
  if (!identidadeOk) return { resultado: null, mensagem: '' };
  try {
    const resultado = await fechar();
    return { resultado, mensagem: '' };
  } catch {
    return { resultado: null, mensagem: '' };
  }
}
const CONDICIONAL = /\b(nao|mas|porem|so se|depende|talvez|ainda nao|antes)\b/;
/** Plain-language acceptance, also beside a question; a negation or condition never closes. */
export function aceiteNegociacao(texto: string): boolean {
  const t = norm(texto);
  if (!t || CONDICIONAL.test(t)) return false;
  return /\b(?:manda|mande|envia|envie|enviar) (?:o |meu )?(?:pix|boleto)\b/.test(t)
    || /\b(sim|confirmo|confirmado|confirmada|confirmadas|pode fechar|pode fazer|pode formalizar|pode enviar|pode mandar|fechado|de acordo|isso mesmo|combinado)\b/.test(t)
    || /^(ok|okay|isso|certo|pode|pode sim|beleza|blz|consigo|perfeito|quero|aceito)[.!\s]*$/.test(t);
}
/** An explicit refusal; "não" inside a question about conditions is not one. */
export function recusaNegociacao(texto: string): boolean {
  const t = norm(texto);
  return /^(nao|nao confirmo|nao quero|nao da|nao posso)[.!\s]*$/.test(t)
    || /\b(nao consigo|nao tenho como|nao tenho condic|nao vou conseguir|nao posso pagar|so mes que vem|so no mes que vem)\b/.test(t);
}
const falaDeData = (texto: string, hoje: string) => /mes que vem|proximo mes|mes seguinte|dia util|dias uteis/.test(norm(texto)) || !!dataPix(texto, hoje, false);
/** What the customer's turn is about: fixed date/confirmation wording is used only for the first three. */
export function assuntoNegociacao(textos: string[], hoje: string): 'data' | 'aceite' | 'recusa' | 'outro' {
  const ultimo = textos.at(-1) || '';
  if (textos.some(t => falaDeData(t, hoje))) return 'data';
  if (recusaNegociacao(ultimo)) return 'recusa';
  if (textos.some(aceiteNegociacao) && !recusaNegociacao(ultimo)) return 'aceite';
  return 'outro';
}
/** A choice inferred by the model counts only with the customer's own words behind it. */
export function escolhaComEvidencia(escolhaIA: string, textos: string[]): boolean {
  const e = norm(escolhaIA), ts = textos.map(norm);
  const n = e.match(/(\d{1,2})\s*x/);
  if (n) return ts.some(t => new RegExp(`\\b${Number(n[1])}\\b`).test(t));
  if (/vista/.test(e)) return ts.some(t => /vista|de uma vez|pagar tudo/.test(t));
  return false;
}
/** Asking to see the options is a request for the proposal, never a choice. */
export function pedidoOpcoes(texto: unknown): boolean {
  const t = norm(String(texto || ''));
  return /\b(opcoes|formas?|condicoes) de (pagamento|parcelamento|negociacao)\b|\bmaximo de parcelas\b|\bmenor (parcela|valor)\b|\bquais (sao )?(as )?(opcoes|condicoes|parcelas|propostas)\b|\bver as (opcoes|condicoes|propostas?)\b/.test(t);
}
/** One reworded reminder of what is still pending after answering a question; the send guard keeps it single. */
export function lembretePendencia(etapa: string, escolha: string, pendente: string | null, hoje: string): string {
  const limite = limiteEntrada(hoje);
  if (etapa === 'confirmar_entrada' && pendente && pendente >= hoje && pendente <= limite) {
    return `Se estiver de acordo com ${escolha} e a primeira parcela em ${br(pendente)}, é só me confirmar que eu formalizo e envio o PIX.`;
  }
  if (etapa === 'aguardando_data' || etapa === 'entrada_fora_prazo') {
    return `Quando souber o dia da primeira parcela (até ${br(limite)}), me avise que seguimos com ${escolha}.`;
  }
  return '';
}
/** Only customer text can select a date; AI fields never authorize a financial POST. */
export function decidirNegociacaoData(textos: string[], hoje: string, escolha: string, etapa: string, pendente: string | null, credor: string, anterior: string | null = null): DecisaoNegociacao {
  const limite = limiteEntrada(hoje), ultimo = norm(textos.at(-1) || '');
  const recusa = recusaNegociacao(ultimo);
  const aceite = !recusa && textos.some(aceiteNegociacao);
  const portal = /odres/i.test(credor) ? 'https://meusacordos.com.br/odrescred' : 'https://meusacordos.com.br';
  const encerramento = { acao: 'encerrar' as const, data: null, mensagem: `Entendo. Não vou formalizar o acordo nem emitir o PIX sem uma data que você consiga cumprir. Quando puder negociar, fale conosco pelo portal ${portal} ou pelo WhatsApp (62) 98181-0202. As condições serão consultadas novamente nessa ocasião.` };
  let data: string | null = null, indefinida = false;
  for (const texto of textos) {
    const t = norm(texto);
    if (/mes que vem|proximo mes|mes seguinte/.test(t)) {
      const d = new Date(`${hoje}T12:00:00Z`);
      d.setUTCMonth(d.getUTCMonth() + 1, 1);
      // A business-day expression needs an exact date; never reinterpret "quinto" as Thursday.
      data = d.toISOString().slice(0, 10) > limite ? d.toISOString().slice(0, 10) : null;
      indefinida = !data;
      continue;
    }
    if (/dia util|dias uteis/.test(t)) { data = null; indefinida = true; continue; }
    const explicita = dataPix(texto, hoje, false);
    if (explicita && !/\bnao\b/.test(t)) { data = explicita; indefinida = false; }
    else if (/nao.*hoje|hoje.*nao/.test(t)) { data = null; indefinida = true; }
  }
  if (etapa === 'entrada_fora_prazo' && recusa && (!data || data > limite)) return encerramento;
  if (etapa === 'entrada_fora_prazo' && aceite && !data && !indefinida) data = limite;
  if (etapa === 'confirmar_entrada' && aceite && (!data || data === pendente) && !indefinida && pendente && pendente >= hoje && pendente <= limite) {
    return { acao: 'fechar', data: pendente, mensagem: '' };
  }
  if (!data && !indefinida && !recusa) data = anterior;
  if (data && (data > limite || data < hoje)) return { acao: 'limite', data: null, mensagem: `A primeira parcela precisa vencer entre hoje e ${br(limite)} (no máximo dez dias corridos). Você consegue pagar até ${br(limite)}? Só formalizarei depois de confirmar com você a data.` };
  if (data) return { acao: 'confirmar', data, mensagem: `Você escolheu ${escolha}, com parcelas mensais e a primeira parcela em ${br(data)}. Confirma essas condições para eu formalizar o acordo e enviar o PIX?` };
  if (etapa === 'confirmar_entrada' && recusa) return { acao: 'perguntar', data: null, mensagem: `Não vou fechar sem sua confirmação. Em qual data, entre hoje e ${br(limite)}, você consegue pagar a primeira parcela?` };
  return { acao: 'perguntar', data: null, mensagem: `Em qual data você consegue pagar a primeira parcela? O prazo máximo é ${br(limite)}. Informe a data; depois confirmaremos as condições antes de fechar.` };
}