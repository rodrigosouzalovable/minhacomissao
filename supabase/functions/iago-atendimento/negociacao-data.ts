import { dataPix } from './pix-data.ts';
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const limiteEntrada = (hoje: string) => new Date(Date.parse(`${hoje}T12:00:00Z`) + 10 * 86400000).toISOString().slice(0, 10);
const br = (d: string) => d.split('-').reverse().join('/');
export type DecisaoNegociacao = { acao: 'confirmar' | 'perguntar' | 'limite' | 'encerrar' | 'fechar'; data: string | null; mensagem: string };
/** Only customer text can select a date; AI fields never authorize a financial POST. */
export function decidirNegociacaoData(textos: string[], hoje: string, escolha: string, etapa: string, pendente: string | null, credor: string): DecisaoNegociacao {
  const limite = limiteEntrada(hoje), ultimo = norm(textos.at(-1) || '');
  const recusa = /\b(nao|so mes que vem|nao consigo|nao tenho como)\b/.test(ultimo);
  const aceite = /^(sim|confirmo|pode fechar|pode fazer|fechado|de acordo|consigo|ok)[.!\s]*$/.test(ultimo);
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
    const explicita = dataPix(texto, hoje);
    if (explicita && !/\bnao\b/.test(t)) { data = explicita; indefinida = false; }
    else if (/nao.*hoje|hoje.*nao/.test(t)) { data = null; indefinida = true; }
  }
  if (etapa === 'entrada_fora_prazo' && recusa && (!data || data > limite)) return encerramento;
  if (etapa === 'entrada_fora_prazo' && aceite && !data && !indefinida) data = limite;
  if (etapa === 'confirmar_entrada' && aceite && !data && !indefinida && pendente && pendente >= hoje && pendente <= limite) {
    return { acao: 'fechar', data: pendente, mensagem: '' };
  }
  if (data && (data > limite || data < hoje)) return { acao: 'limite', data: null, mensagem: `A primeira parcela precisa vencer entre hoje e ${br(limite)} (no máximo dez dias corridos). Você consegue pagar até ${br(limite)}? Só formalizarei depois de confirmar com você a data.` };
  if (data) return { acao: 'confirmar', data, mensagem: `Você escolheu ${escolha}, com parcelas mensais e a primeira parcela em ${br(data)}. Confirma essas condições para eu formalizar o acordo e enviar o PIX?` };
  if (etapa === 'confirmar_entrada' && recusa) return { acao: 'perguntar', data: null, mensagem: `Não vou fechar sem sua confirmação. Em qual data, entre hoje e ${br(limite)}, você consegue pagar a primeira parcela?` };
  return { acao: 'perguntar', data: null, mensagem: `Em qual data você consegue pagar a primeira parcela? O prazo máximo é ${br(limite)}. Informe a data; depois confirmaremos as condições antes de fechar.` };
}