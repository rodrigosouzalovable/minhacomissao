// Faixa lexicográfica de um prefixo numérico sem usar '~', cuja ordenação
// muda com a collation do banco. O limite é o próximo prefixo de mesmo tamanho.
export function faixaPrefixoTelefone(prefixo: string): { inicio: string; fim: string | null } {
  if (!/^\d{8}$/.test(prefixo)) throw new Error('Prefixo telefônico deve ter oito dígitos');
  const digitos = prefixo.split('').map(Number);
  for (let i = digitos.length - 1; i >= 0; i--) {
    if (digitos[i] < 9) {
      digitos[i]++;
      for (let j = i + 1; j < digitos.length; j++) digitos[j] = 0;
      return { inicio: prefixo, fim: digitos.join('') };
    }
  }
  return { inicio: prefixo, fim: null };
}
