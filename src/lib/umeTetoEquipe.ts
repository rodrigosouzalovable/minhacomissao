export const UME_PROPRIETARIO_ID = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
export const TETO_MANUAL_ATENDENTE = 10;

/** O proprietário usa o teto da equipe até 18x; demais atendentes ficam em até 10x. */
export function tetoManualUme(usuarioId: string | null | undefined, tetoEquipe: number): number {
  if (!Number.isInteger(tetoEquipe) || tetoEquipe < 1) return 0;
  const teto = Math.min(tetoEquipe, 18);
  return usuarioId === UME_PROPRIETARIO_ID ? teto : Math.min(teto, TETO_MANUAL_ATENDENTE);
}

/** An explicit ceiling keeps simultaneous calculators independent. */
export function filtrarParcelasPorTeto<T extends { parcelas: number }>(parcelas: T[], teto: number): T[] {
  return parcelas.filter((p) => p.parcelas <= teto);
}