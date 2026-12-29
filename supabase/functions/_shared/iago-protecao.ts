// Safety decisions precede payment-date questions and are shared with follow-ups.
const norm = (s: unknown) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export function identidadeErradaExplicita(texto: string): boolean {
  return /\b(nao sou (?:o |a |essa |esta )?(cliente|pessoa|titular)|nao (?:e|eh) (?:o |a )?(cliente|titular)|nao conheco (?:essa |esta |esse |este )?(pessoa|cliente|senhor|senhora)|numero errado|telefone errado|pessoa errada)\b/.test(norm(texto));
}
export function contestacaoSemIdentidade(texto: string): boolean {
  const t = norm(texto);
  return !identidadeErradaExplicita(texto) && /\bnao conheco\b/.test(t)
    && /\b(divida|acordo|empresa|ume|odres|boleto)\b/.test(t);
}
export function alegaPagamentoRealizado(texto: string): boolean {
  const t = norm(texto);
  if (/\b(nao|nunca|ainda nao)\s+(?:\w+\s+){0,2}(paguei|pago|efetuei|realizei|fiz|quitei)\b/.test(t)) return false;
  return /\b(ja\s+(?:foi|esta|ta)\s+pag[oa]|(?:esta|foi)\s+pag[oa]|paguei|quitei|(?:fiz|efetuei|realizei|conclui)\s+(?:o\s+)?pagamento|pagamento\s+(?:ja\s+)?(?:foi\s+)?(?:feito|realizado|efetuado|concluido))\b/.test(t);
}
export const reabrePagamento = (texto: string) => {
  const t = norm(texto);
  return /\bnao\s+(paguei|fiz o pagamento|efetuei o pagamento)\b/.test(t)
    || (/\b(outra|proxima|segunda|terceira|2a|3a)\s+parcela\b/.test(t) && /\b(pix|boleto|pagar|manda|envia|quero)\b/.test(t));
};
export function pagamentoInformado(textos: string[], persistido = false): boolean {
  let informado = persistido;
  for (const texto of textos) {
    if (reabrePagamento(texto)) informado = false;
    else if (alegaPagamentoRealizado(texto)) informado = true;
  }
  return informado;
}
export function tipoQualificacaoProtegida(nomes: string[]): 'numero_errado' | 'pagamento_informado' | null {
  if (nomes.some(n => /^(nao e o cliente|nao e cliente)$/.test(norm(n)))) return 'numero_errado';
  if (nomes.some(n => /^(alega pagamento|ja pagou)$/.test(norm(n)))) return 'pagamento_informado';
  return null;
}
export function decidirProtecao(input: { numeroErrado: boolean; qualificacoes: string[]; textos: string[]; pagamentoPersistido?: boolean }): 'numero_errado' | 'pagamento_informado' | null {
  const qual = tipoQualificacaoProtegida(input.qualificacoes);
  if (input.numeroErrado || qual === 'numero_errado') return 'numero_errado';
  return pagamentoInformado(input.textos, input.pagamentoPersistido || qual === 'pagamento_informado') ? 'pagamento_informado' : null;
}
export async function executarProtecao(tipo: 'numero_errado' | 'pagamento_informado', deps: {
  suprimir: () => Promise<void>; qualificar: (nome: string) => Promise<void>; encerrar: () => Promise<void>;
}): Promise<void> {
  // Never claim a blocked phone if suppression failed. No send/emission callback exists here.
  if (tipo === 'numero_errado') await deps.suprimir();
  await deps.qualificar(tipo === 'numero_errado' ? 'Não é o Cliente' : 'Alega Pagamento');
  await deps.encerrar();
}
export async function qualificacoesProtecao(db: any, contatoId: string, telefone?: string): Promise<string[]> {
  const { data, error } = await db.from('meta_contato_qualificacao')
    .select('meta_qualificacoes(nome)').eq('contato_id', contatoId);
  if (error) throw error;
  const nomes = (data || []).flatMap((r: any) => {
    const q = r.meta_qualificacoes;
    return Array.isArray(q) ? q.map(v => v.nome) : q?.nome ? [q.nome] : [];
  });
  const sufixo = String(telefone || '').replace(/\D/g, '').slice(-8);
  if (sufixo.length === 8) {
    const { data: bloqueio, error: erroBloqueio } = await db.from('meta_destinatario_supressao')
      .select('motivo').eq('telefone_sufixo', sufixo).maybeSingle();
    if (erroBloqueio) throw erroBloqueio;
    if (/^(blacklist: nao e o cliente|pessoa_errada:)/.test(norm(bloqueio?.motivo))) nomes.push('Não é o Cliente');
  }
  return nomes;
}
export async function encerrarProtecao(db: any, contato: any, estado: any, tipo: 'numero_errado' | 'pagamento_informado', iagoId: string, evidencia: string): Promise<void> {
  await executarProtecao(tipo, {
    suprimir: async () => {
      const telefone = String(contato.telefone || '').replace(/\D/g, '');
      if (telefone.length < 8) throw new Error('Telefone insuficiente para confirmar supressão');
      const { error } = await db.from('meta_destinatario_supressao').upsert({
        telefone_sufixo: telefone.slice(-8), telefone, categoria: 'blacklist',
        motivo: 'blacklist: não é o cliente',
        instancia_id: contato.instancia_id, origem_user_id: contato.user_id,
        contato_nome: contato.nome || null, credor: contato.credor || null,
        origem_texto: evidencia.slice(0, 300),
      }, { onConflict: 'telefone_sufixo', ignoreDuplicates: true });
      if (error) throw error;
    },
    qualificar: async (nome) => {
      const { data, error } = await db.from('meta_qualificacoes').select('id').eq('nome', nome).eq('ativo', true).is('parent_id', null).maybeSingle();
      if (error) throw error;
      if (!data) throw new Error(`Qualificação não encontrada: ${nome}`);
      const { error: erroGravacao } = await db.from('meta_contato_qualificacao').upsert({ contato_id: contato.id, qualificacao_id: data.id, user_id: iagoId, origem: 'iago', updated_at: new Date().toISOString() }, { onConflict: 'contato_id,qualificacao_id', ignoreDuplicates: true });
      if (erroGravacao) throw erroGravacao;
      if (tipo === 'numero_errado') {
        const { error: erroRemocao } = await db.from('meta_contato_qualificacao').delete().eq('contato_id', contato.id).neq('qualificacao_id', data.id).neq('origem', 'manual');
        if (erroRemocao) throw erroRemocao;
      }
    },
    encerrar: async () => {
      const contexto = { ...(estado?.contexto || {}), pix_data_etapa: null,
        pagamento_informado: tipo === 'pagamento_informado',
        ...(tipo === 'pagamento_informado' ? { pagamento_informado_em: new Date().toISOString() } : {}),
        ultimo_motivo: tipo === 'numero_errado' ? 'Contato confirmado como não cliente' : 'Cliente informou pagamento; aguarda conferência',
      };
      const { error } = await db.from('iago_conversa_estado').update({
        etapa: tipo, contexto, followup_em: null, followup_feito: true, followup_etapa: 3,
        aguardando_humano: tipo === 'pagamento_informado',
      }).eq('contato_id', contato.id);
      if (error) throw error;
    },
  });
}
