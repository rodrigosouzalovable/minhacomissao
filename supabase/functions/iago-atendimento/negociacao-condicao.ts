import { planoAcordoIago, fmt } from '../_shared/iago-acordo-auto.ts';
import type { PropostaPrevia } from '../_shared/proposta-previa.ts';
import { TETO_IAGO } from '../_shared/limite-negociacao.ts';
import { decidirNegociacaoData, aceiteNegociacao, recusaNegociacao } from './negociacao-data.ts';

/** A campaign's cash price is usable only when its installment totals prove the same rule.
 * Finance rechecks this principal against the creditor before any financial POST. */
export function propostaAtualIago(previa: PropostaPrevia | null, hoje: string): PropostaPrevia | null {
  if (!previa || !Number.isFinite(previa.valorAvistaNumero) || previa.valorAvistaNumero <= 0) return null;
  const principal = previa.valorAvistaNumero;
  const total = Math.round(principal * 110) / 100;
  if (previa.parcelas.some(o => Math.abs(o.totalNumero - total) > o.quantidade * 0.005 + 0.011)) return null;
  const parcelas = previa.parcelas.filter(o => o.quantidade <= TETO_IAGO && o.valorNumero >= 100);
  const plano = planoAcordoIago('10x', principal, hoje, hoje);
  if (plano.ok && !parcelas.some(o => o.quantidade === 10)) {
    const valorNumero = plano.valores[0];
    parcelas.push({ quantidade: 10, valor: valorNumero.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), valorNumero, totalNumero: plano.total });
  }
  const texto = [`À vista R$ ${previa.valorAvista}`, ...parcelas.map(o => `${o.quantidade}x de R$ ${o.valor}`)].join(' ou ');
  return { ...previa, parcelas, texto };
}

export type TermosNegociacao = { escolha: string; data: string; total: number; valores: number[] };
const mesmosTermos = (a: TermosNegociacao | null, b: TermosNegociacao) => !!a && a.escolha === b.escolha && a.data === b.data && a.total === b.total && JSON.stringify(a.valores) === JSON.stringify(b.valores);
export const aceiteHojeNegociacao = (texto: string) => {
  const t = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  return !recusaNegociacao(texto) && !/\b(nao|mas|porem|so se|talvez|depende)\b/.test(t)
    && (/^hoje\s+para\s+liberar[.!\s]*$/.test(t) || /\b(?:pode|vou|quero|consigo) pagar hoje\b/.test(t));
};

/** Only a delivered full summary of these exact terms authorizes closing. */
export function conduzirNegociacao(args: {
  textos: string[]; hoje: string; escolha: string; etapa: string; pendente: string | null;
  credor: string; anterior: string | null; principal: number; termosEnviados: TermosNegociacao | null;
}) {
  const { textos, hoje, escolha, etapa, pendente, credor, anterior, principal, termosEnviados } = args;
  const decisao = decidirNegociacaoData(textos, hoje, escolha, etapa, pendente, credor, anterior || (etapa === 'confirmar_entrada' ? pendente : null));
  if (!decisao.data) return { decisao, termos: null };
  const plano = planoAcordoIago(escolha, principal, decisao.data, hoje);
  if (!plano.ok) return { decisao: { acao: 'conferir' as const, data: null, mensagem: '' }, termos: null };
  const termos: TermosNegociacao = { escolha, data: decisao.data, total: plano.total, valores: plano.valores };
  const ultimo = textos.at(-1) || '';
  const aceite = !textos.some(recusaNegociacao) && (aceiteNegociacao(ultimo) || aceiteHojeNegociacao(ultimo));
  if (mesmosTermos(termosEnviados, termos) && aceite) {
    return { decisao: { acao: 'fechar' as const, data: termos.data, mensagem: '' }, termos };
  }
  const parcelas = plano.parcelas === 1 ? `à vista por ${fmt(plano.total)}`
    : `${plano.parcelas} parcelas mensais de ${fmt(plano.valores[0])}${plano.valores.at(-1) !== plano.valores[0] ? `, com a última de ${fmt(plano.valores.at(-1)!)}` : ''}, total de ${fmt(plano.total)}`;
  return { decisao: { acao: 'confirmar' as const, data: termos.data,
    mensagem: `Sua negociação fica em ${parcelas}, com o primeiro pagamento em ${termos.data.split('-').reverse().join('/')}. Confirma essas condições para eu formalizar o acordo e enviar o boleto/PIX?` }, termos };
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
