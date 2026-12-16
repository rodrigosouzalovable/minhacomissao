// Confirmação ao cliente no WhatsApp após acordo fechado pelo portal.
// Template aprovado `confirmacao_acordo_portal`. Primeira tentativa no 3144; se a Meta
// recusar (na hora ou depois, pelo webhook), tenta outra instância saudável — até 4 tentativas.
import { aplicarEtiquetaRodrigo } from './etiqueta-portal-avista.ts';
import { ordenarCandidatasConfirmacao, MAX_TENTATIVAS_CONFIRMACAO, TEMPLATES_CONFIRMACAO, TEMPLATE_CONFIRMACAO_NOVO, preferirTemplateNovo, credorComArtigo, condicaoAcordo, cpfFormatado } from './portal-confirmacao-rules.ts';
import { notificarAdmin } from './notificar-admin.ts';

export const PORTAL_CONFIRMACAO_INSTANCIA_ID = '8b708203-4d4e-48d1-84fd-62d07946571f';
export const PORTAL_CONFIRMACAO_TEMPLATE = 'confirmacao_acordo_portal';
const ADMIN_USER_ID = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
const ODRES_EXCLUSIVO_SUFIXO = '81810202';

export interface DadosConfirmacao { nome: string; parcelas: number; valorParcela: number; vencimento: string /* YYYY-MM-DD */; credor?: string; cpf?: string }
interface Estado { tentativa: number; excluidas: string[]; dados: DadosConfirmacao; telefone: string }

const primeiroNome = (n: string) => { const p = String(n || '').trim().split(/\s+/)[0].toLowerCase(); return p ? p[0].toUpperCase() + p.slice(1) : 'Cliente'; };
const valorBr = (v: number) => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dataBr = (d: string) => String(d).slice(0, 10).split('-').reverse().join('/');
const normTel = (t: string) => { const d = String(t || '').replace(/\D/g, ''); return d.length <= 11 ? `55${d}` : d; };

async function candidatas(db: any, telefone: string, dados: DadosConfirmacao, excluidas: string[]): Promise<{ instancia: string; template: string; nome: string }[]> {
  const { data: tpls } = await db.from('meta_whatsapp_templates')
    .select('id, nome_template, instancia_id, meta_whatsapp_instances!inner(id, ativo, saude_quality, saude_status, display_phone, waba_id, user_id, quarentena_ate, pausa_automatica_motivo)')
    .in('nome_template', TEMPLATES_CONFIRMACAO).eq('status', 'approved').limit(1000);
  const lista: any[] = preferirTemplateNovo((tpls || []).map((t: any) => ({
    instancia: t.instancia_id, template: t.id, nome: String(t.nome_template),
    ativo: !!t.meta_whatsapp_instances?.ativo,
    quality: String(t.meta_whatsapp_instances?.saude_quality || ''),
    status: String(t.meta_whatsapp_instances?.saude_status || ''),
    sufixo: String(t.meta_whatsapp_instances?.display_phone || '').replace(/\D/g, '').slice(-8),
    waba: String(t.meta_whatsapp_instances?.waba_id || ''),
    _i: t.meta_whatsapp_instances,
  })));
  // Bloqueios: parceiros Meta, quarentena, pausa por pagamento e recusa por pagamento nas últimas 24h (inclui a mesma conta Meta).
  const PAG = /131042|141006|payment|billing|pagamento|faturamento/i;
  const donos = [...new Set(lista.map((l: any) => l._i?.user_id).filter(Boolean))];
  const { data: parc } = donos.length ? await db.from('user_permissions').select('user_id').in('user_id', donos).eq('parceiro_meta', true) : { data: [] };
  const parceiros = new Set((parc || []).map((p: any) => p.user_id));
  const bloqueadas = lista.filter((l: any) => parceiros.has(l._i?.user_id) || (l._i?.quarentena_ate && new Date(l._i.quarentena_ate).getTime() > Date.now()) || PAG.test(String(l._i?.pausa_automatica_motivo || ''))).map((l) => l.instancia);
  const { data: falhas } = await db.from('meta_whatsapp_mensagens').select('instancia_id, erro')
    .eq('status_envio', 'erro').gte('criado_em', new Date(Date.now() - 86400000).toISOString())
    .in('instancia_id', lista.map((l) => l.instancia)).limit(2000);
  const pagFalhas = new Set<string>((falhas || []).filter((f: any) => PAG.test(String(f.erro || ''))).map((f: any) => f.instancia_id));
  const wabasBloqueadas = lista.filter((l: any) => pagFalhas.has(l.instancia) && l.waba).map((l: any) => l.waba);
  bloqueadas.push(...pagFalhas);
  const nomePorTpl = new Map(lista.map((l) => [l.template, l.nome]));
  const { data: ult } = await db.from('meta_whatsapp_mensagens').select('instancia_id')
    .eq('telefone', telefone).eq('direcao', 'saida').eq('status_envio', 'enviada')
    .order('criado_em', { ascending: false }).limit(5);
  return ordenarCandidatasConfirmacao(lista, {
    principal: PORTAL_CONFIRMACAO_INSTANCIA_ID,
    recentes: (ult || []).map((u: any) => u.instancia_id),
    exclusivaSufixo: /odres/i.test(String(dados.credor || '')) ? ODRES_EXCLUSIVO_SUFIXO : null,
    excluidas, bloqueadas, wabasBloqueadas,
  }).map((c) => ({ ...c, nome: nomePorTpl.get(c.template) || PORTAL_CONFIRMACAO_TEMPLATE }));
}

async function enviarUma(db: any, c: { instancia: string; template: string; nome: string }, estado: Estado): Promise<{ ok: boolean; motivo: string }> {
  const url = `${Deno.env.get('SUPABASE_URL')}/functions/v1/send-whatsapp-meta`;
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  const { dados, telefone } = estado;
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        template_id: c.template, instancia_id: c.instancia, user_id: ADMIN_USER_ID, proativo: false,
        cliente: { nome: dados.nome, telefone, vars: c.nome === TEMPLATE_CONFIRMACAO_NOVO
          ? { '1': primeiroNome(dados.nome), '2': credorComArtigo(dados.credor), '3': cpfFormatado(dados.cpf), '4': condicaoAcordo(dados.parcelas, dados.valorParcela, dados.vencimento) }
          : { '1': primeiroNome(dados.nome), '2': String(dados.parcelas), '3': valorBr(dados.valorParcela), '4': dataBr(dados.vencimento) } },
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!(r.ok && j?.success !== false)) return { ok: false, motivo: String(j?.error || `HTTP ${r.status}`).slice(0, 160) };
    // Marca a mensagem criada com o estado para o webhook poder refazer em caso de falha.
    const { data: msg } = await db.from('meta_whatsapp_mensagens').select('id, payload_diagnostico')
      .eq('telefone', telefone).eq('instancia_id', c.instancia).eq('template_nome', c.nome)
      .order('criado_em', { ascending: false }).limit(1).maybeSingle();
    if (msg?.id) {
      await db.from('meta_whatsapp_mensagens').update({ payload_diagnostico: { ...(msg.payload_diagnostico || {}), portal_confirmacao: estado } }).eq('id', msg.id);
    }
    if (Number(dados.parcelas) === 1) {
      try {
        const { data: ct } = await db.from('meta_whatsapp_contatos').select('id')
          .eq('instancia_id', c.instancia).like('telefone', `%${telefone.slice(-8)}`).limit(1).maybeSingle();
        if (ct?.id) await aplicarEtiquetaRodrigo(db, ct.id);
      } catch (e) { console.log('[portal-confirmacao] etiqueta', String(e)); }
    }
    return { ok: true, motivo: 'enviado' };
  } catch (e) { return { ok: false, motivo: String(e).slice(0, 160) }; }
}

/** Tenta enviar a partir do estado; pula instâncias que recusarem na hora. */
async function tentar(db: any, estado: Estado): Promise<{ ok: boolean; motivo: string }> {
  let motivo = 'nenhuma instância disponível com o template aprovado';
  while (estado.tentativa < MAX_TENTATIVAS_CONFIRMACAO) {
    const [c] = await candidatas(db, estado.telefone, estado.dados, estado.excluidas);
    if (!c) break;
    estado = { ...estado, tentativa: estado.tentativa + 1, excluidas: [...estado.excluidas, c.instancia] };
    const r = await enviarUma(db, c, estado);
    if (r.ok) return r;
    motivo = r.motivo;
    console.log('[portal-confirmacao] falhou na instância', c.instancia, r.motivo);
  }
  return { ok: false, motivo };
}

export async function enviarConfirmacaoPortal(db: any, telefone: string, dados: DadosConfirmacao): Promise<{ ok: boolean; motivo: string }> {
  const digits = String(telefone || '').replace(/\D/g, '');
  if (digits.length < 10) return { ok: false, motivo: 'telefone inválido' };
  return tentar(db, { tentativa: 0, excluidas: [], dados, telefone: normTel(digits) });
}

/** Chamado pelo webhook quando a Meta informa falha de entrega de uma confirmação. */
export async function reenviarConfirmacaoAposFalha(db: any, waMessageId: string, erro: string): Promise<void> {
  const { data: msg } = await db.from('meta_whatsapp_mensagens').select('id, payload_diagnostico, template_nome')
    .eq('wa_message_id', waMessageId).maybeSingle();
  const estado: Estado | undefined = msg?.payload_diagnostico?.portal_confirmacao;
  if (!msg || !TEMPLATES_CONFIRMACAO.includes(msg.template_nome) || !estado || (msg.payload_diagnostico as any)?.portal_reenvio_feito) return; // trava por mensagem; cada nova mensagem segue a cadeia
  await db.from('meta_whatsapp_mensagens').update({ payload_diagnostico: { ...msg.payload_diagnostico, portal_reenvio_feito: true } }).eq('id', msg.id);
  const r = await tentar(db, estado);
  console.log('[portal-confirmacao] reenvio após falha', waMessageId, r);
  if (!r.ok) {
    await notificarAdmin(db, {
      tipo: 'portal_confirmacao_falhou',
      chaveIdempotencia: `portal-conf-falha:${estado.telefone}:${estado.dados.vencimento}`,
      umaVezPorChave: true,
      mensagem: `⚠️ *Confirmação NÃO entregue* ao cliente ${estado.dados.nome} (${estado.telefone}).\nMotivo Meta: ${erro}. Tentativas: ${estado.tentativa}. Enviar manualmente.`,
    }).catch((e: unknown) => console.error('[portal-confirmacao] aviso', String(e)));
  }
}
