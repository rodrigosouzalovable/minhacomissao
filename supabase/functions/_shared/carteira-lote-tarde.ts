// Lote extra das 15h (reta final de dezembro/2026): janela, volume e origem dos contatos.
// Puro (sem Deno/npm) para ser testado pelo vitest do projeto.
export const LOTE_TARDE = { inicio: '2026-12-16', fim: '2026-12-31', natal: '2026-12-25', maximo: 2000 } as const;

export type PlanoLoteTarde =
  | { ativo: false; motivo: string }
  | { ativo: true; limite: number; carteira: { ume: number; odres_cred: number } };

/** `hoje` em AAAA-MM-DD (BRT). O limite pedido nunca passa do volume aprovado pelo dono. */
export function planoLoteTarde(hoje: string, limitePedido: number): PlanoLoteTarde {
  if (hoje < LOTE_TARDE.inicio || hoje > LOTE_TARDE.fim) return { ativo: false, motivo: 'fora do período do lote das 15h' };
  if (hoje === LOTE_TARDE.natal) return { ativo: false, motivo: 'Natal' };
  if (new Date(`${hoje}T12:00:00Z`).getUTCDay() === 0) return { ativo: false, motivo: 'domingo' };
  const limite = Math.min(LOTE_TARDE.maximo, Math.max(1, Math.floor(Number(limitePedido) || LOTE_TARDE.maximo)));
  // Sem base enriquecida, o lote vem da carteira na mesma proporção dos lotes diários (UME 40%, Odres 60%).
  const ume = Math.round(limite * 0.4);
  return { ativo: true, limite, carteira: { ume, odres_cred: limite - ume } };
}

/** Count all reserved recipients, including errors, so a complement never expands the daily cap. */
export function saldoLoteTarde(limite: number, reservados: number, enriquecidos: number) {
  const restante = Math.max(0, limite - reservados);
  const carteira = Math.max(0, restante - enriquecidos);
  const ume = Math.round(carteira * 0.4);
  return { restante, carteira: { ume, odres_cred: carteira - ume } };
}

/** Preserve enrichment priority and never put a CPF or phone suffix in both sources. */
export function combinarLoteTarde<T extends { cpf: string; telefone: string }>(enriquecidos: T[], carteira: T[], limite: number): T[] {
  const cpfs = new Set<string>();
  const sufixos = new Set<string>();
  const saida: T[] = [];
  for (const c of [...enriquecidos, ...carteira]) {
    const cpf = String(c.cpf || '').replace(/\D/g, '');
    const sufixo = String(c.telefone || '').replace(/\D/g, '').slice(-8);
    if (!cpf || sufixo.length !== 8 || cpfs.has(cpf) || sufixos.has(sufixo)) continue;
    if (saida.length >= limite) break;
    cpfs.add(cpf); sufixos.add(sufixo); saida.push(c);
  }
  return saida;
}
