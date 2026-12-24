import { aceiteNegociacao, aceiteFormaPagamento, recusaNegociacao } from './negociacao-data.ts';
import { dataPix, pedidoPixNoTurno } from './pix-data.ts';

type Mensagem = { direcao?: string; conteudo?: string; transcricao?: string; criado_em?: string; origem_envio?: string; template_nome?: string };
/** Routing evidence only: the financial path must still confirm the complete terms. */
export function contextoNegociacaoPix(historico: Mensagem[], turno: string[], estado: any, hoje: string): { escolha: string; data: string | null } | null {
  if (turno.some(recusaNegociacao)) return null;
  const ctx = estado?.contexto || {};
  if (ctx.negociacao_fechada_iago || estado?.etapa === 'acordo_fechado_iago') return null;
  let recentes: Mensagem[] = [];
  for (const m of historico) {
    if (new Date(String(m.criado_em)).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) !== hoje) continue;
    if (m.direcao === 'saida' && (m.origem_envio !== 'iago' || m.template_nome)) recentes = [];
    else recentes.push(m);
  }
  const saida = [...recentes].reverse().find(m => m.direcao === 'saida');
  if (!saida) return null;
  let escolha = String(ctx.opcao_escolhida || '');
  if (!escolha) {
    // The client chose parceling and the assistant then explicitly restated ONE plan.
    const selecao = recentes.findIndex(m => m.direcao === 'entrada' && /^parcelar[.!\s]*$/i.test(String(m.conteudo || '')));
    if (selecao < 0) return null;
    const resumo = recentes.slice(selecao + 1).find(m => m.direcao === 'saida' && /fica em\s+\d{1,2}x/i.test(String(m.conteudo)));
    escolha = String(resumo?.conteudo || '').match(/fica em\s+(\d{1,2}x)/i)?.[1] || '';
  }
  if (!/^(?:[1-9]|1[0-8])x$|vista/i.test(escolha)) return null;
  const texto = String(saida.conteudo || '');
  const perguntaHoje = /(?:consegue|pode).*pagamento.*hoje\?/i.test(texto);
  const confirmaResumo = estado?.etapa === 'confirmar_entrada' && !!ctx.entrada_pendente && /confirma.*condicoes/i.test(texto.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
  if (!turno.some(aceiteNegociacao) && !pedidoPixNoTurno(turno)
    && !aceiteFormaPagamento(turno.at(-1) || '', confirmaResumo)) return null;
  if (!perguntaHoje && !confirmaResumo) return null;
  const explicita = turno.map(t => dataPix(t, hoje, false)).filter(Boolean).at(-1);
  return { escolha, data: explicita || (perguntaHoje ? hoje : ctx.entrada_pendente) };
}