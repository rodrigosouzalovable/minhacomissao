import { lerPropostaPortalIago, type PropostaPortalIago } from './proposta-portal.ts';
import { aceiteNegociacao } from './negociacao-data.ts';
import { perguntaAgendaSemAlteracao } from '../_shared/iago-confirmacao-atual.ts';
import { finalizaNegociacaoHumana } from '../_shared/negociacao-humana.ts';
import { ehBotaoFalarAtendente } from '../_shared/iago-proposta-atendente.ts';
import { ehPedidoAtendenteHumano } from '../_shared/iago.ts';

export const pedidoHumanoRealRetomada = (texto: string) => !ehBotaoFalarAtendente(texto) && ehPedidoAtendenteHumano(texto);
export function contextoNegociacaoIgual(a: any, b: any): boolean {
  const limpar = (ctx: any) => Object.fromEntries(Object.entries(ctx || {}).filter(([k]) => !['processando_entrada_id', 'processando_em'].includes(k)).sort(([a], [b]) => a.localeCompare(b)));
  return JSON.stringify(limpar(a)) === JSON.stringify(limpar(b));
}

export type EntradaRetomada = { id: string; wa_message_id?: string; direcao: string; conteudo?: string; transcricao?: string; criado_em: string; origem_envio?: string; template_nome?: string; tipo_conteudo?: string };
export function complementoNeutroPortal(texto: string): boolean {
  const t = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  return perguntaAgendaSemAlteracao(texto) || /^(?:ola|oi|bom dia|boa tarde|boa noite|\?+)[!?.\s]*$/.test(t)
    || /^(?:eu pagando|apos pagar|pagando)(?: volta meu credito| meu credito volta| volta o meu credito| meu credito vai voltar)[?!.\s]*$/.test(t);
}
export function portalConfirmadoAtual(msgs: EntradaRetomada[], entradaId: string): boolean {
  const n = msgs.findIndex(m => m.direcao === 'entrada' && (m.id === entradaId || m.wa_message_id === entradaId));
  if (n < 0 || !lerPropostaPortalIago(msgs[n].transcricao || msgs[n].conteudo || '')) return false;
  return msgs.slice(n + 1).every(m => m.direcao === 'entrada'
    ? complementoNeutroPortal(m.transcricao || m.conteudo || '')
    : m.direcao === 'saida' && m.origem_envio === 'iago' && !finalizaNegociacaoHumana(m) && !/seu acordo.*(?:formalizado|registrado)/i.test(m.conteudo || ''));
}
/** Only explicit acceptance following the exact stored, delivered summary. */
export function propostaRetomada(msgs: EntradaRetomada[], cpf: string, credor: string, ctx: any):
  { proposta: PropostaPortalIago; entrada: EntradaRetomada; portal: boolean } | null {
  for (const m of [...msgs].reverse()) {
    const p = m.direcao === 'entrada' ? lerPropostaPortalIago(m.transcricao || m.conteudo || '') : null;
    if (p && portalConfirmadoAtual(msgs, m.id)) return { proposta: p, entrada: m, portal: true };
  }
  let termos = ctx?.termos_negociacao;
  let resumo = ctx?.resumo_negociacao;
  if (!termos || !resumo) {
    const entregue = [...msgs].reverse().find(m => m.direcao === 'saida' && m.origem_envio === 'iago' && !m.template_nome && /^Sua negociação fica em /.test(m.conteudo || '') && /Confirma essas condições para eu formalizar o acordo e enviar o boleto\/PIX\?/.test(m.conteudo || ''));
    const texto = entregue?.conteudo || '';
    const moeda = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'));
    const quantidade = texto.match(/em (\d{1,2}) parcelas mensais de R\$\s*[\d.,]+/)?.[1];
    const total = texto.match(/total de R\$\s*(\d[\d.]*,\d{2})/)?.[1];
    const avista = texto.match(/à vista por R\$\s*(\d[\d.]*,\d{2})/)?.[1];
    const data = texto.match(/(?:primeiro pagamento|pagamento único) em (\d{2})\/(\d{2})\/(\d{4})/);
    if (data && (quantidade && total || avista)) {
      termos = { escolha: avista ? 'à vista' : `${quantidade}x`, total: moeda(avista || total!), data: `${data[3]}-${data[2]}-${data[1]}` };
      resumo = texto;
    }
  }
  if (!termos || !resumo || !['UME', 'Odres Cred'].includes(credor) || !/^\d{11}$/.test(cpf)) return null;
  const n = msgs.findLastIndex(m => m.direcao === 'saida' && m.origem_envio === 'iago' && !m.template_nome && m.conteudo === resumo);
  if (n < 0) return null;
  const posteriores = msgs.slice(n + 1);
  const aceites = posteriores.filter(m => m.direcao === 'entrada' && (aceiteNegociacao(m.conteudo || '') || /^(?:pix|via pix|no pix|boleto)[.!\s]*$/i.test(m.conteudo || '')));
  const entrada = aceites.at(-1);
  if (!entrada || !posteriores.every(m => m.direcao === 'entrada' ? aceites.includes(m) || complementoNeutroPortal(m.conteudo || '') || /^(?:com firmo|comfiimo)[.!\s]*$/i.test(m.conteudo || '') : m.origem_envio === 'iago' && !finalizaNegociacaoHumana(m))) return null;
  const parcelas = termos.escolha === 'à vista' ? 1 : Number(String(termos.escolha).replace('x', ''));
  if (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > 10 || !Number.isFinite(termos.total) || termos.total <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(termos.data)) return null;
  return { entrada, portal: false, proposta: { cpf, credor: credor as 'UME' | 'Odres Cred', parcelas, escolha: termos.escolha, total: termos.total, vencimento: termos.data } };
}