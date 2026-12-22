export const PROPRIETARIO_UME = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
export const podeGerirUltimo = (userId: string, isAdmin: boolean) => isAdmin && userId === PROPRIETARIO_UME;

// The provider explicitly does not guarantee list order. Never guess from IDs.
export function ultimoAcordo(oficiais: any[], customerId: string): any | null {
  if (!oficiais.length) return null;
  if (oficiais.some(r => !/^\d{1,19}$/.test(String(r?.renegotiationId ?? ''))
    || (r.customerId != null && String(r.customerId) !== customerId)
    || !['DUE', 'PAID', 'DEFAULTED'].includes(r.status)
    || (oficiais.length > 1 && !Number.isFinite(Date.parse(r.createdAt))))) {
    throw new Error('A UME não permitiu identificar com segurança o último acordo. Confira no Backoffice.');
  }
  const ordenados = [...oficiais].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  if (ordenados.length > 1 && Date.parse(ordenados[0].createdAt) === Date.parse(ordenados[1].createdAt)) {
    throw new Error('Há acordos com a mesma data de criação. Confira no Backoffice antes de quebrar.');
  }
  return ordenados[0];
}

export async function confirmarQuebra(oficial: any, esperado: string, enviar: () => Promise<any>) {
  if (!oficial || String(oficial.renegotiationId) !== esperado) throw new Error('O último acordo mudou. Atualize e confira novamente antes de confirmar.');
  if (!['DUE', 'DEFAULTED'].includes(oficial.status)) throw new Error('Acordos pagos não podem ser quebrados.');
  const r = oficial.status === 'DEFAULTED' ? { ok: true, data: oficial } : await enviar();
  if (!r.ok || r.data?.status !== 'DEFAULTED' || String(r.data?.renegotiationId) !== esperado) {
    throw new Error('A UME não confirmou a quebra. Nenhuma nova tentativa foi enviada. Atualize a consulta para conferir a situação antes de tentar novamente.');
  }
  return r.data;
}