// IAGO só fala com o cliente quando a conversa tem a etiqueta dele ou do Rodrigo e nenhum operador escreveu nos últimos 10 min.
export const IAGO_JANELA_HUMANO_MS = 10 * 60_000;

/** A origem explícita prevalece sobre o usuário gravado: envios internos do IAGO usam o admin. */
export function ehSaidaHumana(
  mensagem: { user_id?: string | null; origem_envio?: string | null },
  iagoUserId: string,
): boolean {
  if (mensagem.origem_envio === 'iago') return false;
  return !!mensagem.user_id && mensagem.user_id !== iagoUserId;
}

export function iagoPodeResponder(args: { tags: string[]; nomeIago: string; ultimaHumanaEm?: string | null; agora?: number; permitirRodrigoPix?: boolean; plantaoPadrao?: boolean }): boolean {
  const nome = String(args.nomeIago || '').trim().toLowerCase();
  const ehDoIago = !!nome && args.tags.some((t) => t.replace(/^atendente:\s*/i, '').trim().toLowerCase() === nome);
  if (!args.plantaoPadrao && !ehDoIago && !(args.tags.some(t => t.replace(/^atendente:\s*/i, '').trim().toLowerCase() === 'rodrigo ribeiro de souza'))) return false;
  if (!args.ultimaHumanaEm) return true;
  return (args.agora ?? Date.now()) - new Date(args.ultimaHumanaEm).getTime() >= IAGO_JANELA_HUMANO_MS;
}

/** Uma entrada já atendida manualmente nunca é retomada, mesmo após a pausa de dez minutos. */
export function entradaAtendidaPorHumano(mensagens: Array<{id?: string; wa_message_id?: string; direcao?: string; criado_em: string; template_nome?: string | null; user_id?: string | null; origem_envio?: string | null}>, entradaId: string, iagoUserId: string): boolean {
  const entrada = mensagens.find(m => m.direcao === 'entrada' && (m.id === entradaId || m.wa_message_id === entradaId));
  return !!entrada && mensagens.some(m => m.direcao === 'saida' && !m.template_nome && ehSaidaHumana(m, iagoUserId) && Date.parse(m.criado_em) >= Date.parse(entrada.criado_em));
}
