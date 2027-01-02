/** SFTP carries cents; the creditor's report rounds principal to whole reais.
 * Only matching rounded values corroborate the exact principal. Never trust
 * the customer's text, an old campaign or a tolerance on the negotiated total. */
export function principalExatoIago(relatorio: number | null, parcelas: Array<{ valor: unknown }>): number | null {
  if (!Number.isFinite(relatorio) || Number(relatorio) <= 0) return null;
  if (!parcelas.length || parcelas.length > 500) return relatorio;
  const valores = parcelas.map(p => Number(p.valor));
  if (valores.some(v => !Number.isFinite(v) || v <= 0)) return relatorio;
  const exato = Math.round(valores.reduce((s, v) => s + Math.round(v * 100), 0)) / 100;
  return Math.round(exato) === Math.round(Number(relatorio)) ? exato : relatorio;
}