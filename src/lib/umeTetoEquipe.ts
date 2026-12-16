/** An explicit ceiling keeps simultaneous calculators independent. */
export function filtrarParcelasPorTeto<T extends { parcelas: number }>(parcelas: T[], teto: number): T[] {
  return parcelas.filter((p) => p.parcelas <= teto);
}