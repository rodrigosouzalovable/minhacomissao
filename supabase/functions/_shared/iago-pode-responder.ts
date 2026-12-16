// IAGO só fala com o cliente quando a conversa tem a etiqueta dele e nenhum operador escreveu nos últimos 10 min.
export const IAGO_JANELA_HUMANO_MS = 10 * 60_000;

/** A origem explícita prevalece sobre o usuário gravado: envios internos do IAGO usam o admin. */
export function ehSaidaHumana(
  mensagem: { user_id?: string | null; origem_envio?: string | null },
  iagoUserId: string,
): boolean {
  if (mensagem.origem_envio === 'iago') return false;
  return !!mensagem.user_id && mensagem.user_id !== iagoUserId;
}

export function iagoPodeResponder(args: { tags: string[]; nomeIago: string; ultimaHumanaEm?: string | null; agora?: number; permitirRodrigoPix?: boolean }): boolean {
  const nome = String(args.nomeIago || '').trim().toLowerCase();
  const ehDoIago = !!nome && args.tags.some((t) => t.replace(/^atendente:\s*/i, '').trim().toLowerCase() === nome);
  if (!ehDoIago && !(args.permitirRodrigoPix && args.tags.some(t => t.replace(/^atendente:\s*/i, '').trim().toLowerCase() === 'rodrigo ribeiro de souza'))) return false;
  if (!args.ultimaHumanaEm) return true;
  return (args.agora ?? Date.now()) - new Date(args.ultimaHumanaEm).getTime() >= IAGO_JANELA_HUMANO_MS;
}
