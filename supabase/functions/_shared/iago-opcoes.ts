import { planoAcordoIago } from './iago-acordo-auto.ts';
import { TETO_IAGO } from './limite-negociacao.ts';

export type OpcaoIago = { parcelas: number; valorParcela: number; valorUltima: number; total: number };

/** Five evenly spread choices, including the highest affordable count. */
export function opcoesNegociacaoIago(principal: number, hoje: string): OpcaoIago[] {
  const validas: OpcaoIago[] = [];
  for (let n = 2; n <= TETO_IAGO; n++) {
    const plano = planoAcordoIago(`${n}x`, principal, hoje, hoje);
    if (plano.ok) validas.push({ parcelas: n, valorParcela: plano.valores[0], valorUltima: plano.valores.at(-1)!, total: plano.total });
  }
  if (validas.length <= 5) return validas;
  return Array.from({ length: 5 }, (_, i) => validas[Math.round(i * (validas.length - 1) / 4)]);
}