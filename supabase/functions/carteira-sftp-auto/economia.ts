type Credor = 'ume' | 'odres_cred';
type Limites = Record<Credor, number>;
export function aguardarHorario(brt: Date, complemento: boolean, terceiro = false): boolean {
  const minutos = brt.getUTCHours() * 60 + brt.getUTCMinutes();
  return minutos < (terceiro ? 17 * 60 + 30 : complemento ? 12 * 60 : 8 * 60);
}
export function limitesCarteira(complemento: boolean, reservados: Limites, terceiro = false): Limites {
  const etapa = terceiro ? 3 : complemento ? 2 : 1;
  return {
    ume: Math.max(0, 500 * etapa - reservados.ume),
    odres_cred: Math.max(0, 2000 * etapa - reservados.odres_cred),
  };
}
export function selecionarPorLimite<T extends { credor: Credor }>(lista: T[], limites: Limites): T[] {
  const n: Limites = { ume: 0, odres_cred: 0 };
  return lista.filter(c => n[c.credor]++ < limites[c.credor]);
}