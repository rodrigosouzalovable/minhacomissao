import { assumirPlantaoPadrao } from './iago-plantao-noturno.ts';
// Espelhamento das conversas das instâncias NÃO OFICIAIS (UAZAPI / aba Acionamento)
// dentro do Inbox Meta Oficial, na caixa configurada (por padrão AQUECIMENTO).
//
// Motivo: o Inbox Meta e o IAGO operam sobre meta_whatsapp_contatos / meta_whatsapp_mensagens.
// Ao espelhar, os números conectados via UAZAPI passam a aparecer na caixa e o IAGO
// atende essas conversas com exatamente as mesmas regras das instâncias oficiais.

import { FOLDER_AQUECIMENTO_INBOX } from './iago.ts';

/**
 * Padroniza o telefone no formato do lado oficial: 55 + DDD + 9 + 8 dígitos.
 * A UAZAPI às vezes entrega o celular sem o "9" (12 dígitos).
 */
export function normalizarBr13(raw: string): string {
  let d = String(raw || '').replace(/\D/g, '');
  if (!d.startsWith('55')) d = `55${d}`;
  if (d.length === 12) {
    const ddd = d.slice(2, 4);
    const resto = d.slice(4);
    // Celular brasileiro tem 9 dígitos; fixo (8 dígitos começando com 2-5) fica como está
    if (!/^[2-5]/.test(resto)) d = `55${ddd}9${resto}`;
  }
  return d;
}

export interface InstanciaEspelho {
  id: string;
  user_id: string;
  nome: string;
  provider: string;
  folder_padrao_id: string | null;
  uazapi_instance_id: string | null;
}

/** Retorna a instância espelho (provider='uazapi') vinculada a uma instância do Acionamento. */
export async function buscarInstanciaEspelho(
  supabase: any,
  uazapiInstanceId: string,
): Promise<InstanciaEspelho | null> {
  const { data } = await supabase
    .from('meta_whatsapp_instances')
    .select('id, user_id, nome, provider, folder_padrao_id, uazapi_instance_id')
    .eq('uazapi_instance_id', uazapiInstanceId)
    .eq('provider', 'uazapi')
    .eq('ativo', true)
    .maybeSingle();
  return (data as InstanciaEspelho) || null;
}

export interface EspelhoMensagem {
  telefone: string;
  nome?: string | null;
  conteudo: string;
  tipoConteudo?: string;
  mediaUrl?: string | null;
  waMessageId?: string | null;
  direcao: 'entrada' | 'saida';
  timestamp?: string;
  /** JID original do chat entregue pela UAZAPI (ex.: 5562981079590@s.whatsapp.net). */
  waJid?: string | null;
}

/**
 * JID individual utilizável para responder (ignora grupo, status e valores vazios).
 * Retorna null quando o valor não serve como destino direto.
 */
export function jidIndividualValido(raw?: string | null): string | null {
  const v = String(raw || '').trim();
  if (!v) return null;
  const lower = v.toLowerCase();
  if (lower.includes('@g.us') || lower.includes('broadcast') || lower.includes('@newsletter')) return null;
  if (!/^[0-9a-z._:-]+(@[a-z.]+)?$/i.test(lower)) return null;
  if (!/\d{8,}/.test(lower)) return null;
  return v;
}


export interface ResultadoEspelho {
  contatoId: string | null;
  mensagemId: string | null;
  duplicada: boolean;
  instancia: InstanciaEspelho | null;
}

/**
 * Espelha uma mensagem (entrada ou saída) de uma instância UAZAPI no Inbox Meta.
 * Faz casamento de contato pelo sufixo de 8 dígitos e dedupe por wa_message_id.
 */
export async function espelharMensagemInboxMeta(
  supabase: any,
  uazapiInstanceId: string,
  msg: EspelhoMensagem,
): Promise<ResultadoEspelho> {
  const vazio: ResultadoEspelho = { contatoId: null, mensagemId: null, duplicada: false, instancia: null };

  const inst = await buscarInstanciaEspelho(supabase, uazapiInstanceId);
  if (!inst) return vazio;

  const digits = String(msg.telefone || '').replace(/\D/g, '');
  if (!digits || digits.length < 8) return { ...vazio, instancia: inst };
  const sufixo = digits.slice(-8);
  const agora = msg.timestamp || new Date().toISOString();

  // Dedupe por wa_message_id na mesma instância espelho
  if (msg.waMessageId) {
    const { data: dup } = await supabase
      .from('meta_whatsapp_mensagens')
      .select('id')
      .eq('instancia_id', inst.id)
      .eq('wa_message_id', msg.waMessageId)
      .limit(1)
      .maybeSingle();
    if ((dup as any)?.id) {
      return { contatoId: null, mensagemId: (dup as any).id, duplicada: true, instancia: inst };
    }
  }

  // Contato: reaproveita o formato de telefone já existente (sufixo 8 dígitos)
  const { data: achados } = await supabase
    .from('meta_whatsapp_contatos')
    .select('id, telefone, nao_lido, nome, nome_perfil, cpf')
    .eq('instancia_id', inst.id)
    .ilike('telefone', `%${sufixo}`)
    .order('atualizado_em', { ascending: false })
    .limit(1);
  const contato = Array.isArray(achados) && achados.length ? achados[0] : null;
  const telefoneFinal = (contato as any)?.telefone || normalizarBr13(digits);

  let contatoId: string | null = (contato as any)?.id || null;
  const preview = String(msg.conteudo || '').slice(0, 200);
  // JID real entregue pela UAZAPI: é o destino mais confiável para responder depois.
  const waJid = msg.direcao === 'entrada' ? jidIndividualValido(msg.waJid) : null;

  if (contatoId) {
    const upd: Record<string, unknown> = {
      ultima_mensagem: preview,
      ultima_mensagem_em: agora,
      atualizado_em: agora,
      arquivado: false,
    };
    if (waJid) upd.wa_jid = waJid;
    if (msg.direcao === 'entrada') {
      if (msg.nome) upd.nome_perfil = msg.nome;
    }
    await supabase.from('meta_whatsapp_contatos').update(upd).eq('id', contatoId);
    if (msg.direcao === 'entrada') {
      const { error: unreadError } = await supabase.rpc('incrementar_meta_contato_nao_lido', {
        _contato_id: contatoId,
        _entrada_em: agora,
      });
      if (unreadError) console.error('[espelho-inbox-meta] falha ao incrementar não lido', unreadError.message);
    }
  } else {
    const { data: novo } = await supabase
      .from('meta_whatsapp_contatos')
      .insert({
        user_id: inst.user_id,
        instancia_id: inst.id,
        folder_id: inst.folder_padrao_id,
        telefone: telefoneFinal,
        telefone_visivel: true,
        wa_jid: waJid,
        nome: null,
        nome_perfil: msg.nome || null,
        ultima_mensagem: preview,
        ultima_mensagem_em: agora,
        ultima_msg_entrada_em: msg.direcao === 'entrada' ? agora : null,
        ultima_interacao_em: msg.direcao === 'entrada' ? agora : null,
        nao_lido: msg.direcao === 'entrada' ? 1 : 0,
      } as any)
      .select('id')
      .maybeSingle();
    contatoId = (novo as any)?.id || null;
  }


  const { data: msgRow, error: msgErr } = await supabase
    .from('meta_whatsapp_mensagens')
    .insert({
      user_id: inst.user_id,
      instancia_id: inst.id,
      telefone: telefoneFinal,
      direcao: msg.direcao,
      conteudo: msg.conteudo || '',
      tipo_conteudo: msg.tipoConteudo || 'texto',
      media_url: msg.mediaUrl || null,
      timestamp_msg: agora,
      status_envio: msg.direcao === 'saida' ? 'enviada' : 'entregue',
      wa_message_id: msg.waMessageId || null,
    } as any)
    .select('id')
    .maybeSingle();

  if (msgErr) console.error('[espelho-inbox-meta] erro ao gravar mensagem:', msgErr.message);

  return {
    contatoId,
    mensagemId: (msgRow as any)?.id || null,
    duplicada: false,
    instancia: inst,
  };
}

/**
 * Garante que a conversa espelhada esteja atribuída ao IAGO.
 * Só aplica se a conversa ainda não tiver etiqueta de atendente e se o IAGO
 * for responsável pela caixa. Nunca cria etiquetas novas.
 */
export async function garantirEtiquetaIagoInbox(
  supabase: any,
  contatoId: string,
  ownerUserId: string,
): Promise<boolean> {
  try {
    const { data: contato } = await supabase
      .from('meta_whatsapp_contatos')
      .select('folder_id')
      .eq('id', contatoId)
      .maybeSingle();
    const ehAquecimento = (contato as any)?.folder_id === FOLDER_AQUECIMENTO_INBOX;
    if (contato && await assumirPlantaoPadrao(supabase, contatoId, (contato as any).folder_id ?? null)) return true;

    const { data: jaTem } = await supabase
      .from('meta_whatsapp_contato_etiquetas')
      .select('etiqueta_id, meta_whatsapp_etiquetas!inner(nome)')
      .eq('contato_id', contatoId);
    const nomes = (jaTem ?? []).map((r: any) => String(r?.meta_whatsapp_etiquetas?.nome || ''));
    if (!ehAquecimento && nomes.some((n: string) => n.toLowerCase().startsWith('atendente:'))) {
      return nomes.some((n: string) => /^atendente:\s*iago/i.test(n));
    }
    if (nomes.some((n: string) => /^atendente:\s*iago/i.test(n))) return true;

    let { data: etiq } = await supabase
      .from('meta_whatsapp_etiquetas')
      .select('id')
      .eq('user_id', ownerUserId)
      .ilike('nome', 'Atendente: Iago%')
      .limit(1)
      .maybeSingle();
    if (!(etiq as any)?.id) {
      // A etiqueta do IAGO pode pertencer a outro dono de instância — reaproveita a existente.
      const { data: global } = await supabase
        .from('meta_whatsapp_etiquetas')
        .select('id')
        .ilike('nome', 'Atendente: Iago%')
        .limit(1)
        .maybeSingle();
      etiq = global;
    }
    if (!(etiq as any)?.id) {
      console.log('[espelho-inbox-meta] etiqueta do IAGO inexistente');
      return false;
    }

    // Na AQUECIMENTO, o IAGO é o único responsável por todas as entradas UAZAPI.
    // Remove somente etiquetas de atendente; qualificações e demais etiquetas permanecem.
    if (ehAquecimento) {
      const linksAtendente = (jaTem ?? []).filter((r: any) =>
        /^atendente:/i.test(String(r?.meta_whatsapp_etiquetas?.nome || '')),
      );
      const idsOutros = linksAtendente
        .map((r: any) => String(r.etiqueta_id || ''))
        .filter((id: string) => id && id !== String((etiq as any).id));
      if (idsOutros.length) {
        await supabase
          .from('meta_whatsapp_contato_etiquetas')
          .delete()
          .eq('contato_id', contatoId)
          .in('etiqueta_id', idsOutros);
      }
    }

    const { error } = await supabase
      .from('meta_whatsapp_contato_etiquetas')
      .insert({ contato_id: contatoId, etiqueta_id: (etiq as any).id, origem: 'auto_atendente' } as any);
    if (error) {
      const dup = String(error.message || '').toLowerCase().includes('duplicate') || (error as any).code === '23505';
      if (!dup) {
        console.error('[espelho-inbox-meta] falha ao etiquetar IAGO:', error.message);
        return false;
      }
    }
    return true;
  } catch (e: any) {
    console.error('[espelho-inbox-meta] erro etiqueta IAGO:', e?.message || e);
    return false;
  }
}
