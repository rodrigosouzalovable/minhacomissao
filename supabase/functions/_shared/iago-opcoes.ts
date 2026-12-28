import { planoAcordoIago } from './iago-acordo-auto.ts';
import { TETO_IAGO } from './limite-negociacao.ts';

export type OpcaoIago = { parcelas: number; valorParcela: number; valorUltima: number; total: number };

/** Every eligible even choice, including the highest affordable count. */
export function opcoesNegociacaoIago(principal: number, hoje: string): OpcaoIago[] {
  const validas: OpcaoIago[] = [];
  for (let n = 2; n <= TETO_IAGO; n += 2) {
    const plano = planoAcordoIago(`${n}x`, principal, hoje, hoje);
    if (plano.ok) validas.push({ parcelas: n, valorParcela: plano.valores[0], valorUltima: plano.valores.at(-1)!, total: plano.total });
  }
  return validas;
}