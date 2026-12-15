export const CPF_BLOQUEADO = '01694121720';
export function telefoneBrasil(valor: string): string {
  let d = valor.replace(/\D/g, '');
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) d = d.slice(2);
  if (!/^[1-9]\d{9,10}$/.test(d)) throw new Error('Informe um telefone brasileiro completo com DDD.');
  return d;
}
export function pertenceAosTelefones(telefone: string, lista: string[]): boolean {
  const sufixo = telefoneBrasil(telefone).slice(-8);
  return lista.some(t => String(t).replace(/\D/g, '').slice(-8) === sufixo);
}
export function bloqueiaLigacao(categoria: string | null): boolean {
  return categoria !== null && categoria !== 'sem_whatsapp';
}
export function agentesSeguros(rows: any[]) {
  return rows.filter(r => Number(r.active) === 1 && Number(r.extension?.extension_number) > 0)
    .map(r => ({ id: Number(r.id), nome: String(r.name), ramal: Number(r.extension.extension_number) }));
}
