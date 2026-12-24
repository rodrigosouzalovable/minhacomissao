type Credor = 'ume' | 'odres_cred';
type Limites = Record<Credor, number>;
// Pausa pontual autorizada pelo proprietário; não muda os horários dos dias seguintes.
export const carteiraSuspensaNoDia = (diaBrt: string): boolean => diaBrt === '2026-12-24';
export function aguardarHorario(brt: Date, complemento: boolean, terceiro = false): boolean {
  const minutos = brt.getUTCHours() * 60 + brt.getUTCMinutes();
  return minutos < (terceiro ? 17 * 60 + 30 : complemento ? 12 * 60 : 8 * 60);
}
// umeAcumulado: teto acumulado da UME em cada um dos três lotes (padrão 500/1.000/1.500).
export function limitesCarteira(complemento: boolean, reservados: Limites, terceiro = false, umeAcumulado: readonly number[] = [500, 1000, 1500]): Limites {
  const etapa = terceiro ? 3 : complemento ? 2 : 1;
  return {
    ume: Math.max(0, Math.min(1500, umeAcumulado[etapa - 1]) - reservados.ume),
    odres_cred: Math.max(0, 2000 * etapa - reservados.odres_cred),
  };
}
export function selecionarPorLimite<T extends { credor: Credor }>(lista: T[], limites: Limites): T[] {
  const n: Limites = { ume: 0, odres_cred: 0 };
  return lista.filter(c => n[c.credor]++ < limites[c.credor]);
}
// Lote de quitação da UME: dias em que a UME usa só saldos até o teto, com 1.000 contatos já às 08h (teto diário mantido).
export const QUITACAO_UME = { dias: ['2026-12-18'], teto: 600, acumulado: [1000, 1000, 1500] } as const;
export const quitacaoUmeNoDia = (diaBrt: string): boolean => (QUITACAO_UME.dias as readonly string[]).includes(diaBrt);
