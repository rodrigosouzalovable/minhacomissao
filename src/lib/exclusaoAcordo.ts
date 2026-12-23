export function motivoBloqueioExclusaoAcordo({
  pagamentosConferidos, temParcelaPaga, excluindo,
}: { pagamentosConferidos: boolean; temParcelaPaga: boolean; excluindo: boolean }): string | null {
  if (excluindo) return 'Exclusão em andamento';
  if (temParcelaPaga) return 'Este acordo possui parcelas pagas e não pode ser apagado';
  if (!pagamentosConferidos) return 'Aguarde a conferência dos pagamentos para apagar';
  return null;
}