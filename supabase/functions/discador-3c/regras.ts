export const OWNER = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
// Preparation is an explicit boundary, not a browser preference.
export function permiteAcaoPreparacao(acao: string) {
  return ['config', 'salvar', 'carteira'].includes(acao);
}
export function campanhasSeguras(data: unknown) {
  if (!Array.isArray(data)) throw new Error('A 3C Plus não retornou uma lista de campanhas válida.');
  return data.filter(c => Number.isSafeInteger(c.id) && c.id > 0 && typeof c.name === 'string')
    .map(c => ({ id: c.id as number, nome: c.name as string, pausada: c.paused === true }));
}
