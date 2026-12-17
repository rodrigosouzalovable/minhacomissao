type Credor = 'ume' | 'odres_cred';
type Limites = Record<Credor, number>;
export function aguardarHorario(brt: Date, complemento: boolean): boolean {
  const minutos = brt.getUTCHours() * 60 + brt.getUTCMinutes();
  return minutos < (complemento ? 14 * 60 : 9 * 60 + 30);
}
export function limitesCarteira(complemento: boolean, reservados: Limites): Limites {
  return {
    ume: Math.max(0, (complemento ? 1500 : 750) - reservados.ume),
    odres_cred: Math.max(0, (complemento ? 6000 : 3000) - reservados.odres_cred),
  };
}
export function selecionarPorLimite<T extends { credor: Credor }>(lista: T[], limites: Limites): T[] {
  const n: Limites = { ume: 0, odres_cred: 0 };
  return lista.filter(c => n[c.credor]++ < limites[c.credor]);
}