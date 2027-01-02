import { ehDuvidaDesbloqueio, respostaDesbloqueioCredor } from '../_shared/iago-recusa-desbloqueio.ts';
import { planoAcordoIago, fmt } from '../_shared/iago-acordo-auto.ts';
import type { PropostaPrevia } from '../_shared/proposta-previa.ts';
import { TETO_IAGO } from '../_shared/limite-negociacao.ts';
import { opcoesNegociacaoIago } from '../_shared/iago-opcoes.ts';
import { decidirNegociacaoData, aceiteNegociacao, aceiteFormaPagamento, recusaNegociacao, correcaoPagamentoVista } from './negociacao-data.ts';
import { perguntaNeutraSemAlteracao } from '../_shared/iago-confirmacao-atual.ts';

/** A campaign's cash price is usable only when its installment totals prove the same rule.
 * Finance rechecks this principal against the creditor before any financial POST. */
export function propostaAtualIago(previa: PropostaPrevia | null, hoje: string, principalOficial?: number): PropostaPrevia | null {
  if (!previa || !Number.isFinite(previa.valorAvistaNumero) || previa.valorAvistaNumero <= 0) return null;
  const oficial = Number.isFinite(principalOficial) && Number(principalOficial) > 0;
  const principal = oficial ? Number(principalOficial) : previa.valorAvistaNumero;
  const total = Math.round(principal * 110) / 100;
  if (!oficial && previa.parcelas.some(o => Math.abs(o.totalNumero - total) > o.quantidade * 0.01 + 0.011)) return null;
  const moeda = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const parcelas = opcoesNegociacaoIago(principal, hoje).map(o => ({ quantidade: o.parcelas, valor: moeda(o.valorParcela), valorNumero: o.valorParcela, valorUltima: o.valorUltima, totalNumero: o.total }));
  const valorAvista = moeda(principal);
  const texto = [`À vista R$ ${valorAvista}`, ...parcelas.map(o => `${o.quantidade}x de R$ ${o.valor}`)].join(' ou ');
  return { ...previa, valorAvista, valorAvistaNumero: principal, parcelas, texto };
}

export const orientarDesbloqueioNegociacao = (textos: string[], credor = ''): string | null => textos.some(ehDuvidaDesbloqueio)
  ? respostaDesbloqueioCredor(credor) : null;

export type TermosNegociacao = { escolha: string; data: string; total: number; valores: number[] };
const mesmosTermos = (a: TermosNegociacao | null, b: TermosNegociacao) => !!a && a.escolha === b.escolha && a.data === b.data && a.total === b.total && JSON.stringify(a.valores) === JSON.stringify(b.valores);
export const aceiteHojeNegociacao = (texto: string) => {
  const t = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  return !recusaNegociacao(texto) && !/\b(nao|mas|porem|so se|talvez|depende)\b/.test(t)
    && (/^hoje\s+para\s+liberar[.!\s]*$/.test(t) || /\b(?:pode|vou|quero|consigo) pagar (?:(?:todo o valor|o valor total|tudo|a vista) )?hoje\b/.test(t));
};

/** Only a delivered full summary of these exact terms authorizes closing. */
export function conduzirNegociacao(args: {
  textos: string[]; hoje: string; escolha: string; etapa: string; pendente: string | null;
  credor: string; anterior: string | null; principal: number; termosEnviados: TermosNegociacao | null;
}) {
  const { textos, hoje, escolha, etapa, pendente, credor, anterior, principal, termosEnviados } = args;
  const orientacao = orientarDesbloqueioNegociacao(textos, credor);
  const relevantes = textos.filter(t => !perguntaNeutraSemAlteracao(t));
  if (orientacao && textos.some(t => ehDuvidaDesbloqueio(t) && !perguntaNeutraSemAlteracao(t)) && !(termosEnviados && aceiteNegociacao(textos.at(-1) || ''))) return { decisao: { acao: 'responder' as const, data: null, mensagem: orientacao }, termos: null };
  const decisao = decidirNegociacaoData(relevantes, hoje, escolha, etapa, pendente, credor, anterior || (etapa === 'confirmar_entrada' ? pendente : null));
  if (orientacao && !decisao.data) return { decisao: { acao: 'responder' as const, data: null, mensagem: orientacao }, termos: null };
  if (!decisao.data) return { decisao: correcaoPagamentoVista(textos, escolha) ? { ...decisao, mensagem: `É pagamento único, não parcelado. ${decisao.mensagem}` } : decisao, termos: null };
  const plano = planoAcordoIago(escolha, principal, decisao.data, hoje);
  if (!plano.ok) return { decisao: { acao: 'conferir' as const, data: null, mensagem: '' }, termos: null };
  const termos: TermosNegociacao = { escolha, data: decisao.data, total: plano.total, valores: plano.valores };
  // A separate harmless schedule question does not undo the preceding consent.
  // Anything else (including new dates, amounts or refusals) remains decisive.
  const ultimo = relevantes.at(-1) || '';
  const aceite = !textos.some(recusaNegociacao) && (aceiteNegociacao(ultimo) || aceiteHojeNegociacao(ultimo)
    || aceiteFormaPagamento(ultimo, etapa === 'confirmar_entrada' && mesmosTermos(termosEnviados, termos)));
  if (mesmosTermos(termosEnviados, termos) && aceite) {
    return { decisao: { acao: 'fechar' as const, data: termos.data, mensagem: orientacao || '' }, termos };
  }
  const parcelas = plano.parcelas === 1 ? `à vista por ${fmt(plano.total)}`
    : `${plano.parcelas} parcelas mensais de ${fmt(plano.valores[0])}${plano.valores.at(-1) !== plano.valores[0] ? `, com a última de ${fmt(plano.valores.at(-1)!)}` : ''}, total de ${fmt(plano.total)}`;
  return { decisao: { acao: 'confirmar' as const, data: termos.data,
    mensagem: `${orientacao ? orientacao + '\n\n' : ''}${correcaoPagamentoVista(textos, escolha) ? 'É pagamento único, não parcelado. ' : ''}Sua negociação fica em ${parcelas}, com ${plano.parcelas === 1 ? 'pagamento único' : 'o primeiro pagamento'} em ${termos.data.split('-').reverse().join('/')}. Confirma essas condições para eu formalizar o acordo e enviar o boleto/PIX?` }, termos };
}

/** A persisted flag is insufficient: the exact full summary must exist in this negotiation. */
export function termosEntregues(historico: Array<{ direcao?: string; conteudo?: string; origem_envio?: string; template_nome?: string; criado_em?: string }>, resumo: string | null, termos: TermosNegociacao | null, hoje: string): TermosNegociacao | null {
  if (!resumo || !termos) return null;
  let entregue = false;
  for (const m of historico) {
    if (new Date(String(m.criado_em || '')).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) !== hoje) continue;
    if (m.direcao !== 'saida') continue;
    if (m.origem_envio !== 'iago' || m.template_nome) entregue = false;
    else if (m.conteudo === resumo) entregue = true;
  }
  return entregue ? termos : null;
}
