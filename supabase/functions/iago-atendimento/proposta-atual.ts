/** Recheck after typing delay; a newer message owns the next turn. Fail closed on read errors. */
export async function propostaAindaAtual(db: any, contato: { instancia_id: string; telefone: string }, entradaId: string): Promise<boolean> {
  const { data, error } = await db.from('meta_whatsapp_mensagens')
    .select('id, wa_message_id').eq('instancia_id', contato.instancia_id).eq('telefone', contato.telefone)
    .eq('direcao', 'entrada').order('criado_em', { ascending: false }).order('id', { ascending: false }).limit(1);
  if (error) throw error;
  return !!data?.length && String(data[0].wa_message_id || data[0].id) === entradaId;
}