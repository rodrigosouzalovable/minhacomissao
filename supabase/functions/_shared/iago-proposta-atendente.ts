import { fmtBRL, primeiroNome, nomeClienteConfiavel } from './iago.ts';
import type { PropostaPrevia } from './proposta-previa.ts';
import { TETO_IAGO } from './limite-negociacao.ts';

export interface DadosPropostaAtendente {
  nomeCliente?: string | null;
  total?: number | null;
  valorAvista: number;
  opcoes?: Array<{ parcelas: number; valorParcela: number; valorUltima?: number }>;
}

/** O botão exato do template não deve ser confundido com um pedido digitado de humano. */
export function ehBotaoFalarAtendente(texto: unknown): boolean {
  return /^\s*falar\s+com\s+(o\s+)?atendente\s*[.!]?\s*$/i.test(String(texto || ''));
}

/** Intenção curta e inequívoca de negociar; recusas e perguntas não entram. */
export function ehIntencaoRenegociacao(texto: unknown): boolean {
  const t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ').trim();
  return /^(?:gostaria|quero|preciso)(?:\s+de)?\s+(?:renegociar|negociar)(?:\s+(?:meu|minha)\s+(?:debito|divida))?\s*[.!]?$/.test(t);
}

/** Seleciona a oferta autorizada para o botão, sem recalcular uma proposta anterior válida. */
export function dadosPropostaNegociacaoAtendente(args: {
  texto: unknown;
  /** The customer asked to see the options (no choice made yet). */
  pedidoOpcoes?: boolean;
  modoCaixaPadrao: boolean;
  temAcordo: boolean;
  multiplosCandidatos: boolean;
  propostaPrevia: PropostaPrevia | null;
  proposta: DadosPropostaAtendente | null;
  nomeCliente: string;
}): DadosPropostaAtendente | null {
  if (!(ehBotaoFalarAtendente(args.texto) || ehIntencaoRenegociacao(args.texto) || args.pedidoOpcoes) || !args.modoCaixaPadrao || args.temAcordo || args.multiplosCandidatos) return null;

  const previa = args.propostaPrevia && args.propostaPrevia.valorAvistaNumero > 0
    ? args.propostaPrevia
    : null;
  if (previa) {
    return {
      nomeCliente: args.nomeCliente,
      total: previa.totalNumero ?? args.proposta?.total ?? null,
      valorAvista: previa.valorAvistaNumero,
      opcoes: previa.parcelas.filter((opcao) => opcao.quantidade <= TETO_IAGO && opcao.quantidade % 2 === 0).map((opcao) => ({
        parcelas: opcao.quantidade,
        valorParcela: opcao.valorNumero,
        ...(opcao.valorUltima !== undefined ? { valorUltima: opcao.valorUltima } : {}),
      })),
    };
  }
  return args.proposta ? { ...args.proposta, opcoes: args.proposta.opcoes?.filter((o) => o.parcelas <= TETO_IAGO && o.parcelas % 2 === 0) } : null;
}

/** Mesma apresentação da calculadora do Inbox, assinada pelo atendente automático. */
export function textoPropostaAtendente(
  dados: DadosPropostaAtendente,
  nomeAtendente = 'Iago',
): string {
  const nome = primeiroNome(nomeClienteConfiavel(dados.nomeCliente));
  const total = Number(dados.total);
  const avista = Number(dados.valorAvista);
  const opcoes = (dados.opcoes || []).filter(
    (opcao) => opcao.parcelas >= 2 && opcao.parcelas <= TETO_IAGO && opcao.parcelas % 2 === 0 && Number(opcao.valorParcela) >= 100,
  );

  return [
    `*Atendente ${nomeAtendente}:*`,
    '',
    `Olá${nome ? `, ${nome}` : ''}! Localizei seu débito${total > 0 ? ` no valor total de ${fmtBRL(total)}` : ''}.`,
    '',
    `💵 *À vista:* ${fmtBRL(avista)}`,
    opcoes.length ? '' : null,
    opcoes.length ? '📄 *Parcelado:*' : null,
    ...opcoes.map((opcao) => `• ${opcao.parcelas}x de ${fmtBRL(opcao.valorParcela)}`),
    opcoes.length ? '' : null,
    opcoes.length ? '✅ São parcelas MENSAIS, não quinzenais.' : null,
    '',
    '*Qual opção fica melhor para você?*',
  ].filter((linha) => linha !== null).join('\n');
}

/** Mesmo sem oferta validada, um clique não significa exigir uma pessoa humana. Não divulga dívida. */
export function acolhimentoBotaoAtendente(texto: unknown, modoCaixaPadrao: boolean): string | null {
  return modoCaixaPadrao && ehBotaoFalarAtendente(texto)
    ? 'Olá, como posso ajudar?'
    : null;
}
