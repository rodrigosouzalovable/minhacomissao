import { dispensarRespostaReaquecimento } from '../_shared/reaquecimento-dispensa.ts';
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.88.0';
import { rotuloInstancia } from '../_shared/rotulo-instancia.ts';
import { deveIagoAssumirForaHorario, deveIagoAssumirComVinculo, ETIQUETA_IAGO_ID } from '../_shared/iago-plantao-noturno.ts';
import { etiquetarAguardandoHumano, ehPedidoBloqueioContato, suprimirDestinatario } from '../_shared/iago.ts';
import { resolverAtendenteChamada } from '../_shared/meta-call-atendente.ts';
import { classificarRespostaAquecimento } from '../_shared/resposta-automatica.ts';
import { registrarAutoRespostaSeConfirmada } from '../_shared/registrar-auto-resposta.ts';
import { atenderRespostaCadastral } from '../_shared/recuperacao-cadastral-resposta.ts';
import { ORIGEM_CADASTRAL } from '../_shared/recuperacao-cadastral-rules.ts';
import { NOVO_MUNDO_ORIGEM } from '../_shared/novo-mundo-contatos-rules.ts';
import { etiquetarSeAcordoPortalAVista } from '../_shared/etiqueta-portal-avista.ts';
import { ehTemplateLembrete, ETIQUETA_RODRIGO_ID } from '../_shared/lembrete-etiqueta.ts';
import { reenviarConfirmacaoAposFalha } from '../_shared/portal-confirmacao-cliente.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const FOLDER_CERTIFICADO = '9267b296-24e6-425d-9f0e-0e4114c782d9';
const FOLDER_AQUECIMENTO = '4f7a52c0-9c86-4b80-8867-4ade7a6df441';

// Mapeia status da Meta -> status interno do app
function mapStatusMeta(s: string): string {
  switch (s) {
    case 'sent': return 'enviada';
    case 'delivered': return 'entregue';
    case 'read': return 'lida';
    case 'failed': return 'erro';
    default: return 'enviada';
  }
}

function isMetaInstanceRestrictedError(errCode: number, errTextRaw: string): boolean {
  const restrictedCodes = new Set([
    131031, 131049, 368, 130429,
    131042, 131050, 131056,
    133000, 133004, 133005, 133006, 133008, 133009, 133010, 133016,
    190, 10, 200, 803,
  ]);
  const errText = String(errTextRaw || '').toLowerCase();
  const restrictedKeywords = [
    'locked', 'restrict', 'banned', 'disabled', 'bloquead', 'bloqueio',
    'eligibility', 'payment', 'billing', 'not verified',
    'permission', 'does not exist', 'cannot be loaded',
    'two-step', 'pin locked', 'access token',
  ];
  return restrictedCodes.has(Number(errCode || 0)) || restrictedKeywords.some((k) => errText.includes(k));
}

function formatBrPhone(raw: any): string {
  const d = String(raw || '').replace(/\D/g, '');
  const local = d.startsWith('55') ? d.slice(2) : d;
  if (local.length === 11) return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  if (local.length === 10) return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  return String(raw || '').trim();
}

function extractContatosCompartilhados(m: any): { nome: string; telefones: { numero: string; formatado: string; wa_id: string | null }[] }[] {
  const arr = Array.isArray(m?.contacts) ? m.contacts : [];
  return arr.map((c: any) => {
    const nome = c?.name?.formatted_name
      || [c?.name?.first_name, c?.name?.middle_name, c?.name?.last_name].filter(Boolean).join(' ').trim()
      || 'Contato';
    const telefones = (Array.isArray(c?.phones) ? c.phones : []).map((p: any) => {
      const numero = String(p?.phone || p?.wa_id || '').trim();
      return { numero, formatado: formatBrPhone(numero), wa_id: p?.wa_id ? String(p.wa_id) : null };
    }).filter((p: any) => !!p.numero);
    return { nome, telefones };
  });
}

const META_UNAVAILABLE_MESSAGE = 'Conteúdo não enviado pela Meta (ex.: enquete, visualização única ou mensagem editada). Veja no celular do número.';

function safeMessageDiagnostic(m: any): Record<string, unknown> | null {
  if (!m || typeof m !== 'object') return null;
  const diagnostic: Record<string, unknown> = {
    type: String(m.type || 'unknown'),
    received_keys: Object.keys(m).filter((key) => !['from', 'to', 'id', 'timestamp'].includes(key)).slice(0, 30),
  };
  for (const key of ['errors', 'unsupported', 'system', 'referral', 'location', 'order', 'interactive', 'button']) {
    if (m[key] !== undefined) diagnostic[key] = m[key];
  }
  return diagnostic;
}

function extractTextoFromMessage(m: any): { texto: string; tipo: string; media_url: string | null; contatos?: any[]; diagnostico?: Record<string, unknown> | null } {
  const tipo = String(m.type || 'texto').toLowerCase();
  if (m.text?.body) return { texto: m.text.body, tipo: 'texto', media_url: null };
  if (m.button?.text || m.button?.payload) return { texto: m.button.text || m.button.payload, tipo: 'texto', media_url: null };
  if (m.interactive?.button_reply?.title) return { texto: m.interactive.button_reply.title, tipo: 'texto', media_url: null };
  if (m.interactive?.list_reply?.title) return { texto: m.interactive.list_reply.title, tipo: 'texto', media_url: null };
  if (m.interactive?.call_permission_reply) {
    const r = m.interactive.call_permission_reply;
    const aceitou = String(r.response || '').toLowerCase() === 'accept';
    return { texto: aceitou ? `📞 Cliente permitiu ligações${r.is_permanent ? ' (permanente)' : ''}` : '📞 Cliente recusou ligações', tipo: 'texto', media_url: null };
  }
  if (tipo === 'revoke') return { texto: '🚫 O cliente apagou esta mensagem', tipo: 'texto', media_url: null };
  if (m.interactive?.nfm_reply?.response_json) {
    const resposta = m.interactive.nfm_reply.body || m.interactive.nfm_reply.name || 'Resposta de formulário recebida';
    return { texto: resposta, tipo: 'texto', media_url: null };
  }
  if (tipo === 'image') return { texto: m.image?.caption || '[Imagem]', tipo: 'imagem', media_url: null };
  if (tipo === 'audio') return { texto: '[Áudio]', tipo: 'audio', media_url: null };
  if (tipo === 'document') return { texto: m.document?.filename || '[Documento]', tipo: 'documento', media_url: null };
  if (tipo === 'video') return { texto: m.video?.caption || '[Vídeo]', tipo: 'video', media_url: null };
  if (tipo === 'sticker') return { texto: '', tipo: 'sticker', media_url: null };
  if (tipo === 'reaction') return { texto: m.reaction?.emoji ? `Reação: ${m.reaction.emoji}` : 'Reação removida', tipo: 'texto', media_url: null };
  if (tipo === 'location') {
    const latitude = Number(m.location?.latitude);
    const longitude = Number(m.location?.longitude);
    const nome = String(m.location?.name || m.location?.address || 'Localização compartilhada').trim();
    const mapa = Number.isFinite(latitude) && Number.isFinite(longitude)
      ? `https://www.google.com/maps?q=${latitude},${longitude}`
      : '';
    return { texto: `📍 ${nome}${mapa ? `\n${mapa}` : ''}`, tipo: 'texto', media_url: null };
  }
  if (tipo === 'order') {
    const itens = Array.isArray(m.order?.product_items) ? m.order.product_items : [];
    const totalItens = itens.reduce((acc: number, item: any) => acc + Number(item?.quantity || 0), 0);
    return { texto: `🛒 Pedido recebido${totalItens ? ` — ${totalItens} item(ns)` : ''}`, tipo: 'texto', media_url: null };
  }
  if (tipo === 'system') {
    const corpo = String(m.system?.body || m.system?.type || '').trim();
    return { texto: corpo || 'Aviso do WhatsApp', tipo: 'texto', media_url: null };
  }
  if (tipo === 'referral') {
    const titulo = String(m.referral?.headline || m.referral?.body || 'Resposta a anúncio').trim();
    const link = String(m.referral?.source_url || '').trim();
    return { texto: `Anúncio: ${titulo}${link ? `\n${link}` : ''}`, tipo: 'texto', media_url: null };
  }
  if (tipo === 'contacts') {
    const contatos = extractContatosCompartilhados(m);
    if (contatos.length) {
      const primeiro = contatos[0];
      const tel = primeiro.telefones[0]?.formatado || '';
      const extra = contatos.length > 1 ? ` e mais ${contatos.length - 1} contato(s)` : '';
      return {
        texto: `👤 ${primeiro.nome}${tel ? ` — ${tel}` : ''}${extra}`,
        tipo: 'contato',
        media_url: null,
        contatos,
      };
    }
    return { texto: '👤 Contato compartilhado', tipo: 'contato', media_url: null, contatos: [] };
  }
  const erro131060 = Array.isArray(m?.errors) && m.errors.some((e: any) => Number(e?.code) === 131060);
  return {
    texto: erro131060
      ? 'A Meta reteve o texto desta mensagem (erro 131060: enviada por WhatsApp Windows/relógio ou primeiro contato). Leia no celular do número ou peça ao cliente para reenviar.'
      : META_UNAVAILABLE_MESSAGE,
    tipo: 'texto',
    media_url: null,
    diagnostico: safeMessageDiagnostic(m),
  };
}


function normalizePhone(tel: any): string {
  return String(tel || '').replace(/\D/g, '');
}

function phoneSuffix(tel: any): string {
  const d = normalizePhone(tel);
  return d.length >= 8 ? d.slice(-8) : '';
}

function samePhoneBySuffix(a: any, b: any): boolean {
  const sa = phoneSuffix(a);
  const sb = phoneSuffix(b);
  return !!sa && !!sb && sa === sb;
}

function isOfficialInstancePhoneSuffix(sufixo: string, currentInstanceId: string, instances: any[]): boolean {
  if (!sufixo) return false;
  return instances.some((i) => i?.id !== currentInstanceId && phoneSuffix(i?.display_phone) === sufixo);
}

function variantesTelefone(tel: string): string[] {
  const d = String(tel || '').replace(/\D/g, '');
  const b = d.startsWith('55') ? d : `55${d}`;
  const out = new Set<string>([d, b]);
  if (b.length === 13 && b[4] === '9') out.add(b.slice(0, 4) + b.slice(5));
  if (b.length === 12) out.add(b.slice(0, 4) + '9' + b.slice(4));
  return [...out].filter(Boolean);
}

async function hasOutboundTemplateContext(supabase: any, instanciaId: string, sufixo: string): Promise<boolean> {
  if (!sufixo) return false;
  const { data } = await supabase
    .from('meta_whatsapp_envios_log')
    .select('id')
    .eq('instancia_id', instanciaId)
    .in('telefone', variantesTelefone(sufixo))
    .neq('status', 'failed')
    .order('enviado_em', { ascending: false })
    .limit(1)
    .maybeSingle();
  return !!data?.id;
}

const MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/wav': 'wav', 'audio/webm': 'webm', 'audio/amr': 'amr',
  'video/mp4': 'mp4', 'video/3gpp': '3gp', 'video/webm': 'webm',
  'application/pdf': 'pdf',
};

function extractMediaId(m: any): { mediaId: string | null; mime: string | null } {
  const t = m.type;
  if (t === 'image' && m.image?.id) return { mediaId: m.image.id, mime: m.image.mime_type || 'image/jpeg' };
  if (t === 'audio' && m.audio?.id) return { mediaId: m.audio.id, mime: m.audio.mime_type || 'audio/ogg' };
  if (t === 'video' && m.video?.id) return { mediaId: m.video.id, mime: m.video.mime_type || 'video/mp4' };
  if (t === 'document' && m.document?.id) return { mediaId: m.document.id, mime: m.document.mime_type || 'application/pdf' };
  if (t === 'sticker' && m.sticker?.id) return { mediaId: m.sticker.id, mime: m.sticker.mime_type || 'image/webp' };
  return { mediaId: null, mime: null };
}

async function baixarMidiaMeta(
  supabase: any, accessToken: string, mediaId: string, mime: string, instanciaId: string, waMessageId: string
): Promise<string | null> {
  try {
    const metaRes = await fetch(`https://graph.facebook.com/v21.0/${mediaId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!metaRes.ok) {
      console.error('[MetaWebhook] falha metadata mídia', mediaId, metaRes.status);
      return null;
    }
    const meta = await metaRes.json();
    const url = meta?.url;
    if (!url) return null;

    const binRes = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!binRes.ok) {
      console.error('[MetaWebhook] falha download mídia', mediaId, binRes.status);
      return null;
    }
    const buf = new Uint8Array(await binRes.arrayBuffer());
    const ext = MIME_EXT[mime.toLowerCase()] || (mime.split('/')[1] || 'bin');
    const safeMsgId = String(waMessageId || crypto.randomUUID()).replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `meta/${instanciaId}/${safeMsgId}.${ext}`;

    const { error: upErr } = await supabase.storage
      .from('inbox-media')
      .upload(path, buf, { contentType: mime, upsert: true });
    if (upErr) {
      console.error('[MetaWebhook] falha upload mídia', upErr.message);
      return null;
    }
    // Bucket privado: link curto (mídia é limpa em 3 dias; a tela reemite o link para quem tem acesso)
    const { data: signed } = await supabase.storage
      .from('inbox-media')
      .createSignedUrl(path, 60 * 60 * 24 * 7);
    return signed?.signedUrl || null;
  } catch (e) {
    console.error('[MetaWebhook] erro baixarMidiaMeta', e instanceof Error ? e.message : e);
    return null;
  }
}

// Meta signs every webhook POST with HMAC-SHA256 of the raw body using the app secret.
// Extra app secrets (partner apps) can be listed comma-separated in META_APP_SECRETS_EXTRA.
const META_WEBHOOK_EXIGIR_ASSINATURA = false;
async function verificarAssinaturaMeta(header: string | null, raw: string): Promise<{ ok: boolean; motivo?: string }> {
  const recebida = String(header || '').replace(/^sha256=/i, '').trim().toLowerCase();
  if (!recebida) return { ok: false, motivo: 'sem_assinatura' };
  const segredos = [Deno.env.get('META_APP_SECRET') || '', ...(Deno.env.get('META_APP_SECRETS_EXTRA') || '').split(',')]
    .map((x) => x.trim()).filter(Boolean);
  if (!segredos.length) return { ok: false, motivo: 'sem_segredo' };
  const enc = new TextEncoder();
  for (const segredo of segredos) {
    const key = await crypto.subtle.importKey('raw', enc.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(raw)));
    const hex = Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join('');
    if (hex.length === recebida.length) {
      let diff = 0;
      for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ recebida.charCodeAt(i);
      if (diff === 0) return { ok: true };
    }
  }
  return { ok: false, motivo: 'divergente' };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // GET → Meta verify challenge
  if (req.method === 'GET') {
    const url = new URL(req.url);
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');

    const { data: config } = await supabase
      .from('meta_whatsapp_config')
      .select('valor')
      .eq('chave', 'webhook_verify_token')
      .maybeSingle();

    const expected = config?.valor;

    let ok = mode === 'subscribe' && !!challenge && !!token && token === expected;

    // Tokens próprios de parceiros (cada parceiro tem o seu)
    if (!ok && mode === 'subscribe' && challenge && token) {
      const { data: parceiro } = await supabase
        .from('meta_webhook_tokens')
        .select('user_id')
        .eq('token', token)
        .maybeSingle();
      ok = !!parceiro;
    }

    if (ok) {
      return new Response(challenge, { status: 200, headers: { ...corsHeaders, 'Content-Type': 'text/plain' } });
    }
    return new Response('forbidden', { status: 403, headers: corsHeaders });

  }

  try {
    const rawBody = await req.text();
    const assinatura = await verificarAssinaturaMeta(req.headers.get('x-hub-signature-256'), rawBody);
    if (!assinatura.ok) {
      console.warn('[MetaWebhook] assinatura inválida', { motivo: assinatura.motivo, waba: rawBody.match(/"entry":\[\{"id":"(\d+)"/)?.[1] || null });
      if (META_WEBHOOK_EXIGIR_ASSINATURA) return new Response('invalid signature', { status: 401, headers: corsHeaders });
    }
    const payload = JSON.parse(rawBody || '{}');
    const firstEntry = payload?.entry?.[0]?.changes?.[0];
    console.log('[MetaWebhook] POST recebido', {
      object: payload?.object,
      field: firstEntry?.field,
      phone_number_id: firstEntry?.value?.metadata?.phone_number_id,
      messages: firstEntry?.value?.messages?.length || 0,
      message_echoes: firstEntry?.value?.message_echoes?.length || 0,
      statuses: firstEntry?.value?.statuses?.length || 0,
    });

    const { data: officialInstances } = await supabase
      .from('meta_whatsapp_instances')
      .select('id, display_phone')
      .eq('ativo', true);

    const entries = payload.entry || [];
    for (const entry of entries) {
      const changes = entry.changes || [];
      const wabaIdEntry = entry.id || null;
      for (const change of changes) {
        const value = change.value || {};
        const fieldRaw = String(change.field || '').toLowerCase();

        // ===== Atualização de status de template =====
        if (fieldRaw === 'message_template_status_update') {
          try {
            const metaId = value?.message_template_id ? String(value.message_template_id) : null;
            const nome = value?.message_template_name || null;
            const idioma = value?.message_template_language || null;
            const novoStatus = String(value?.event || value?.new_status || 'PENDING').toUpperCase();
            const motivo = value?.reason || value?.rejected_reason || null;

            let query = supabase.from('meta_templates_instancia').update({
              status: novoStatus,
              motivo_rejeicao: motivo,
              ...(metaId ? { meta_template_id: metaId } : {}),
            });
            if (metaId) {
              query = query.eq('meta_template_id', metaId);
            } else if (nome && idioma) {
              const { data: mestre } = await supabase.from('meta_templates_mestre')
                .select('id').eq('nome', nome).eq('idioma', idioma).maybeSingle();
              if (mestre?.id) query = query.eq('template_mestre_id', mestre.id);
              if (wabaIdEntry) query = query.eq('waba_id', wabaIdEntry);
            }
            await query;
          } catch (e) {
            console.error('[MetaWebhook] erro processando message_template_status_update', e);
          }
          continue;
        }

        // ===== Alertas de Billing / Account =====
        if (fieldRaw === 'account_alerts' || fieldRaw === 'account_update' || fieldRaw === 'phone_number_quality_update') {
          try {
            let tipo = 'account_update';
            let valorUsd: number | null = null;
            if (fieldRaw === 'account_alerts') {
              tipo = value?.alert_type || value?.event || 'account_alert';
              valorUsd = Number(value?.amount_spent_since_last_bill || value?.amount || 0) || null;
            } else if (fieldRaw === 'phone_number_quality_update') {
              tipo = 'quality_update';
            } else {
              tipo = value?.event || 'account_update';
            }
            const fxRes = await fetch('https://economia.awesomeapi.com.br/last/USD-BRL').catch(() => null);
            const fxJson = fxRes && fxRes.ok ? await fxRes.json().catch(() => null) : null;
            const fxRate = Number(fxJson?.USDBRL?.bid || 5.5);
            const valorBrl = valorUsd ? Number((valorUsd * fxRate).toFixed(2)) : null;

            const { data: alertRow } = await supabase.from('meta_billing_alerts').insert({
              waba_id: wabaIdEntry,
              tipo,
              valor_usd: valorUsd,
              valor_brl: valorBrl,
              detalhes: value,
            }).select('id').maybeSingle();

            const violacaoConta = String(tipo).toUpperCase() === 'ACCOUNT_VIOLATION';
            const tipoViolacao = String(value?.violation_info?.violation_type || 'NÃO INFORMADA').toUpperCase();
            let bmAfetada = 'BM não identificada';
            let numerosPausados = 0;
            if (violacaoConta && wabaIdEntry) {
              const { data: mesmaWaba } = await supabase
                .from('meta_whatsapp_instances')
                .select('id, meta_bm_id')
                .eq('waba_id', wabaIdEntry)
                .eq('provider', 'meta');
              const bmId = (mesmaWaba || []).find((i: any) => i.meta_bm_id)?.meta_bm_id;
              let irmas = mesmaWaba || [];
              if (bmId) {
                const { data: mesmaBm } = await supabase
                  .from('meta_whatsapp_instances')
                  .select('id, meta_bm_id')
                  .eq('meta_bm_id', bmId)
                  .eq('provider', 'meta');
                irmas = mesmaBm || irmas;
              }
              const ids = irmas.map((i: any) => i.id);
              numerosPausados = ids.length;
              if (bmId) {
                const { data: bm } = await supabase.from('meta_business_managers').select('nome').eq('id', bmId).maybeSingle();
                bmAfetada = String(bm?.nome || bmAfetada);
              }
              if (ids.length > 0) {
                await supabase.from('meta_whatsapp_instances').update({
                  estado_pool: 'restrita',
                  pausa_automatica_ate: null,
                  pausa_automatica_motivo: `ACCOUNT_VIOLATION:${tipoViolacao};WABA=${wabaIdEntry}`,
                  recuperacao_ativa: false,
                  recuperacao_proximo_envio_em: null,
                }).in('id', ids);
                await supabase.from('meta_aquecimento_trilha').update({
                  status: 'pausada',
                  motivo: `ACCOUNT_VIOLATION:${tipoViolacao};WABA=${wabaIdEntry}`,
                  atualizado_em: new Date().toISOString(),
                }).in('instancia_id', ids).eq('dia', new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10));
              }
            }

            // Dispara notificação WhatsApp ao admin
            try {
              const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
              const brl = (v: number | null) => v == null ? '-' : `R$ ${v.toFixed(2).replace('.', ',')}`;
              const usd = valorUsd ? `US$ ${valorUsd.toFixed(2)}` : '';
              const mensagem = violacaoConta
                ? `🛑 *BM pausada por violação da Meta*\n\n*BM:* ${bmAfetada}\n*Classificação:* ${tipoViolacao}\n*Números pausados:* ${numerosPausados}\n*Horário:* ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}\n\nTodos os números desta BM foram retirados dos envios. A classificação não informa quantidade de denúncias e não haverá liberação automática insegura.`
                : `💳 *Alerta Meta WhatsApp*\n\n*Tipo:* ${tipo}\n${usd ? `*Valor:* ${usd} (~${brl(valorBrl)})\n` : ''}*WABA:* ${wabaIdEntry || '-'}\n*Horário:* ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`;
              await notificarAdmin(supabase, {
                tipo: 'meta_billing_alert',
                mensagem,
                chaveIdempotencia: alertRow?.id || `${tipo}-${Date.now()}`,
              });
              if (alertRow?.id) {
                await supabase.from('meta_billing_alerts').update({ notificado_em: new Date().toISOString() }).eq('id', alertRow.id);
              }
            } catch (e) {
              console.error('[MetaWebhook] falha ao notificar admin billing', e);
            }
          } catch (e) {
            console.error('[MetaWebhook] erro processando alerta billing', e);
          }
          continue;
        }

        const phoneNumberId = value.metadata?.phone_number_id;
        if (!phoneNumberId) continue;

        const { data: inst } = await supabase
          .from('meta_whatsapp_instances').select('id, user_id, display_phone, access_token, nome, meta_verified_name, phone_number_id, meta_bm_id, business_id, instancia_teste_aquecimento, folder_padrao_id')
          .eq('phone_number_id', phoneNumberId).maybeSingle();
        if (!inst) continue;

          const businessDigits = normalizePhone(inst.display_phone || value.metadata?.display_phone_number);
        const fieldName = String(change.field || '').toLowerCase();
        const isEchoField = fieldName === 'message_echoes' || fieldName === 'smb_message_echoes';

        // ===== Permissão de chamada de voz (resposta do cliente) =====
        try {
          const respostasPerm: any[] = [];
          for (const m of (value.messages || [])) {
            const r = m?.interactive?.call_permission_reply || m?.call_permission_reply;
            if (r) respostasPerm.push({ from: m.from, ...r });
          }
          for (const u of (value.call_permission_updates || [])) {
            respostasPerm.push({ from: u?.user_wa_id || u?.from, ...(u?.call_permission_response || u) });
          }
          for (const r of respostasPerm) {
            const tel = normalizePhone(r.from);
            if (!tel) continue;
            const aceitou = String(r.response || r.status || '').toLowerCase().includes('accept');
            const expSec = Number(r.expiration_timestamp || r.expires_at || 0);
            const { data: ct } = await supabase.from('meta_whatsapp_contatos')
              .select('id').eq('instancia_id', inst.id).eq('telefone', tel).maybeSingle();
            await supabase.from('meta_call_permissions').upsert({
              contato_id: ct?.id ?? null,
              instancia_id: inst.id,
              telefone: tel,
              status: aceitou ? 'accepted' : 'rejected',
              expira_em: aceitou
                ? new Date(expSec > 0 ? expSec * 1000 : Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
                : null,
              atualizado_em: new Date().toISOString(),
            }, { onConflict: 'instancia_id,telefone' });
            console.log('[MetaWebhook] permissão de chamada', tel, aceitou ? 'aceita' : 'recusada');
          }
        } catch (e) {
          console.error('[MetaWebhook] erro processando permissão de chamada', e);
        }

        // ===== Eventos de chamada de voz (Calling API) =====
        if (fieldName === 'calls' || Array.isArray(value.calls)) {
          try {
            for (const c of (value.calls || [])) {
              const callId = c?.id ? String(c.id) : null;
              if (!callId) continue;
              const evento = String(c.event || c.status || '').toLowerCase();
              const entrada = String(c.direction || '').toUpperCase().includes('USER');
              const tel = normalizePhone(entrada ? (c.from || c.wa_id) : (c.to || c.from));
              const sdp = c?.session?.sdp || null;
              const sdpTipo = String(c?.session?.sdp_type || '').toLowerCase();

              const { data: existente } = await supabase.from('whatsapp_chamadas')
                .select('id, status, data_inicio, tipo_chamada, funcionario_id, contato_id')
                .eq('call_id', callId).maybeSingle();


              const agora = new Date().toISOString();
              const patch: any = { atualizado_em: agora };
              if (sdp && sdpTipo === 'answer') patch.sdp_answer = sdp;
              if (sdp && sdpTipo === 'offer') patch.sdp_offer = sdp;

              if (evento === 'connect') {
                patch.status = entrada && !existente ? 'ringing' : 'em_andamento';
              } else if (evento === 'ringing') {
                patch.status = 'ringing';
              } else if (evento === 'accept' || evento === 'accepted') {
                patch.status = 'em_andamento';
              } else if (evento === 'reject' || evento === 'rejected') {
                patch.status = 'rejeitada';
                patch.data_fim = agora;
              } else if (evento === 'terminate' || evento === 'terminated') {
                const inicioMs = existente?.data_inicio ? new Date(existente.data_inicio).getTime() : Date.now();
                const dur = Number(c.duration ?? 0) > 0
                  ? Number(c.duration)
                  : (existente?.status === 'em_andamento' ? Math.max(0, Math.round((Date.now() - inicioMs) / 1000)) : 0);
                const atendida = existente?.status === 'em_andamento' || dur > 0;
                patch.status = atendida ? 'concluida' : (existente?.status === 'rejeitada' ? 'rejeitada' : 'perdida');
                patch.duracao_segundos = dur;
                patch.data_fim = agora;
                const tipo = existente?.tipo_chamada || (entrada ? 'entrada' : 'saida');
                patch.custo_estimado = tipo === 'saida' ? Number((Math.ceil(dur / 60) * 0.017).toFixed(4)) : 0;
                if (c?.status_reason || c?.error) patch.erro = String(c.status_reason || c?.error?.message || '');
              }

              const sufixo = String(tel || '').replace(/\D/g, '').slice(-8);

              // Cliente com chamadas bloqueadas: recusa na hora, sem tocar para ninguém.
              if (entrada && sufixo && (evento === 'connect' || evento === 'ringing')
                && existente?.status !== 'bloqueada') {
                const { data: bloq } = await supabase.from('meta_chamadas_bloqueadas')
                  .select('id').eq('sufixo', sufixo).maybeSingle();
                if (bloq) {
                  try {
                    const r = await fetch(`https://graph.facebook.com/v23.0/${inst.phone_number_id}/calls`, {
                      method: 'POST',
                      headers: { Authorization: `Bearer ${inst.access_token}`, 'Content-Type': 'application/json' },
                      body: JSON.stringify({ messaging_product: 'whatsapp', call_id: callId, action: 'reject' }),
                    });
                    console.log('[MetaWebhook] chamada bloqueada recusada', callId, r.status);
                  } catch (e) { console.error('[MetaWebhook] falha ao recusar chamada bloqueada', e); }
                  const bloqPatch = { status: 'bloqueada', data_fim: agora, atualizado_em: agora, funcionario_id: null };
                  if (existente?.id) await supabase.from('whatsapp_chamadas').update(bloqPatch).eq('id', existente.id);
                  else await supabase.from('whatsapp_chamadas').insert({
                    call_id: callId, contato_id: (await supabase.from('meta_whatsapp_contatos').select('id').eq('instancia_id', inst.id).like('telefone', `%${sufixo}`).limit(1).maybeSingle()).data?.id ?? null, instancia_id: inst.id, waba_id: wabaIdEntry,
                    phone_number_id: inst.phone_number_id, telefone: tel || '', tipo_chamada: 'entrada', ...bloqPatch,
                  });
                  continue;
                }
              }
              if (existente?.status === 'bloqueada') continue;
              const buscarContato = async () => {
                if (!sufixo) return null;
                const { data } = await supabase.from('meta_whatsapp_contatos')
                  .select('id').eq('instancia_id', inst.id).like('telefone', `%${sufixo}`).limit(1).maybeSingle();
                return data?.id ?? null;
              };

              if (existente?.id) {
                // a chamada pode ter sido criada no evento "connect" sem atendente:
                // ao tocar, garante que a etiqueta do atendente seja resolvida
                if (entrada && patch.status === 'ringing' && !existente.funcionario_id) {
                  const contatoId = existente.contato_id ?? await buscarContato();
                  if (contatoId && !existente.contato_id) patch.contato_id = contatoId;
                  patch.funcionario_id = await resolverAtendenteChamada(supabase, contatoId);
                }
                await supabase.from('whatsapp_chamadas').update(patch).eq('id', existente.id);
              } else {
                const contatoId = await buscarContato();
                // A chamada de entrada só toca para o atendente vinculado à conversa.
                // Se estiver com o IAGO, a etiqueta é transferida para o próximo do rodízio.
                // Sem atendente identificado, o front-end faz a ligação tocar para os admins.
                const funcionarioId = entrada
                  ? await resolverAtendenteChamada(supabase, contatoId)
                  : null;
                await supabase.from('whatsapp_chamadas').insert({
                  call_id: callId,
                  contato_id: contatoId,
                  instancia_id: inst.id,
                  waba_id: wabaIdEntry,
                  phone_number_id: inst.phone_number_id,
                  telefone: tel || '',
                  tipo_chamada: entrada ? 'entrada' : 'saida',
                  funcionario_id: funcionarioId,
                  ...patch,
                  status: patch.status || 'ringing',
                });
              }

              console.log('[MetaWebhook] evento de chamada', callId, evento, patch.status);
            }
          } catch (e) {
            console.error('[MetaWebhook] erro processando evento de chamada', e);
          }
          if (fieldName === 'calls') continue;
        }



        // ===== Mensagens recebidas =====
        const messages = isEchoField ? (value.message_echoes || value.messages || []) : (value.messages || []);
        const contacts = value.contacts || [];
        const nomePorWaId: Record<string, string> = {};
        // Novo: mapa de BSUID (user_id) e username por wa_id / BSUID
        // Meta 2026: contact.user_id = BSUID (ex: BR.1349...) ; contact.username = @handle
        const bsuidPorWaId: Record<string, string> = {};
        const usernamePorWaId: Record<string, string> = {};
        const nomePorBsuid: Record<string, string> = {};
        for (const c of contacts) {
          const waId = c?.wa_id || null;
          const bsuid = c?.user_id || c?.userId || null;
          const uname = c?.username || null;
          const nome = c?.profile?.name || null;
          if (waId && nome) nomePorWaId[waId] = nome;
          if (waId && bsuid) bsuidPorWaId[waId] = bsuid;
          if (waId && uname) usernamePorWaId[waId] = uname;
          if (bsuid && nome) nomePorBsuid[bsuid] = nome;
          if (bsuid && uname) usernamePorWaId[bsuid] = uname;
        }

        for (const m of messages) {
          const from = normalizePhone(m.from);
          // Meta 2026: pode vir só BSUID sem telefone (username-only)
          const msgBsuid: string | null = m.from_user_id || m.from_userId || m.user_id || bsuidPorWaId[m.from] || null;
          if (!from && !msgBsuid) continue;
          const { texto, tipo, contatos, diagnostico } = extractTextoFromMessage(m);
          const tsMsg = m.timestamp ? new Date(Number(m.timestamp) * 1000).toISOString() : new Date().toISOString();
          const nomeContato = nomePorWaId[from] || (msgBsuid ? nomePorBsuid[msgBsuid] : null) || null;
          const usernameContato = usernamePorWaId[from] || (msgBsuid ? usernamePorWaId[msgBsuid] : null) || null;

          // Echo: mensagem enviada pelo próprio número (WhatsApp Web / celular via coexistência)
          const fromDigits = normalizePhone(from);
          const isEcho = isEchoField || (!!businessDigits && !!fromDigits && (fromDigits === businessDigits || samePhoneBySuffix(fromDigits, businessDigits)));

          // Para echoes: destinatário está em m.to; em mensagens recebidas, o outro lado é m.from
          let outroLado = isEcho
            ? normalizePhone(m.to || contacts?.[0]?.wa_id || null)
            : from;
          const soBsuid = !outroLado && !!msgBsuid;
          if (!outroLado && !soBsuid) continue;

          // Casa telefone pelo sufixo (últimos 8 dígitos) para unificar variações
          // com/sem "9" do celular brasileiro entre envio (5562981079590) e resposta (556281079590)
          const sufixo = phoneSuffix(outroLado);
          if (!soBsuid && sufixo.length === 8) {
            // Busca indexada por sufixo (contatos → envios → mensagens) numa única chamada.
            const { data: canonico } = await supabase.rpc('meta_telefone_canonico', {
              p_instancia: inst.id, p_telefone: outroLado, p_incluir_historico: true,
            });
            if (typeof canonico === 'string' && canonico) outroLado = canonico;
          }

          // Se o outro lado também é um número oficial cadastrado no sistema,
          // a Meta pode enviar um webhook espelho pela outra instância (coexistência/WhatsApp Web).
          // Mantemos apenas quando a instância atual iniciou o atendimento via template HSM;
          // caso contrário, não cria conversa duplicada no Inbox Meta.
          if (!soBsuid && isOfficialInstancePhoneSuffix(sufixo, inst.id, officialInstances || [])) {
            const hasTemplateContext = await hasOutboundTemplateContext(supabase, inst.id, outroLado || '');
            if (!hasTemplateContext) {
              console.log('[MetaWebhook] ignorando conversa espelho entre instâncias oficiais', {
                instancia_id: inst.id,
                telefone: outroLado,
                sufixo,
                field: fieldName,
                isEcho,
              });
              continue;
            }
          }

          // Baixar mídia (imagem/áudio/vídeo/documento/sticker) via Graph API e salvar no storage público
          let mediaUrl: string | null = null;
          const { mediaId, mime } = extractMediaId(m);
          if (mediaId && mime && inst.access_token) {
            mediaUrl = await baixarMidiaMeta(supabase, inst.access_token, mediaId, mime, inst.id, m.id || mediaId);
          }

          // Insere mensagem (dedup via UNIQUE instancia_id + wa_message_id — envios feitos pelo próprio sistema não duplicam)
          const { error: msgError } = await supabase.from('meta_whatsapp_mensagens').insert({
            user_id: inst.user_id,
            instancia_id: inst.id,
            telefone: outroLado || null,
            bsuid: msgBsuid,
            direcao: isEcho ? 'saida' : 'entrada',
            conteudo: texto,
            tipo_conteudo: tipo,
            contatos_payload: contatos && contatos.length ? contatos : null,
            payload_diagnostico: diagnostico || null,
            media_url: mediaUrl,
            timestamp_msg: tsMsg,
            status_envio: isEcho ? 'enviada' : 'entregue',
            wa_message_id: m.id,
          } as any);

          // Mensagem do portal com CPF: preenche o credor real do contato (só se vazio).
          const cpfPortal = !isEcho && !msgError ? String(texto || '').match(/Meu CPF é (\d{11})/i)?.[1] : null;
          if (cpfPortal && outroLado) {
            (async () => {
              const sufixo = outroLado.replace(/\D/g, '').slice(-8);
              const { data: ct } = await supabase.from('meta_whatsapp_contatos').select('id, credor').eq('instancia_id', inst.id).like('telefone', `%${sufixo}`).limit(1).maybeSingle();
              if (!ct || (ct as any).credor) return;
              const tem = (w: any) => !!w && ((w.debitos?.length ?? 0) > 0 || (w.acordos?.length ?? 0) > 0 || Number(w.principal) > 0);
              const { data: nm } = await supabase.rpc('portal_consultar_carteira', { p_cpf: cpfPortal, p_credor: 'novo_mundo' });
              let credor: string | null = tem(nm) ? 'novo_mundo' : null;
              if (!credor) {
                const { data: odres } = await supabase.rpc('portal_odres_identificado', { p_cpf: cpfPortal });
                if (odres === true) credor = 'odres_cred';
                else { const { data: ume } = await supabase.rpc('portal_consultar_carteira', { p_cpf: cpfPortal, p_credor: 'ume' }); if (tem(ume)) credor = 'ume'; }
              }
              if (credor) await supabase.from('meta_whatsapp_contatos').update({ credor }).eq('id', (ct as any).id).is('credor', null);
            })().catch(() => {});
          }

          // Métrica diária (inbound orgânico melhora ratio anti-ban)
          if (!isEcho && !msgError) {
            supabase.rpc('meta_metric_bump', { _instancia_id: inst.id, _campo: 'inbound', _inc: 1 }).then(() => {}, () => {});

            // Aprendizado do aquecimento: marca resposta do destino (uma vez)
            try {
              const sufixoResp = (outroLado || '').replace(/\D/g, '').slice(-8);
              if (sufixoResp.length === 8) {
                const { data: aqLog } = await supabase
                  .from('meta_aquecimento_destino_log')
                  .select('id, enviado_em, lead_id, nicho, cidade')
                  .eq('instancia_id', inst.id)
                  .in('fonte', ['lead', 'auto_respondedor'])
                  .like('destino_telefone', `%${sufixoResp}`)
                  .is('respondeu_em', null)
                  .order('enviado_em', { ascending: false })
                  .limit(1)
                  .maybeSingle();
                if (aqLog?.id) {
                  const agora = new Date();
                  const segs = aqLog.enviado_em
                    ? Math.max(0, Math.round((agora.getTime() - new Date(aqLog.enviado_em).getTime()) / 1000))
                    : null;
                  await supabase.from('meta_aquecimento_destino_log').update({
                    respondeu_em: agora.toISOString(),
                    segundos_para_resposta: segs,
                  }).eq('id', aqLog.id);

                  const classificacaoResposta = classificarRespostaAquecimento(texto, segs);
                  const classificacao = classificacaoResposta.automatica;
                  await supabase.from('meta_aquecimento_destino_log').update({
                    resposta_classificacao: classificacaoResposta.tipo,
                    resposta_texto: String(texto || '').slice(0, 500),
                  }).eq('id', aqLog.id);
                  if (classificacaoResposta.tipo === 'numero_errado' || classificacaoResposta.tipo === 'optout') {
                    await supabase.from('meta_destinatario_supressao').upsert({
                      telefone_sufixo: sufixoResp,
                      telefone: String(outroLado || '').replace(/\D/g, ''),
                      motivo: classificacaoResposta.tipo === 'optout' ? 'optout_aquecimento' : 'numero_errado_aquecimento',
                      categoria: 'supressao',
                      instancia_id: inst.id,
                      contato_nome: nomeContato || null,
                      origem_texto: String(texto || '').slice(0, 300),
                      atualizado_em: agora.toISOString(),
                    }, { onConflict: 'telefone_sufixo' });
                  }
                  if (classificacao.automatica) {
                    let nomeLead: string | null = nomeContato || null;
                    if (aqLog.lead_id) {
                      const { data: lead } = await supabase
                        .from('google_maps_leads')
                        .select('nome')
                        .eq('id', aqLog.lead_id)
                        .maybeSingle();
                      nomeLead = String(lead?.nome || nomeLead || '').trim() || null;
                    }
                    const telefoneNormalizado = String(outroLado || '').replace(/\D/g, '');
                    if (telefoneNormalizado) {
                      await supabase.rpc('registrar_auto_resposta_geral', {
                        _origem: 'meta',
                        _mensagem_chave: String(m.id || `${inst.id}:${tsMsg}:${sufixoResp}`),
                        _instancia_id: inst.id,
                        _telefone_normalizado: telefoneNormalizado,
                        _telefone: outroLado,
                        _resposta: texto,
                        _motivo: classificacao.motivo,
                        _confianca: classificacao.confianca,
                        _detectado_em: agora.toISOString(),
                        _nome: nomeLead,
                        _nicho: aqLog.nicho,
                        _cidade: aqLog.cidade,
                        _lead_id: aqLog.lead_id,
                        _log_id: aqLog.id,
                      });
                    }
                  }
                }
              }
            } catch (_e) { /* aprendizado não bloqueia o webhook */ }

            try {
              await registrarAutoRespostaSeConfirmada({
                supabase,
                origem: 'meta',
                instanciaId: inst.id,
                telefone: String(outroLado || ''),
                texto: String(texto || ''),
                mensagemChave: String(m.id || `${inst.id}:${tsMsg}:${phoneSuffix(outroLado)}`),
                recebidaEm: tsMsg,
                nome: nomeContato,
              });
            } catch (erro) {
              console.error('[MetaWebhook] falha ao registrar resposta automática geral', erro);
            }
          }


          if (msgError) {
            const duplicate = String(msgError.message || '').toLowerCase().includes('duplicate') || msgError.code === '23505';
            if (!duplicate) console.error('[MetaWebhook] erro ao inserir mensagem', { field: fieldName, isEcho, erro: msgError.message });
          }

          // Upsert contato — chave primária: BSUID quando disponível, senão telefone
          let existenteQuery = supabase
            .from('meta_whatsapp_contatos')
            .select('id, nao_lido, nome, nome_perfil, bsuid, telefone, whatsapp_username')
            .eq('instancia_id', inst.id);
          if (msgBsuid) {
            existenteQuery = existenteQuery.eq('bsuid', msgBsuid);
          } else {
            existenteQuery = existenteQuery.eq('telefone', outroLado);
          }
          const { data: existente } = await existenteQuery.maybeSingle();

          // Fallback: se não achou por BSUID mas tem telefone, tenta casar por telefone p/ correlacionar
          let existenteFinal = existente;
          if (!existenteFinal && msgBsuid && outroLado) {
            const { data: existentePorTel } = await supabase
              .from('meta_whatsapp_contatos')
              .select('id, nao_lido, nome, nome_perfil, bsuid, telefone, whatsapp_username')
              .eq('instancia_id', inst.id)
              .eq('telefone', outroLado)
              .maybeSingle();
            existenteFinal = existentePorTel;
          }

          let contatoIdFinal: string | null = existenteFinal?.id ?? null;
          if (existenteFinal) {
            const upd: any = {
              ultima_mensagem: texto,
              ultima_mensagem_em: tsMsg,
              atualizado_em: new Date().toISOString(),
            };
            if (inst.instancia_teste_aquecimento === true) upd.folder_id = FOLDER_AQUECIMENTO;
            // Correlaciona BSUID/username/telefone quando chega dado novo
            if (msgBsuid && !existenteFinal.bsuid) upd.bsuid = msgBsuid;
            if (usernameContato && !existenteFinal.whatsapp_username) upd.whatsapp_username = usernameContato;
            if (!isEcho && nomeContato) upd.nome_perfil = nomeContato;
            if (outroLado && !existenteFinal.telefone) {
              upd.telefone = outroLado;
              upd.telefone_visivel = true;
            }
            if (isEcho) {
              // envio nosso — não incrementa não-lido, não atualiza ultima_msg_entrada_em/interacao
            } else {
              // Resposta do cliente sempre traz a conversa de volta para a lista principal
              upd.arquivado = false;
            }
            await supabase.from('meta_whatsapp_contatos').update(upd).eq('id', existenteFinal.id);
            if (!isEcho) {
              const { error: unreadError } = await supabase.rpc('incrementar_meta_contato_nao_lido', {
                _contato_id: existenteFinal.id,
                _entrada_em: tsMsg,
              });
              if (unreadError) console.error('[MetaWebhook] falha ao incrementar não lido', unreadError.message);
            }
          } else {
            const { data: inseridoContato } = await supabase.from('meta_whatsapp_contatos').insert({
              user_id: inst.user_id,
              instancia_id: inst.id,
              telefone: outroLado || null,
              telefone_visivel: !!outroLado,
              bsuid: msgBsuid,
              whatsapp_username: usernameContato,
              nome: null,
              nome_perfil: isEcho ? null : nomeContato,
              ultima_mensagem: texto,
              ultima_mensagem_em: tsMsg,
              ultima_msg_entrada_em: isEcho ? null : tsMsg,
              ultima_interacao_em: isEcho ? null : tsMsg,
              nao_lido: isEcho ? 0 : 1,
              folder_id: inst.instancia_teste_aquecimento === true ? FOLDER_AQUECIMENTO : (inst.folder_padrao_id || null),
            } as any).select('id').maybeSingle();
            contatoIdFinal = (inseridoContato as any)?.id ?? null;
          }

          // O sandbox oficial marcado como destino permanece na caixa AQUECIMENTO,
          // sem atribuição automática ao IAGO (que atende somente a caixa PADRÃO).
          if (!isEcho && contatoIdFinal && inst.instancia_teste_aquecimento === true) {
            await supabase.from('meta_whatsapp_contatos')
              .update({ folder_id: FOLDER_AQUECIMENTO, origem_aquecimento: 'meta_teste' })
              .eq('id', contatoIdFinal);
          }

          if (!isEcho && !msgError && sufixo.length === 8) {
            const { data: envioCert } = await supabase.from('certificado_prospeccao_envios')
              .select('id').eq('instancia_id', inst.id).in('status', ['enviado','entregue','lido'])
              .order('enviado_em', { ascending: false }).limit(100);
            if (envioCert?.length) {
              const ids = envioCert.map((r: any) => r.id);
              const { data: comTelefone } = await supabase.from('certificado_prospeccao_envios')
                .select('id,certificado_leads!inner(telefone_principal)').in('id', ids);
              const correspondente = (comTelefone || []).find((r: any) => String(r.certificado_leads?.telefone_principal || '').replace(/\D/g, '').endsWith(sufixo));
              if (correspondente) await supabase.from('certificado_prospeccao_envios').update({
                status: 'respondido',
                respondido_em: new Date().toISOString(),
                resposta_texto: String(texto || '').slice(0, 1000),
                updated_at: new Date().toISOString(),
              }).eq('id', correspondente.id);
            }
          }

          // ===== Etiqueta do atendente =====
          // 1) Se o telefone bate (últimos 8 dígitos, tolera "9" móvel) com algum acordo,
          //    aplica a etiqueta "Atendente: <nome>" do usuário que lançou o acordo (LOCKED — só admin remove).
           // 2) Caso contrário, cai no rodízio circular por ordem, sem compensar carga.
          // A etiqueta só pode ser de um atendente RESPONSÁVEL pela caixa de mensagens
          // (folder) em que a conversa está. Caixa Padrão => meta_inbox_default_members.
          let _folderIdContato: string | null = null;
          // Conversa de lead do Google Maps usada no aquecimento: fica na caixa
          // AQUECIMENTO, sem etiqueta de atendente e sem atendimento automático.
          let _leadAquecimento = false;
          let _cadastralContato: any = null;
          if (!isEcho && contatoIdFinal) {
            const { data: _cFolder } = await supabase
              .from('meta_whatsapp_contatos')
              .select('id, instancia_id, telefone, bsuid, folder_id, origem_aquecimento')
              .eq('id', contatoIdFinal)
              .maybeSingle();
            _folderIdContato = (_cFolder as any)?.folder_id ?? null;
            if (dispensarRespostaReaquecimento(_cFolder?.origem_aquecimento, true)) {
              const { error } = await supabase.from('meta_whatsapp_contatos')
                .update({ sla_dispensado_em: new Date(Math.max(Date.now(), Date.parse(tsMsg)) + 5000).toISOString(), nao_lido: 0 })
                .eq('id', contatoIdFinal);
              if (error) console.error('[MetaWebhook] falha dispensa reaquecimento', error.message);
            }
            _leadAquecimento = ['lead_google_maps', ORIGEM_CADASTRAL, NOVO_MUNDO_ORIGEM].includes(String((_cFolder as any)?.origem_aquecimento || ''));
            if ((_cFolder as any)?.folder_id === '19fed3ec-61b9-4b74-9a57-4d4b9d7fc6ab' || (_cFolder as any)?.folder_id === '7b3e9a10-4c2d-4f8e-9a61-0d5e2c8b1a47' || (_cFolder as any)?.folder_id === 'c0b2a7e1-5d3f-4a8b-9c11-2e6f8d4b7a90' || (_cFolder as any)?.folder_id === 'd1a7e3c2-6b4f-4e8a-9f21-3c5b7a9e0f14') _leadAquecimento = false; // BLACK FRIDAY: IAGO vende
            if ([ORIGEM_CADASTRAL, NOVO_MUNDO_ORIGEM].includes(String(_cFolder?.origem_aquecimento || ''))) _cadastralContato = _cFolder;

            // Regra: todo atendimento fica na caixa Padrão. Conversas marcadas na
            // caixa "IA" (legado) são devolvidas para a Padrão ao receber mensagem.
            if (_folderIdContato) {
              const { data: _fIa } = await supabase
                .from('meta_inbox_folders')
                .select('id, nome')
                .eq('id', _folderIdContato)
                .maybeSingle();
              if (String((_fIa as any)?.nome || '').trim().toUpperCase() === 'IA') {
                await supabase.from('meta_whatsapp_contatos')
                  .update({ folder_id: null })
                  .eq('id', contatoIdFinal);
                _folderIdContato = null;
                console.log('[MetaWebhook] conversa movida da caixa IA para Padrão', { contatoIdFinal });
              }
            }
          }

          if (!isEcho && contatoIdFinal) {
            try { await etiquetarSeAcordoPortalAVista(supabase, contatoIdFinal, String(outroLado || '')); }
            catch (e) { console.log('[MetaWebhook] etiqueta portal à vista', String(e)); }
          }

          if (!isEcho && contatoIdFinal && !_leadAquecimento) {
            try {
              // Todas as etiquetas "Atendente:%" — independente de quem criou a etiqueta.
              // (Etiquetas criadas por outro login, como a do IAGO, também entram no rodízio.)
              const { data: atendentesRaw } = await supabase
                .from('meta_whatsapp_etiquetas')
                .select('id, nome, user_id')
                .ilike('nome', 'Atendente:%');

              // Deduplica por nome (prefere a etiqueta do dono da instância)
              const porNome = new Map<string, any>();
              for (const a of (atendentesRaw || [])) {
                const k = String((a as any).nome || '').trim().toLowerCase();
                const atual = porNome.get(k);
                if (!atual || (a as any).user_id === inst.user_id) porNome.set(k, a);
              }
              const atendentes = Array.from(porNome.values());
              const atendenteIds = atendentes.map((a: any) => a.id);


              // ---- Responsáveis da caixa de mensagens da conversa ----
               // Admins da caixa apenas acompanham: não entram no rodízio automático.
              const permitidosCaixa = new Set<string>();
              {
                let mem: any[] | null = null;
                if (_folderIdContato) {
                  const r = await supabase
                    .from('meta_inbox_folder_members')
                    .select('user_id, admin')
                    .eq('folder_id', _folderIdContato);
                  mem = r.data as any[];
                } else {
                  const r = await supabase
                    .from('meta_inbox_default_members')
                    .select('user_id, admin');
                  mem = r.data as any[];
                }
                const lista = mem || [];
                for (const m of lista) {
                   if (!(m as any).admin) permitidosCaixa.add((m as any).user_id);
                }
              }


              // ---- Elegibilidade: apenas usuários com "Atende no Inbox Meta Oficial" ativo ----
              // Casa etiqueta "Atendente: <nome>" com profiles.nome e user_permissions.atende_inbox_meta.
              const { data: profsAll } = await supabase.from('profiles').select('id, nome');
              const { data: permsAll } = await supabase
                .from('user_permissions')
                .select('user_id, atende_inbox_meta');
              const permMap = new Map<string, boolean>(
                (permsAll || []).map((p: any) => [p.user_id, p.atende_inbox_meta !== false])
              );
              const nomeElegivel = new Map<string, boolean>(); // nome (lower) -> elegível
              const userIdPorNome = new Map<string, string>();
              for (const p of (profsAll || [])) {
                const n = String((p as any).nome || '').trim().toLowerCase();
                if (!n) continue;
                // permissão ausente => considera ativo (default true na coluna)
                nomeElegivel.set(n, permMap.get((p as any).id) ?? true);
                userIdPorNome.set(n, (p as any).id);
              }
              const etiquetaElegivel = (nomeEtiqueta: string) => {
                const nome = String(nomeEtiqueta || '').replace(/^atendente:\s*/i, '').trim().toLowerCase();
                if (!nome) return false;
                if (!(nomeElegivel.get(nome) ?? false)) return false;
                const uid = userIdPorNome.get(nome);
                if (!uid) return false;
                return permitidosCaixa.has(uid);
              };

              // Lista elegível para RODÍZIO — permissão ativa E responsável pela caixa
              const atendentesRodizio = atendentes.filter((a: any) => etiquetaElegivel(a.nome));
              const atendenteRodizioIds = atendentesRodizio.map((a: any) => a.id);
              if (atendentesRodizio.length === 0) {
                console.log('[MetaWebhook] nenhum atendente responsável elegível na caixa', {
                  folder_id: _folderIdContato,
                  contato_id: contatoIdFinal,
                });
              }


              // Já tem atendente atribuído?
              let jaTemAtendente = false;
              if (atendenteIds.length > 0) {
                const { data: jaAtribuido } = await supabase
                  .from('meta_whatsapp_contato_etiquetas')
                  .select('etiqueta_id')
                  .eq('contato_id', contatoIdFinal)
                  .in('etiqueta_id', atendenteIds)
                  .limit(1);
                jaTemAtendente = !!(jaAtribuido || []).find((r: any) =>
                  atendenteRodizioIds.includes((r as any).etiqueta_id)
                );
              }

              // ---- Resposta a LEMBRETE de pagamento: RODRIGO RIBEIRO DE SOUZA, só na caixa PADRÃO ----
              // Caixas criadas por outros (ex.: parceiros) seguem o rodízio da própria equipe.
              let respostaLembrete = false;
              if (_folderIdContato === null) try {
                const { data: ultTpl } = await supabase
                  .from('meta_whatsapp_mensagens')
                  .select('template_nome')
                  .eq('instancia_id', inst.id)
                  .eq('telefone', outroLado || '')
                  .eq('direcao', 'saida')
                  .order('criado_em', { ascending: false })
                  .limit(1)
                  .maybeSingle();
                const tpl = String((ultTpl as any)?.template_nome || '').toLowerCase();
                respostaLembrete = ehTemplateLembrete(tpl);
                if (respostaLembrete) {
                  const outrosAuto = atendenteIds.filter((id: string) => id !== ETIQUETA_RODRIGO_ID);
                  if (outrosAuto.length > 0) {
                    await supabase.from('meta_whatsapp_contato_etiquetas')
                      .delete()
                      .eq('contato_id', contatoIdFinal)
                      .eq('origem', 'auto_atendente')
                      .in('etiqueta_id', outrosAuto);
                  }
                  const { data: jaRod } = await supabase.from('meta_whatsapp_contato_etiquetas')
                    .select('id').eq('contato_id', contatoIdFinal)
                    .eq('etiqueta_id', ETIQUETA_RODRIGO_ID).limit(1);
                  if (!(jaRod || []).length) {
                    await supabase.from('meta_whatsapp_contato_etiquetas').insert({
                      contato_id: contatoIdFinal,
                      etiqueta_id: ETIQUETA_RODRIGO_ID,
                      origem: 'auto_atendente',
                    });
                  }
                  console.log('[MetaWebhook] resposta de lembrete → RODRIGO', { contato_id: contatoIdFinal, tpl });
                }
              } catch (e: any) {
                console.error('[MetaWebhook] erro etiqueta lembrete', e?.message || e);
              }

              // ---- Fim de semana (PADRÃO): IAGO assume toda conversa, mesmo já etiquetada,
              // exceto se um humano respondeu manualmente nas últimas 12h.
              let iagoFimDeSemana = false;
              if (_folderIdContato === null && deveIagoAssumirComVinculo()) try {
                const desde = new Date(Date.now() - 12 * 3600_000).toISOString();
                const { data: humano } = await supabase
                  .from('meta_whatsapp_mensagens')
                  .select('id')
                  .eq('instancia_id', inst.id)
                  .eq('telefone', outroLado || '')
                  .eq('direcao', 'saida')
                  .is('template_nome', null)
                  .not('user_id', 'is', null)
                  .gte('criado_em', desde)
                  .limit(1);
                if (!(humano || []).length) {
                  iagoFimDeSemana = true;
                  const outros = atendenteIds.filter((id: string) => id !== ETIQUETA_IAGO_ID);
                  if (outros.length > 0) {
                    await supabase.from('meta_whatsapp_contato_etiquetas')
                      .delete().eq('contato_id', contatoIdFinal).in('etiqueta_id', outros);
                  }
                  const { data: jaIago } = await supabase.from('meta_whatsapp_contato_etiquetas')
                    .select('id').eq('contato_id', contatoIdFinal).eq('etiqueta_id', ETIQUETA_IAGO_ID).limit(1);
                  if (!(jaIago || []).length) {
                    await supabase.from('meta_whatsapp_contato_etiquetas').insert({
                      contato_id: contatoIdFinal, etiqueta_id: ETIQUETA_IAGO_ID, origem: 'auto_atendente',
                    });
                  }
                  console.log('[MetaWebhook] fim de semana → IAGO', { contato_id: contatoIdFinal });
                }
              } catch (e: any) {
                console.error('[MetaWebhook] erro plantão fim de semana', e?.message || e);
              }

              if (iagoFimDeSemana) {
                // já etiquetada com IAGO
              } else if (respostaLembrete) {
                // já etiquetada com RODRIGO
              } else if (!jaTemAtendente) {
                // ---- Match por acordo (prioritário fora da caixa PADRÃO) ----
                let atendenteAcordoId: string | null = null;
                let atendenteAcordoNome: string | null = null;
                const sufixoContato = phoneSuffix(outroLado);
                if (sufixoContato.length === 8) {
                  const { data: acordoMatch } = await supabase
                    .from('acordos')
                    .select('user_id, criado_em, cliente_telefone')
                    .filter('cliente_telefone', 'ilike', `%${sufixoContato}`)
                    .order('criado_em', { ascending: false })
                    .limit(20);

                  const acordoOk = (acordoMatch || []).find((a: any) =>
                    phoneSuffix(a.cliente_telefone) === sufixoContato
                  );
                  if (acordoOk?.user_id) {
                    const { data: prof } = await supabase
                      .from('profiles')
                      .select('nome')
                      .eq('id', acordoOk.user_id)
                      .maybeSingle();
                    const nomeAt = String((prof as any)?.nome || '').trim();
                    if (nomeAt) {
                      atendenteAcordoNome = nomeAt;
                      const nomeEtiqueta = `Atendente: ${nomeAt}`;
                      // Apenas usa etiqueta se ela JÁ existir — sistema não cria etiquetas sozinho.
                      const jaExiste = (atendentes || []).find((a: any) =>
                        String(a.nome).toLowerCase() === nomeEtiqueta.toLowerCase()
                      );
                      if (jaExiste && etiquetaElegivel(nomeEtiqueta)) {
                        atendenteAcordoId = (jaExiste as any).id;
                      } else if (jaExiste) {
                        console.log('[MetaWebhook] atendente sem permissão de Inbox Meta, ignorando:', nomeEtiqueta);
                      } else {
                        console.log('[MetaWebhook] etiqueta atendente inexistente, ignorando:', nomeEtiqueta);
                      }

                    }
                  }
                }

                // ---- Match por consulta no portal (sininho) — últimos 7 dias ----
                if (!atendenteAcordoId && sufixoContato.length === 8) {
                  try {
                    const { data: consultaMatch } = await supabase
                      .rpc('atendente_por_telefone_consulta', { p_suffix: sufixoContato, p_dias: 7 });
                    const hit: any = Array.isArray(consultaMatch) ? consultaMatch[0] : consultaMatch;
                    const nomeAt = String(hit?.nome || '').trim();
                    if (nomeAt) {
                      const nomeEtiqueta = `Atendente: ${nomeAt}`;
                      const jaExiste = (atendentes || []).find((a: any) =>
                        String(a.nome).toLowerCase() === nomeEtiqueta.toLowerCase()
                      );
                      if (jaExiste && etiquetaElegivel(nomeEtiqueta)) {
                        atendenteAcordoId = (jaExiste as any).id;
                        atendenteAcordoNome = `${nomeAt} (consulta portal ${hit?.cpf || ''})`;
                      } else if (jaExiste) {
                        console.log('[MetaWebhook] atendente sem permissão de Inbox Meta (consulta portal):', nomeEtiqueta);
                      } else {
                        console.log('[MetaWebhook] etiqueta inexistente p/ consulta portal:', nomeEtiqueta);
                      }
                    }
                  } catch (e: any) {
                    console.error('[MetaWebhook] erro match consulta portal', e?.message || e);
                  }
                }

                // O IAGO participa do mesmo rodízio dos operadores, exclusivamente na PADRÃO.
                // Não há mais prioridade automática, plantão ou tomada de conversa.
                let etiquetaIagoId: string | null = null;

                // ---- Match por quem realmente atendeu a conversa (envio MANUAL) ----
                // Prioriza o nome do atendente no texto ("*Atendente X:*"); fallback: user_id do remetente.
                // Disparos em massa/campanha (template HSM) NÃO valem como atendimento —
                // essas conversas caem no rodízio da caixa.
                // Durante o plantão do IAGO esse fallback é ignorado — o IAGO assume.
                if (!atendenteAcordoId && !etiquetaIagoId) {
                  try {
                    const { data: ultimaSaida } = await supabase
                      .from('meta_whatsapp_mensagens')
                      .select('user_id, conteudo, criado_em, template_nome')
                      .eq('instancia_id', inst.id)
                      .eq('telefone', outroLado || '')
                      .eq('direcao', 'saida')
                      .is('template_nome', null)
                      .order('criado_em', { ascending: false })
                      .limit(1)
                      .maybeSingle();


                    // 1) Nome do atendente escrito no próprio texto da mensagem
                    let nomeRem = '';
                    const m = String((ultimaSaida as any)?.conteudo || '')
                      .match(/^\s*\*?\s*Atendente\s+([^:*\n]+?)\s*:?\s*\*?\s*(?:\n|$)/i);
                    if (m) nomeRem = String(m[1] || '').trim();

                    // 2) Fallback: usuário que enviou
                    const remetenteId = (ultimaSaida as any)?.user_id;
                    if (!nomeRem && remetenteId) {
                      const { data: profRem } = await supabase
                        .from('profiles')
                        .select('nome')
                        .eq('id', remetenteId)
                        .maybeSingle();
                      nomeRem = String((profRem as any)?.nome || '').trim();
                    }

                    if (nomeRem) {
                      const alvo = `atendente: ${nomeRem}`.toLowerCase();
                      let jaExiste = (atendentes || []).find((a: any) =>
                        String(a.nome).trim().toLowerCase() === alvo
                      );
                      if (!jaExiste) {
                        // Nome parcial ("Wallace" -> "Atendente: Wallace Maciel"): só aceita match único
                        const cands = (atendentes || []).filter((a: any) =>
                          String(a.nome).trim().toLowerCase().startsWith(alvo)
                        );
                        if (cands.length === 1) jaExiste = cands[0];
                      }
                      if (jaExiste && etiquetaElegivel((jaExiste as any).nome)) {
                        atendenteAcordoId = (jaExiste as any).id;
                        atendenteAcordoNome = `${(jaExiste as any).nome} (atendeu manualmente)`;
                      } else {
                        console.log('[MetaWebhook] remetente não elegível/sem etiqueta:', nomeRem);
                      }
                    }
                  } catch (e: any) {
                    console.error('[MetaWebhook] erro match remetente', e?.message || e);
                  }
                }





                // Plantão noturno (17h–08h BRT, PADRÃO): vem antes da herança entre números,
                // para o IAGO atender mesmo quando o cliente tem operador em outro chip.
                if (!atendenteAcordoId && _folderIdContato === null && deveIagoAssumirForaHorario()) {
                  atendenteAcordoId = ETIQUETA_IAGO_ID;
                  atendenteAcordoNome = 'IAGO (plantão 17h–08h)';
                }

                // ---- Mesmo cliente em outro número nosso: herda o atendente já vinculado ----
                // Evita operadores diferentes atendendo o mesmo cliente em chips distintos.
                if (!atendenteAcordoId && atendenteRodizioIds.length > 0 && outroLado) {
                  try {
                    const { data: irmaos } = await supabase
                      .from('meta_whatsapp_contatos')
                      .select('id')
                      .in('telefone', variantesTelefone(String(outroLado)))
                      .neq('id', contatoIdFinal)
                      .limit(20);
                    const irmaoIds = (irmaos || []).map((r: any) => r.id);
                    if (irmaoIds.length > 0) {
                      const { data: links } = await supabase
                        .from('meta_whatsapp_contato_etiquetas')
                        .select('etiqueta_id, criado_em')
                        .in('contato_id', irmaoIds)
                        .in('etiqueta_id', atendenteRodizioIds)
                        .order('criado_em', { ascending: false })
                        .limit(1);
                      const herdada = (links || [])[0]?.etiqueta_id;
                      if (herdada) {
                        atendenteAcordoId = herdada;
                        const at: any = atendentesRodizio.find((a: any) => a.id === herdada);
                        atendenteAcordoNome = `${at?.nome || herdada} (mesmo cliente em outro número)`;
                      }
                    }
                  } catch (e: any) {
                    console.error('[MetaWebhook] erro herança atendente', e?.message || e);
                  }
                }


                const { data: etiquetaEscolhidaId, error: rodizioErr } = await supabase
                  .rpc('atribuir_atendente_conversa', {
                    p_contato_id: contatoIdFinal,
                    p_etiqueta_preferida: atendenteAcordoId,
                  });
                if (rodizioErr) {
                  console.error('[MetaWebhook] falha ao atribuir atendente', rodizioErr.message);
                } else if (etiquetaEscolhidaId) {
                  const escolhido: any = atendentesRodizio.find((a: any) => a.id === etiquetaEscolhidaId);
                  console.log('[MetaWebhook] conversa atribuída de forma atômica', {
                    contato_id: contatoIdFinal,
                    atendente: atendenteAcordoNome || escolhido?.nome || etiquetaEscolhidaId,
                  });
                } else {
                  console.log('[MetaWebhook] conversa sem atendente elegível', {
                    contato_id: contatoIdFinal,
                    folder_id: _folderIdContato,
                  });
                }
              } else {
                console.log('[MetaWebhook] conversa manteve o atendente atual', { contato_id: contatoIdFinal });
              }
            } catch (e: any) {
              console.error('[MetaWebhook] erro na atribuição de atendente', e?.message || e);
            }
          }

          // ===== Transcrição de áudio (somente caixas onde o IAGO atende) =====
          // O IAGO não entende "[Áudio]"; transcrevemos antes de acioná-lo.
          let textoParaIA = texto;
          let audioSemTranscricao = false;
          if (!isEcho && !msgError && contatoIdFinal && tipo === 'audio' && mediaUrl) {
            try {
              const CAIXA_PADRAO_ID = '00000000-0000-0000-0000-000000000000';
              const folderKey = _folderIdContato ?? CAIXA_PADRAO_ID;
              const [{ data: janelaIago }, { data: credorPasta }] = await Promise.all([
                supabase.from('meta_inbox_folder_iago_janela')
                  .select('ativo').eq('folder_id', folderKey).maybeSingle(),
                supabase.from('meta_inbox_folder_credores')
                  .select('folder_id').eq('folder_id', folderKey).maybeSingle(),
              ]);
              let pastaComIago = _folderIdContato === null || !!(janelaIago as any)?.ativo || !!(credorPasta as any)?.folder_id;
              if (!pastaComIago && _folderIdContato) {
                const { data: _iagoCfg } = await supabase.from('iago_config').select('user_id').order('created_at').limit(1).maybeSingle();
                if ((_iagoCfg as any)?.user_id) {
                  const { data: _mem } = await supabase.from('meta_inbox_folder_members').select('user_id')
                    .eq('folder_id', _folderIdContato).eq('user_id', (_iagoCfg as any).user_id).maybeSingle();
                  pastaComIago = !!_mem;
                }
              }

              if (pastaComIago) {
                const { data: msgSalva } = await supabase
                  .from('meta_whatsapp_mensagens')
                  .select('id')
                  .eq('instancia_id', inst.id)
                  .eq('wa_message_id', m.id)
                  .maybeSingle();
                if ((msgSalva as any)?.id) {
                  const duracaoSegundos = Number(m?.audio?.duration || 0) || 0;
                  if (duracaoSegundos > 30) {
                    audioSemTranscricao = true;
                    console.log('[MetaWebhook] áudio acima de 30s — escalado para humano', {
                      mensagem_id: (msgSalva as any).id, duracao_segundos: duracaoSegundos,
                    });
                    await supabase.from('meta_whatsapp_mensagens')
                      .update({ transcricao_status: 'muito_longo' })
                      .eq('id', (msgSalva as any).id);
                  } else {
                    // fetch direto (service role) para conseguir ler status + corpo do erro;
                    // functions.invoke esconde o motivo real da falha.
                    let transcricao = '';
                    let detalhe = '';
                    try {
                      const rTr = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/meta-transcrever-audio`, {
                        method: 'POST',
                        headers: {
                          Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
                          apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
                          'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                          mensagem_id: (msgSalva as any).id,
                          duracao_segundos: duracaoSegundos || undefined,
                        }),
                      });
                      const bodyTxt = await rTr.text().catch(() => '');
                      if (rTr.ok) {
                        try { transcricao = String(JSON.parse(bodyTxt)?.transcricao || '').trim(); } catch (_) { /* ignore */ }
                      }
                      if (!transcricao) detalhe = `status ${rTr.status} — ${bodyTxt.slice(0, 500)}`;
                    } catch (e: any) {
                      detalhe = e?.message || 'falha de rede na transcrição';
                    }

                    if (transcricao) {
                      textoParaIA = transcricao;
                      console.log('[MetaWebhook] áudio transcrito', { mensagem_id: (msgSalva as any).id });
                    } else {
                      audioSemTranscricao = true;
                      if (/muito_longo|30 segundos/i.test(detalhe)) {
                        console.log('[MetaWebhook] áudio acima de 30s (tamanho) — escalado para humano', { detalhe });
                      } else {
                        console.error('[MetaWebhook] falha na transcrição do áudio', detalhe);
                      }
                    }
                  }

                } else {
                  audioSemTranscricao = true;
                  console.error('[MetaWebhook] mensagem de áudio não encontrada para transcrever', { wa_message_id: m.id });
                }
              }
            } catch (e: any) {
              audioSemTranscricao = true;
              console.error('[MetaWebhook] exceção na transcrição de áudio', e?.message || e);
            }

            if (audioSemTranscricao) {
              // Sem entender o áudio o IAGO não deve responder: humano precisa ouvir.
              await etiquetarAguardandoHumano(supabase, contatoIdFinal);
            }
          }

          // ===== Leitura de imagem (somente caixas onde o IAGO atende) =====
          // O IAGO não entende "[Imagem]": a IA descreve o conteúdo antes de acioná-lo.
          let imagemContexto: { descricao: string; classificacao: string } | null = null;
          let imagemSemLeitura = false;
          if (!isEcho && !msgError && contatoIdFinal && tipo === 'imagem' && mediaUrl) {
            try {
              const CAIXA_PADRAO_ID = '00000000-0000-0000-0000-000000000000';
              const folderKey = _folderIdContato ?? CAIXA_PADRAO_ID;
              const [{ data: janelaIagoImg }, { data: credorPastaImg }] = await Promise.all([
                supabase.from('meta_inbox_folder_iago_janela')
                  .select('ativo').eq('folder_id', folderKey).maybeSingle(),
                supabase.from('meta_inbox_folder_credores')
                  .select('folder_id').eq('folder_id', folderKey).maybeSingle(),
              ]);
              let pastaComIagoImg = _folderIdContato === null || !!(janelaIagoImg as any)?.ativo || !!(credorPastaImg as any)?.folder_id;
              if (!pastaComIagoImg && _folderIdContato) {
                const { data: _iagoCfg } = await supabase.from('iago_config').select('user_id').order('created_at').limit(1).maybeSingle();
                if ((_iagoCfg as any)?.user_id) {
                  const { data: _mem } = await supabase.from('meta_inbox_folder_members').select('user_id')
                    .eq('folder_id', _folderIdContato).eq('user_id', (_iagoCfg as any).user_id).maybeSingle();
                  pastaComIagoImg = !!_mem;
                }
              }

              if (pastaComIagoImg) {
                const { data: msgSalvaImg } = await supabase
                  .from('meta_whatsapp_mensagens')
                  .select('id')
                  .eq('instancia_id', inst.id)
                  .eq('wa_message_id', m.id)
                  .maybeSingle();

                if ((msgSalvaImg as any)?.id) {
                  let detalhe = '';
                  try {
                    const rImg = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/meta-descrever-imagem`, {
                      method: 'POST',
                      headers: {
                        Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
                        apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
                        'Content-Type': 'application/json',
                      },
                      body: JSON.stringify({ mensagem_id: (msgSalvaImg as any).id }),
                    });
                    const bodyTxt = await rImg.text().catch(() => '');
                    if (rImg.ok) {
                      try {
                        const parsed = JSON.parse(bodyTxt);
                        const descricao = String(parsed?.descricao || '').trim();
                        if (descricao) {
                          imagemContexto = {
                            descricao,
                            classificacao: String(parsed?.classificacao || 'documento'),
                          };
                        }
                      } catch (_) { /* ignore */ }
                    }
                    if (!imagemContexto) detalhe = `status ${rImg.status} — ${bodyTxt.slice(0, 500)}`;
                  } catch (e: any) {
                    detalhe = e?.message || 'falha de rede na leitura da imagem';
                  }

                  if (imagemContexto) {
                    const legenda = String(texto || '').trim();
                    const legendaUtil = legenda && !/^\[imagem\]$/i.test(legenda) ? legenda : '';
                    textoParaIA = [
                      legendaUtil,
                      `[imagem enviada pelo cliente — ${imagemContexto.classificacao}: ${imagemContexto.descricao}]`,
                    ].filter(Boolean).join('\n');
                    console.log('[MetaWebhook] imagem descrita', {
                      mensagem_id: (msgSalvaImg as any).id, classificacao: imagemContexto.classificacao,
                    });
                  } else {
                    imagemSemLeitura = true;
                    console.error('[MetaWebhook] falha na leitura da imagem', detalhe);
                  }
                } else {
                  imagemSemLeitura = true;
                  console.error('[MetaWebhook] mensagem de imagem não encontrada para descrever', { wa_message_id: m.id });
                }
              }
            } catch (e: any) {
              imagemSemLeitura = true;
              console.error('[MetaWebhook] exceção na leitura da imagem', e?.message || e);
            }

            if (imagemSemLeitura && _folderIdContato !== FOLDER_AQUECIMENTO) {
              // Sem entender a imagem o IAGO não responde: humano precisa olhar.
              await etiquetarAguardandoHumano(supabase, contatoIdFinal);
            }
          }

          // ===== Blacklist: cliente clicou/respondeu "Bloquear contato" ou "Bloquear número" =====
          if (!isEcho && !msgError && _cadastralContato) {
            try {
              const respostaBotao = m.interactive?.button_reply?.title || m.button?.text || texto;
              await atenderRespostaCadastral(supabase, _cadastralContato, String(respostaBotao || ''), String(m.type || ''));
            } catch (e) { console.error('[MetaWebhook] resposta cadastral protegida:', String(e).slice(0, 300)); }
          }
          // Entra na lista de bloqueio e nunca mais recebe campanha/lembrete.
          let pediuBloqueio = false;
          if (!isEcho && !msgError && !_cadastralContato && ehPedidoBloqueioContato(texto)) {
            pediuBloqueio = true;
            try {
              const { data: cfgBl } = await supabase
                .from('meta_envio_pool_config').select('blacklist_ativa').eq('id', 1).maybeSingle();
              if ((cfgBl as any)?.blacklist_ativa !== false) {
                let dadosContato: any = null;
                if (contatoIdFinal) {
                  const { data: ctBl } = await supabase
                    .from('meta_whatsapp_contatos')
                    .select('nome, credor, folder_id')
                    .eq('id', contatoIdFinal)
                    .maybeSingle();
                  dadosContato = ctBl;
                }
                let caixaNomeBl: string | null = null;
                if (dadosContato?.folder_id) {
                  const { data: fBl } = await supabase
                    .from('meta_inbox_folders')
                    .select('nome')
                    .eq('id', dadosContato.folder_id)
                    .maybeSingle();
                  caixaNomeBl = (fBl as any)?.nome ?? null;
                }
                await suprimirDestinatario(
                  supabase,
                  outroLado,
                  'blacklist: cliente pediu bloqueio de contato',
                  {
                    instancia_id: inst.id,
                    origem_user_id: inst.user_id,
                    contato_nome: dadosContato?.nome ?? null,
                    credor: dadosContato?.credor ?? null,
                    caixa_id: dadosContato?.folder_id ?? null,
                    caixa_nome: caixaNomeBl,
                    origem_texto: String(texto || '').slice(0, 300),
                  },
                );
                console.log('[MetaWebhook] contato adicionado à blacklist', { telefone: outroLado });
              }
            } catch (e: any) {
              console.error('[MetaWebhook] falha ao gravar blacklist', e?.message || e);
            }
            if (contatoIdFinal) {
              // Resposta exatamente "BLOQUEAR CONTATO" (botão): marca "não precisa de resposta".
              const soBloquear = /^\s*bloquear\s+contato\s*[.!]?\s*$/i.test(String(texto || ''));
              if (soBloquear) {
                try {
                  await supabase.from('meta_whatsapp_contatos')
                    .update({ sla_dispensado_em: new Date(Date.now() + 5000).toISOString(), nao_lido: 0 })
                    .eq('id', contatoIdFinal);
                } catch (_) { /* ignore */ }
              } else {
                try { await etiquetarAguardandoHumano(supabase, contatoIdFinal); } catch (_) { /* ignore */ }
              }
            }
          }

          // ===== Atendimento automático com IA (caixa "IA" + atendente IAGO) =====
          if (!isEcho && contatoIdFinal && !msgError
            && _folderIdContato !== FOLDER_AQUECIMENTO
            && !audioSemTranscricao
            && (!imagemSemLeitura || _folderIdContato === FOLDER_CERTIFICADO)
            && !pediuBloqueio && !_leadAquecimento) {


            const iaTask = (async () => {
              if (_folderIdContato === FOLDER_CERTIFICADO) {
                try {
                  const { data, error } = await supabase.functions.invoke('clara-atendimento', {
                    body: { contato_id: contatoIdFinal, texto: textoParaIA, entrada_id: m.id, tipo_conteudo: tipo, imagem_contexto: imagemContexto },
                  });
                  if (error) console.error('[MetaWebhook] CLARA erro', error.message);
                  else console.log('[MetaWebhook] CLARA', JSON.stringify(data || {}));
                } catch (e: any) {
                  console.error('[MetaWebhook] CLARA exceção', e?.message || e);
                }
                return;
              }
              if (_folderIdContato !== null) {
                try {
                  const { data, error } = await supabase.functions.invoke('meta-ia-atendimento', {
                    body: { contato_id: contatoIdFinal, texto: textoParaIA },
                  });
                  if (error) console.error('[MetaWebhook] IA erro', error.message);
                  else console.log('[MetaWebhook] IA', JSON.stringify(data || {}));
                } catch (e: any) {
                  console.error('[MetaWebhook] IA exceção', e?.message || e);
                }
              }
              try {
                const { data, error } = await supabase.functions.invoke('iago-atendimento', {
                  body: {
                    contato_id: contatoIdFinal,
                    texto: textoParaIA,
                    entrada_id: m.id,
                    imagem_contexto: imagemContexto,
                  },
                });

                if (error) console.error('[MetaWebhook] IAGO erro', error.message);
                else console.log('[MetaWebhook] IAGO', JSON.stringify(data || {}));
              } catch (e: any) {
                console.error('[MetaWebhook] IAGO exceção', e?.message || e);
              }
            })();
            // Garante execução mesmo depois de responder à Meta (evita abort no shutdown do isolate)
            try {
              // @ts-ignore EdgeRuntime existe no runtime das edge functions
              if (typeof EdgeRuntime !== 'undefined' && EdgeRuntime?.waitUntil) EdgeRuntime.waitUntil(iaTask);
              else await iaTask;
            } catch {
              await iaTask;
            }
          }


          // Compatibilidade com o log de envios em massa — casa por sufixo

          if (!isEcho && !soBsuid && sufixo.length === 8) {
            await supabase.from('meta_whatsapp_envios_log')
              .update({ status: 'replied' })
              .eq('instancia_id', inst.id)
              .in('telefone', variantesTelefone(outroLado))
              .neq('status', 'replied');
          }



        }

        // ===== Atualizações de status =====
        const statuses = value.statuses || [];
        for (const s of statuses) {
          const waId = s.id;
          const status = s.status; // sent | delivered | read | failed
          if (!waId) continue;

          const novoStatus = mapStatusMeta(status);
          const err0 = s.errors?.[0] || null;
          const errTitle = err0?.title || err0?.message || null;
          const errCode = Number(err0?.code || 0);
          const errText = String(errTitle || '').toLowerCase();

          // Atualiza mensagem do inbox
          await supabase.from('meta_whatsapp_mensagens')
            .update({
              status_envio: novoStatus,
              erro: status === 'failed' ? (errTitle || 'falha') : null,
            })
            .eq('wa_message_id', waId);

          // Métrica diária por status
          try {
            const campo = status === 'sent' ? 'enviadas'
              : status === 'delivered' ? 'entregues'
              : status === 'read' ? 'lidas'
              : status === 'failed' ? 'falharam' : null;
            if (campo) {
              supabase.rpc('meta_metric_bump', { _instancia_id: inst.id, _campo: campo, _inc: 1 }).then(() => {}, () => {});
            }
          } catch {}

          // Compatibilidade com log de massa + pricing (para separar cobrado vs grátis CSW)
          // A Meta envia `pricing` em alguns eventos e `conversation.origin.type` em outros.
          // Lemos os dois e usamos como fallback um do outro para maximizar captura.
          const pricing = s.pricing || null;
          const conversation = s.conversation || null;
          const originType = conversation?.origin?.type
            ? String(conversation.origin.type).toUpperCase()
            : null;
          const pricingCategory =
            (pricing?.category ? String(pricing.category).toUpperCase() : null) ||
            originType; // fallback: utility | marketing | authentication | service
          const pricingType = pricing?.pricing_model
            ? String(pricing.pricing_model)
            : (pricing?.type ? String(pricing.type) : null);
          // billable=false OU type contendo "free" OU origem = service (dentro CSW) => grátis
          const foiGratis = pricing
            ? (pricing.billable === false ||
               String(pricing.type || pricing.pricing_model || '').toLowerCase().includes('free'))
            : (originType === 'SERVICE' ? true : null);

          const updateLog: any = {
            status,
            erro: status === 'failed' ? ((errTitle ? String(errTitle) : 'falha') + (errCode ? ` (#${errCode})` : '')) : null,
          };
          if (pricingCategory) updateLog.pricing_category = pricingCategory;
          if (pricingType) updateLog.pricing_type = pricingType;
          if (foiGratis !== null) updateLog.foi_gratis = foiGratis;

          await supabase.from('meta_whatsapp_mensagens')
            .update({
              pricing_category: pricingCategory,
              pricing_type: pricingType,
              foi_gratis: foiGratis,
            })
            .eq('wa_message_id', waId);

          if (status === 'failed') {
            await reenviarConfirmacaoAposFalha(supabase, waId, String(updateLog.erro || 'falha'))
              .catch((e) => console.error('[webhook] reenvio confirmação portal', String(e)));
          }

          const { error: custoErr } = await supabase.rpc('registrar_custo_mensagem_meta', {
            p_wa_message_id: waId,
            p_status: status,
            p_categoria: pricingCategory,
            p_pricing_type: pricingType,
            p_foi_gratis: foiGratis,
            p_entregue_em: new Date(Number(s.timestamp || 0) * 1000 || Date.now()).toISOString(),
          });
          if (custoErr) console.error('[MetaWebhook] falha ao registrar custo da mensagem', custoErr.message);

          await supabase.from('meta_whatsapp_envios_log')
            .update(updateLog)
            .eq('wa_message_id', waId);

          const certPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
          if (status === 'delivered') certPatch.status = 'entregue';
          if (status === 'read') certPatch.status = 'lido';
          if (status === 'failed') { certPatch.status = 'falha'; certPatch.erro = (errTitle ? String(errTitle) : 'falha') + (errCode ? ` (#${errCode})` : ''); }
          if (status !== 'sent') await supabase.from('certificado_prospeccao_envios').update(certPatch).eq('wa_message_id', waId).neq('status', 'respondido');

          // Aprendizado do aquecimento: entrega/leitura/falha por wamid
          try {
            const patchAq: any = {};
            if (status === 'delivered') patchAq.entregue_em = new Date().toISOString();
            if (status === 'read') patchAq.lido_em = new Date().toISOString();
            if (status === 'failed') {
              patchAq.status = 'falha';
              patchAq.erro = (errTitle ? String(errTitle) : 'falha') + (errCode ? ` (#${errCode})` : '');
            }
            if (Object.keys(patchAq).length > 0) {
              await supabase.from('meta_aquecimento_destino_log').update(patchAq).eq('wamid', waId);
              await supabase.from('meta_recuperacao_log').update(patchAq).eq('wamid', waId).eq('cadastral', true);
            }
          } catch (_e) { /* aprendizado não bloqueia o webhook */ }




          // Detecta bloqueio/restrição/banimento da instância
          if (status === 'failed') {
            let isRestricted = isMetaInstanceRestrictedError(errCode, errText);

            // Bloqueio de conta/pagamento: confirma na hora com a Meta antes de tirar
            // a instância do pool. Se a Meta disser que está liberada, foi falha
            // pontual daquele contato e o número continua enviando.
            const contaBloqueada = Number(errCode || 0) === 131031 ||
              (errText.includes('business account') && errText.includes('locked'));
            // O bloqueio é individual: um #131031 não retira os demais números
            // GREEN da mesma BM antes de suas próprias tentativas reais.
            const idsBloqueadosPorBm: string[] = [inst.id];

            const erroPagamento = Number(errCode || 0) === 131042 || /payment|billing/i.test(errText);
            if (isRestricted && erroPagamento) {
              try {
                const { revalidarPagamentoAntesDoAviso } = await import('../_shared/meta-revalidar-pagamento.ts');
                await revalidarPagamentoAntesDoAviso(supabase, inst);
              } catch (e) {
                console.error('[MetaWebhook] revalidacao pagamento indisponivel', String(e).slice(0, 160));
              }
              try {
                const { pausarPorRecusaPagamento } = await import('../_shared/meta-recusa-pagamento.ts');
                await pausarPorRecusaPagamento(supabase, inst.id);
              } catch (e) {
                console.error('[MetaWebhook] pausa por recusa de pagamento falhou', String(e).slice(0, 160));
              }
            }

            if (isRestricted && !erroPagamento) {
              const familiaBloqueio = [131031, 131042, 131049, 131050, 368, 130429]
                .includes(Number(errCode || 0));
              if (familiaBloqueio) {
                try {
                  const { metaConfirmaBloqueio } = await import('../_shared/meta-conta-bloqueada.ts');
                  const confirmado = await metaConfirmaBloqueio(inst);
                  if (confirmado === false) {
                    console.log('[MetaWebhook] bloqueio nao confirmado pela Meta — instancia mantida:', inst.id);
                    isRestricted = false;
                  }
                } catch (e) {
                  console.log('[MetaWebhook] confirmacao de bloqueio falhou:', String(e).slice(0, 200));
                }
              }
            }

            if (isRestricted && !erroPagamento) {
              supabase.rpc('meta_metric_bump', { _instancia_id: inst.id, _campo: 'bloqueadas', _inc: 1 }).then(() => {}, () => {});
              const motivo = errTitle || `Restrição Meta (#${errCode})`;
              // Bloqueio de conta/pagamento: pausa curta (1h) — a liberação real
              // depende da revalidação horária na Meta (check-meta-instance-health).
              const familiaBloqueioPausa = [131031, 131042, 131049, 131050, 368, 130429]
                .includes(Number(errCode || 0));
              const ate = new Date(
                Date.now() + (familiaBloqueioPausa ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000),
              ).toISOString();

              // Só avisa na TRANSIÇÃO normal -> restrita. Se já está restrita/pausada,
              // não repete a notificação enquanto a restrição durar.
              const { data: estadoAntes } = await supabase
                .from('meta_whatsapp_instances')
                .select('estado_pool, pausa_automatica_ate')
                .eq('id', inst.id)
                .maybeSingle();
              const jaRestrita = (estadoAntes as any)?.estado_pool === 'restrita' ||
                (!!(estadoAntes as any)?.pausa_automatica_ate &&
                  new Date((estadoAntes as any).pausa_automatica_ate).getTime() > Date.now());

              await supabase.from('meta_whatsapp_instances').update({
                estado_pool: 'restrita',
                pausa_automatica_ate: ate,
                pausa_automatica_motivo: contaBloqueada
                  ? 'Business Account locked (#131031)'
                  : motivo,
              }).eq('id', inst.id);

              if (!jaRestrita) {
                try {
                  const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
                  const chave = `meta_instancia_restrita_${inst.id}_${new Date().toISOString().slice(0, 10)}`;
                  await notificarAdmin(supabase, {
                    tipo: 'meta_instancia_restrita',
                    mensagem:
                      `🚫 Instância Meta restringida/bloqueada\n\n` +
                      `Instância: *${rotuloInstancia(inst)}*\n` +
                      `Motivo: *${motivo}*${errCode ? ` (#${errCode})` : ''}\n\n` +
                      `Pausa preventiva de ${familiaBloqueioPausa ? '1 hora' : '24 horas'}. A retomada depende de nova confirmação da Meta, não apenas do fim da pausa. Verifique a restrição no Business Manager.`,
                    chaveIdempotencia: chave,
                    umaVezPorChave: true,
                  });
                } catch (e) {
                  console.log('[MetaWebhook] notificarAdmin falhou:', String(e).slice(0, 200));
                }
              }
            }


            // === RETRY AUTOMÁTICO: reenfileira o item da campanha em OUTRA instância ===
            try {
              const MAX_TENTATIVAS_ITEM = 3;
              const { data: item } = await supabase
                .from('envio_meta_job_item')
                .select('id, job_id, tentativas, status, instancia_id, vars, telefone')
                .eq('wa_message_id', waId)
                .maybeSingle();

              if (item && item.status !== 'pendente' && item.status !== 'processando') {
                // #131026 é recusa permanente do DESTINO. Não reenfileirar em outra
                // instância nem contar entre as falhas consecutivas do remetente.
                // O filtro por status torna callbacks duplicados idempotentes.
                const destinoInalcancavel = errCode === 131026 ||
                  /message undeliverable/i.test(String(errTitle || ''));
                if (destinoInalcancavel) {
                  const { data: finalizado, error: erroFinalizar } = await supabase
                    .from('envio_meta_job_item')
                    .update({
                      status: 'sem_whatsapp',
                      erro: `${errTitle || 'Message undeliverable'} (#${errCode || 131026})`,
                      processado_em: new Date().toISOString(),
                    })
                    .eq('id', item.id).eq('status', 'enviado')
                    .select('id').maybeSingle();
                  if (!erroFinalizar && finalizado) {
                    const { error: regErr } = await supabase.rpc('registrar_sem_whatsapp_verificados', {
                      _telefones: [String((item as any).telefone || '')],
                    });
                    if (regErr) console.error('[webhook] falha ao registrar sem WhatsApp:', regErr.message);
                    const { data: jobDestino } = await supabase.from('envio_meta_job')
                      .select('enviados, sem_whatsapp, falhas_por_instancia_run, instancias_bloqueadas_run, status')
                      .eq('id', item.job_id).maybeSingle();
                    if (jobDestino) {
                      const falhasMap = { ...(jobDestino.falhas_por_instancia_run || {}) } as Record<string, any>;
                      const motivo = String(falhasMap[`mot:${inst.id}`] || '');
                      const bloqueadas = Array.isArray(jobDestino.instancias_bloqueadas_run)
                        ? jobDestino.instancias_bloqueadas_run.filter((id: string) => id !== inst.id || !/message undeliverable|#131026/i.test(motivo)) : [];
                      // Não reativar campanhas pausadas: apenas corrigir a classificação.
                      if (/message undeliverable|#131026/i.test(motivo)) {
                        delete falhasMap[`mot:${inst.id}`];
                        delete falhasMap[`dlv:${inst.id}`];
                      }
                      await supabase.from('envio_meta_job').update({
                        enviados: Math.max(0, Number(jobDestino.enviados || 0) - 1),
                        sem_whatsapp: Number(jobDestino.sem_whatsapp || 0) + 1,
                        falhas_por_instancia_run: falhasMap,
                        instancias_bloqueadas_run: bloqueadas,
                      }).eq('id', item.job_id);
                    }
                  }
                } else {
                const tentativasAtual = Number(item.tentativas || 0);
                if (tentativasAtual < MAX_TENTATIVAS_ITEM) {
                  const { data: job } = await supabase
                    .from('envio_meta_job')
                    .select('id, status, instancia_ids, instancias_bloqueadas_run, falhas_por_instancia_run, enviados, erros')
                    .eq('id', item.job_id)
                    .maybeSingle();

                  if (job && ['rodando', 'pausado', 'concluido'].includes(job.status)) {
                    const bloqueadas: string[] = Array.isArray(job.instancias_bloqueadas_run)
                      ? [...job.instancias_bloqueadas_run] : [];

                    // Conta falhas de ENTREGA por instância dentro deste job (chave dlv:)
                    const falhasMap: Record<string, any> =
                      (job.falhas_por_instancia_run && typeof job.falhas_por_instancia_run === 'object')
                        ? { ...job.falhas_por_instancia_run } : {};
                    const chaveDlv = `dlv:${inst.id}`;
                    falhasMap[chaveDlv] = Number(falhasMap[chaveDlv] || 0) + 1;

                    const MAX_FALHAS_ENTREGA = 3;
                    const estourouEntrega = Number(falhasMap[chaveDlv]) >= MAX_FALHAS_ENTREGA;

                    const idsRetirar = contaBloqueada
                      ? idsBloqueadosPorBm.filter((id) => (job.instancia_ids || []).includes(id))
                      : [inst.id];
                    if (isRestricted || estourouEntrega) {
                      for (const id of idsRetirar) {
                        if (!bloqueadas.includes(id)) bloqueadas.push(id);
                        falhasMap[`mot:${id}`] = contaBloqueada
                          ? 'Business Account locked (#131031) — número recusado pela Meta'
                          : `${errTitle || 'falha de entrega'}${errCode ? ` (#${errCode})` : ''}`;
                      }
                      // Guarda o MOTIVO REAL da saída (chave mot:) para o tick poder
                      // recolocar a instância quando o motivo for temporário
                      // (ex.: conta travada na Meta que depois foi liberada).
                      try {
                        const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
                        await notificarAdmin(supabase, {
                          tipo: 'meta_instancia_cortada_job',
                          mensagem:
                            `⚠️ Instância retirada da campanha por falhas de entrega\n\n` +
                            `Instância: *${rotuloInstancia(inst)}*\n` +
                            `Falhas de entrega neste envio: *${falhasMap[chaveDlv]}*\n` +
                            `Último motivo: *${errTitle || 'failed'}*${errCode ? ` (#${errCode})` : ''}\n\n` +
                            `A Meta aceitou as mensagens mas rejeitou a entrega. Os contatos continuam sendo enviados pelas outras instâncias.`,
                          chaveIdempotencia: `job_corte_${job.id}_${inst.id}`,
                          umaVezPorChave: true,
                        });
                      } catch (_) { /* aviso é best-effort */ }
                    }

                    await supabase.from('envio_meta_job').update({
                      instancias_bloqueadas_run: bloqueadas,
                      falhas_por_instancia_run: falhasMap,
                    }).eq('id', job.id);

                    // Nunca repete o mesmo contato na instância que acabou de falhar
                    const varsAtual = (item.vars && typeof item.vars === 'object') ? { ...(item.vars as any) } : {};
                    const exclAtual: string[] = Array.isArray(varsAtual._inst_excluidas) ? varsAtual._inst_excluidas : [];
                    const instFalhou = item.instancia_id || inst.id;
                    const exclPorFalha = contaBloqueada ? idsBloqueadosPorBm : [instFalhou];
                    const novasExcl = Array.from(new Set([...exclAtual, ...exclPorFalha]));
                    varsAtual._inst_excluidas = novasExcl;

                    const restantes = (job.instancia_ids || []).filter(
                      (id: string) => !bloqueadas.includes(id) && !novasExcl.includes(id),
                    );

                    if (restantes.length > 0) {
                      // Devolve item pra fila
                      await supabase.from('envio_meta_job_item').update({
                        status: 'pendente',
                        instancia_id: null,
                        instancia_nome: null,
                        wa_message_id: null,
                        processado_em: null,
                        vars: varsAtual,
                        erro: `Falha na entrega (Meta): ${errTitle || 'failed'}${errCode ? ` (#${errCode})` : ''}`,
                        tentativas: tentativasAtual + 1,
                      }).eq('id', item.id);


                      // Ajusta contadores do job (o item tinha sido contado como enviado)
                      const novoEnviados = Math.max(0, Number(job.enviados || 0) - 1);
                      const patch: Record<string, unknown> = { enviados: novoEnviados };
                      if (job.status === 'concluido') {
                        patch.status = 'rodando';
                        patch.concluido_em = null;
                        patch.proximo_em = new Date().toISOString();
                        patch.status_motivo = 'Retry automático após falha de entrega';
                      }
                      await supabase.from('envio_meta_job').update(patch).eq('id', job.id);

                      // Dispara tick se o job voltou pra rodando
                      if (job.status === 'concluido') {
                        fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/envio-meta-massa-tick`, {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
                          },
                          body: JSON.stringify({ job_id: job.id }),
                        }).catch(() => {});
                      }
                      console.log('[MetaWebhook] item reenfileirado para retry:', item.id, 'tentativa', tentativasAtual + 1);
                    }
                  }
                }
                }
              }
            } catch (e) {
              console.log('[MetaWebhook] retry item falhou:', String(e).slice(0, 200));
            }
          }
        }

      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[MetaWebhook] erro:', err);
    return new Response(JSON.stringify({ ok: false }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
