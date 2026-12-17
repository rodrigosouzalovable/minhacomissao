// Identidade para cobranças UME/Odres: telefone enriquecido não prova que o CPF
// pertence à pessoa que atende a conversa. Toda fonte inconclusiva bloqueia.
// deno-lint-ignore no-explicit-any
type Db = any;

export const digitar = (v: unknown) => String(v ?? '').replace(/\D/g, '');
export const sufixoTelefone = (v: unknown) => digitar(v).slice(-8);

export function telefonesEquivalentes(a: unknown, b: unknown): boolean {
  const aa = sufixoTelefone(a);
  const bb = sufixoTelefone(b);
  return aa.length === 8 && aa === bb;
}

export function telefoneConstaNaCarteira(telefone: unknown, cliente: { telefone?: unknown; telefones?: unknown } | null | undefined): boolean {
  if (!cliente) return false;
  if (telefonesEquivalentes(telefone, cliente.telefone)) return true;
  const lista = Array.isArray(cliente.telefones) ? cliente.telefones : [];
  return lista.some((t) => telefonesEquivalentes(telefone, t));
}

/** A exigência vale somente para campanhas/envios proativos do proprietário. */
export function exigeIdentidadeCampanha(p: {
  proprietario: boolean;
  credor?: string | null;
  cpf?: string | null;
  manualInbox?: boolean;
  proativo?: boolean;
}): boolean {
  return p.manualInbox !== true && p.proativo !== false && p.proprietario
    && (p.credor === 'ume' || p.credor === 'odres_cred') && digitar(p.cpf).length === 11;
}

export type IdentidadeCobranca =
  | { ok: true; fonte: 'contato_confirmado' | 'carteira_sftp' | 'acordo_ativo' }
  | { ok: false; motivo: 'identidade_nao_confirmada' | 'conflito_com_cpf_confirmado' | 'consulta_inconclusiva' };

/** Confirma CPF + telefone sem usar a base enriquecida como prova de identidade. */
export async function verificarIdentidadeCobranca(db: Db, p: {
  cpf: string;
  telefone: string;
  instanciaId?: string | null;
  contato?: { id?: string; cpf?: string | null; cpf_confirmado_em?: string | null; cpf_confirmado_cpf?: string | null } | null;
}): Promise<IdentidadeCobranca> {
  const cpf = digitar(p.cpf);
  const sufixo = sufixoTelefone(p.telefone);
  if (cpf.length !== 11 || sufixo.length !== 8) return { ok: false, motivo: 'identidade_nao_confirmada' };

  let contatos: Array<{ id?: string; cpf?: string | null; cpf_confirmado_em?: string | null; cpf_confirmado_cpf?: string | null }> = [];
  if (p.contato) contatos = [p.contato];
  else if (p.instanciaId) {
    const { data, error } = await db.from('meta_whatsapp_contatos')
      .select('id, cpf, cpf_confirmado_em, cpf_confirmado_cpf').eq('instancia_id', p.instanciaId)
      .like('telefone', `%${sufixo}`).limit(20);
    if (error) return { ok: false, motivo: 'consulta_inconclusiva' };
    contatos = data || [];
  }
  const confirmados = contatos.filter((c) => c.cpf_confirmado_em && digitar(c.cpf_confirmado_cpf).length === 11);
  if (confirmados.some((c) => digitar(c.cpf_confirmado_cpf) === cpf)) return { ok: true, fonte: 'contato_confirmado' };
  if (confirmados.length) return { ok: false, motivo: 'conflito_com_cpf_confirmado' };

  const { data: cli, error: erroCli } = await db.from('ume_carteira_clientes')
    .select('cpf, telefone, telefones').eq('cpf', cpf).maybeSingle();
  if (erroCli) return { ok: false, motivo: 'consulta_inconclusiva' };
  if (telefoneConstaNaCarteira(sufixo, cli)) return { ok: true, fonte: 'carteira_sftp' };

  const formatado = `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
  const { data: acordos, error: erroAcordos } = await db.from('acordos')
    .select('cliente_telefone').in('cliente_cpf', [cpf, formatado]).eq('status', 'ativo').limit(20);
  if (erroAcordos) return { ok: false, motivo: 'consulta_inconclusiva' };
  if ((acordos || []).some((a: { cliente_telefone?: string | null }) => telefonesEquivalentes(sufixo, a.cliente_telefone))) {
    return { ok: true, fonte: 'acordo_ativo' };
  }
  return { ok: false, motivo: 'identidade_nao_confirmada' };
}

/** Só grava confirmação depois que a UME devolveu o mesmo telefone da conversa. */
export async function confirmarIdentidadeOficial(db: Db, p: {
  contatoId: string;
  cpf: string;
  telefoneConversa: unknown;
  telefoneOficial: unknown;
  origem?: 'ume_oficial' | 'carteira_sftp' | 'acordo_ativo' | 'manual_admin';
}): Promise<boolean> {
  if (!telefonesEquivalentes(p.telefoneConversa, p.telefoneOficial)) return false;
  const { error } = await db.from('meta_whatsapp_contatos').update({
    cpf: digitar(p.cpf),
    cpf_confirmado_cpf: digitar(p.cpf),
    cpf_confirmado_em: new Date().toISOString(),
    cpf_confirmado_origem: p.origem || 'ume_oficial',
    atualizado_em: new Date().toISOString(),
  }).eq('id', p.contatoId);
  return !error;
}
