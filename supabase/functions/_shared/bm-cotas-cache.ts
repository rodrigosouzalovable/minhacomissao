// Read-only selection cache. Never use this to authorize an external send.
export function criarCacheCotas<T>(ttlMs = 15_000, agora = () => Date.now()) {
  const valores = new Map<string, { ate: number; valor: T }>();
  const pendentes = new Map<string, Promise<T>>();
  return async (chave: string, carregar: () => Promise<T>): Promise<T> => {
    const atual = valores.get(chave);
    if (atual && atual.ate > agora()) return atual.valor;
    const pendente = pendentes.get(chave);
    if (pendente) return pendente;
    const tarefa = carregar().then(valor => {
      if (valores.size >= 32) valores.clear();
      valores.set(chave, { valor, ate: agora() + ttlMs });
      return valor;
    }).finally(() => pendentes.delete(chave));
    pendentes.set(chave, tarefa);
    return tarefa;
  };
}