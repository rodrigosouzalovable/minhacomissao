// Conservative evidence selection: conflicting sources never authorize a financial call.
export const normalizarCredorPix = (s: unknown): string => {
  const n = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/_/g, ' ').trim().toLowerCase();
  return n === 'ume' ? 'UME' : /^odres(?: cred)?$/.test(n) ? 'Odres Cred' : /^novo\s*mundo$/.test(n) ? 'Novo Mundo' : '';
};
export function resolverCredorPix(e: { conversa?: string; outras?: string[]; carteira?: string; novoMundo?: boolean; campanha?: string }): { nome: string; ambiguo: boolean } {
  const direto = normalizarCredorPix(e.conversa);
  if (direto) return { nome: direto, ambiguo: false };
  const nomes = [...new Set([...(e.outras || []), e.carteira, e.novoMundo ? 'Novo Mundo' : ''].map(normalizarCredorPix).filter(Boolean))];
  if (nomes.length > 1) return { nome: '', ambiguo: true };
  return { nome: nomes[0] || normalizarCredorPix(e.campanha), ambiguo: false };
}
