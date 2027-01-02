import { detectarEscolha } from '../_shared/iago.ts';
import { escolhaConfiavel } from '../_shared/escolha-segura.ts';
import { assuntoNegociacao, aceiteNegociacao } from './negociacao-data.ts';

/** Only clear customer choices/dates bypass model escalation; finance still needs full consent. */
export function escolhaDiretaNegociacao(textos: string[], anterior: string, hoje: string, automatica: boolean): boolean {
  const escolha = textos.filter(t => escolhaConfiavel(t, automatica)).map(detectarEscolha).filter(Boolean).at(-1);
  return !!(escolha && escolha !== 'parcelado' || anterior && (assuntoNegociacao(textos, hoje) === 'data' || textos.some(aceiteNegociacao)));
}