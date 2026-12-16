// Message claims lock the persistent state row: first requests must create it first.
export async function garantirEstadoPix(db: any, contatoId: string, telefone: string, existente: any): Promise<any> {
  if (existente) return existente;
  const { error } = await db.from('iago_conversa_estado').upsert({ contato_id: contatoId, telefone },
    { onConflict: 'contato_id', ignoreDuplicates: true });
  if (error) throw error;
  const { data, error: erroLeitura } = await db.from('iago_conversa_estado').select('*').eq('contato_id', contatoId).single();
  if (erroLeitura) throw erroLeitura;
  if (!data) throw new Error('Atendimento não iniciado');
  return data;
}
