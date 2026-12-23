// alerta-promo: searches Mercado Livre offers and posts them to the configured WhatsApp group (UAZAPI).
// Actions: buscar | postar {id} | postar_proximo | status_ml
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://esm.sh/zod@3.23.8';
import { ofertaManualSchema, linhaOfertaManual, diagnosticarML } from './oferta-manual.ts';
import { requireCaller } from '../_shared/auth-guard.ts';
import { linkAfiliado, montarMensagem } from './mensagem.ts';
import { authenticateCronRequest } from '../_shared/cron-auth.ts';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.121.0/cors';
import { ACTOR, apify, entradaApify, chaveHorario, recolherBusca, horarioBuscaEconomica, consumoApify } from './automacao.ts';

const cors = corsHeaders;
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
const db = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const Body = z.discriminatedUnion('acao', [
  ofertaManualSchema,
  z.object({ acao: z.literal('buscar'), teste: z.boolean().optional() }),
  z.object({ acao: z.literal('postar'), id: z.string().uuid() }),
  z.object({ acao: z.literal('postar_proximo') }),
  z.object({ acao: z.literal('status_ml') }),
  z.object({ acao: z.literal('credenciais_status') }),
  z.object({ acao: z.literal('salvar_credenciais'), client_id: z.string().trim().min(3).max(100), client_secret: z.string().trim().min(8).max(200).optional(), redirect_uri: z.string().url().max(300) }),
  z.object({ acao: z.literal('oauth_callback'), code: z.string().min(5).max(500) }),
  z.object({ acao: z.literal('desconectar') }),
]);

async function credML(sb: any) {
  const { data: t } = await sb.from('alerta_promo_ml_token').select('*').eq('id', 1).maybeSingle();
  return { t, cid: t?.client_id || Deno.env.get('ML_CLIENT_ID'), sec: t?.client_secret || Deno.env.get('ML_CLIENT_SECRET') };
}

async function tokenML(sb: any): Promise<string | null> {
  const { t, cid, sec } = await credML(sb);
  if (!cid || !sec) return null;
  if (t?.access_token && t.expira_em && new Date(t.expira_em).getTime() > Date.now() + 60_000) return t.access_token;
  const refresh = t?.refresh_token || Deno.env.get('ML_REFRESH_TOKEN');
  const form = new URLSearchParams(refresh
    ? { grant_type: 'refresh_token', client_id: cid, client_secret: sec, refresh_token: refresh }
    : { grant_type: 'client_credentials', client_id: cid, client_secret: sec });
  const r = await fetch('https://api.mercadolibre.com/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: form, signal: AbortSignal.timeout(8000) });
  const body = await r.json().catch(() => ({}));
  if (!r.ok || !body.access_token) { console.error('ML token falhou', r.status, JSON.stringify(body).slice(0, 300)); return null; }
  await sb.from('alerta_promo_ml_token').upsert({ id: 1, access_token: body.access_token, refresh_token: body.refresh_token || refresh || null, expira_em: new Date(Date.now() + (Number(body.expires_in) || 21600) * 1000).toISOString(), updated_at: new Date().toISOString() });
  return body.access_token;
}

async function prepararPostagem(sb: any, cfg: any, p: any) {
  if (!cfg.instance_id || !cfg.grupo_jid) throw new Error('Configure a instância e o grupo primeiro');
  const { data: inst } = await sb.from('user_whatsapp_instances').select('server_url, instance_token').eq('id', cfg.instance_id).maybeSingle();
  if (!inst?.server_url || !inst?.instance_token) throw new Error('Instância sem conexão configurada');
  const base = String(inst.server_url).replace(/\/+$/, '');
  if (!/^\d+@g\.us$/.test(cfg.grupo_jid)) throw new Error('Destino não é um grupo válido');
  const params = new URLSearchParams(cfg.afiliado_parametros || '');
  if (!p.link_afiliado && (!params.get('matt_word') || !params.get('matt_tool'))) throw new Error('Configure os parâmetros reais de afiliado antes de postar');
  const link = p.link_afiliado || linkAfiliado(p.permalink, cfg.afiliado_parametros);
  const u = new URL(link);
  if (u.protocol !== 'https:' || u.username || u.password || u.port || !(u.hostname === 'meli.la' || u.hostname === 'mercadolivre.com.br' || u.hostname.endsWith('.mercadolivre.com.br'))) throw new Error('Link de oferta inválido');
  const texto = p.mensagem || montarMensagem({ titulo: p.titulo, preco: Number(p.preco), preco_original: p.preco_original ? Number(p.preco_original) : null, desconto: p.desconto, full: p.full_envio, frete_gratis: p.frete_gratis, link });
  const payload = p.imagem
    ? { endpoint: '/send/media', body: { number: cfg.grupo_jid, type: 'image', file: p.imagem, text: texto } }
    : { endpoint: '/send/text', body: { number: cfg.grupo_jid, text: texto } };
  return { base, inst, payload, link, texto };
}

async function postar(sb: any, p: any, preparado: Awaited<ReturnType<typeof prepararPostagem>>) {
  const { base, inst, payload, link, texto } = preparado;
  const r = await fetch(base + payload.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', token: inst.instance_token }, body: JSON.stringify(payload.body), signal: AbortSignal.timeout(15000) });
  const resp = await r.text();
  if (!r.ok || /disconnected|not connected|"error"/i.test(resp)) {
    await sb.from('alerta_promo_produtos').update({ erro: resp.slice(0, 300) }).eq('id', p.id);
    throw new Error(/disconnected|not connected/i.test(resp) ? 'WhatsApp do grupo desconectado' : 'Falha ao enviar ao grupo');
  }
  const { error } = await sb.from('alerta_promo_produtos').update({ status: 'postado', postado_em: new Date().toISOString(), erro: null, link_afiliado: link, mensagem: texto }).eq('id', p.id);
  if (error) throw new Error('Envio aceito, mas registro inconclusivo; confira o grupo sem reenviar');
}

async function recolherPendentes(sb: any, cfg: any) {
  const { data, error } = await sb.from('alerta_promo_execucoes').select('*').eq('tipo', 'buscar').eq('estado', 'reservado').not('run_id', 'is', null).order('created_at').limit(3);
  if (error) throw new Error('Não foi possível consultar buscas em andamento');
  for (const e of data || []) await recolherBusca(sb, cfg, e);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const managed = authenticateCronRequest(req) === null;
  const caller = managed ? { kind: 'scheduler' } : await requireCaller(req, { user: 'admin', scheduler: false, corsHeaders: cors });
  if (caller instanceof Response) return caller;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
  if (managed && !['buscar', 'postar_proximo'].includes(parsed.data.acao)) return json({ ok: false, error: 'Ação não permitida ao agendamento' }, 403);
  const sb = db();
  const { data: cfg } = await sb.from('alerta_promo_config').select('*').eq('id', 1).single();
  try {
    const a = parsed.data;
    if (!cfg) throw new Error('Configuração não encontrada');
    if (a.acao === 'credenciais_status') {
      const { t, cid, sec } = await credML(sb);
      return json({ ok: true, client_id: cid || null, tem_secret: !!sec, redirect_uri: t?.redirect_uri || null, credenciais_em: t?.credenciais_em || null, conectado: !!t?.refresh_token, expira_em: t?.expira_em || null });
    }
    if (a.acao === 'salvar_credenciais') {
      const { t } = await credML(sb);
      if (!a.client_secret && !t?.client_secret) return json({ ok: false, error: 'Informe o Client Secret' }, 400);
      const mudouApp = t?.client_id && t.client_id !== a.client_id;
      await sb.from('alerta_promo_ml_token').upsert({ id: 1, client_id: a.client_id, client_secret: a.client_secret || t.client_secret, redirect_uri: a.redirect_uri, credenciais_em: new Date().toISOString(), updated_at: new Date().toISOString(), ...(mudouApp ? { access_token: null, refresh_token: null, expira_em: null } : {}) });
      return json({ ok: true });
    }
    if (a.acao === 'oauth_callback') {
      const { t, cid, sec } = await credML(sb);
      if (!cid || !sec || !t?.redirect_uri) return json({ ok: false, error: 'Salve as chaves antes de conectar' }, 400);
      const r = await fetch('https://api.mercadolibre.com/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: new URLSearchParams({ grant_type: 'authorization_code', client_id: cid, client_secret: sec, code: a.code, redirect_uri: t.redirect_uri }) });
      const body = await r.json().catch(() => ({}));
      if (!r.ok || !body.access_token) return json({ ok: false, error: `Mercado Livre recusou a conexão: ${body.message || body.error || r.status}` });
      await sb.from('alerta_promo_ml_token').update({ access_token: body.access_token, refresh_token: body.refresh_token || null, expira_em: new Date(Date.now() + (Number(body.expires_in) || 21600) * 1000).toISOString(), updated_at: new Date().toISOString() }).eq('id', 1);
      return json({ ok: true });
    }
    if (a.acao === 'desconectar') {
      await sb.from('alerta_promo_ml_token').update({ access_token: null, refresh_token: null, expira_em: null, updated_at: new Date().toISOString() }).eq('id', 1);
      return json({ ok: true });
    }
    if (a.acao === 'status_ml') {
      const { cid, sec } = await credML(sb);
      const temCred = !!(cid && sec);
      if (!temCred) return json({ ok: true, credenciais: false, busca_ok: false, erro: 'Falta salvar as chaves do Mercado Livre na Configuração' });
      const token = await tokenML(sb);
      if (!token) return json({ ok: true, credenciais: true, busca_ok: false, erro: 'Falta conectar a conta Mercado Livre (botão na Configuração)' });
      const diagnostico = await diagnosticarML(token);
      return json({ ok: true, credenciais: temCred, token: true, ...diagnostico });
    }
    if (a.acao === 'cadastrar_oferta') {
      if (!cfg) return json({ ok: false, error: 'Configuração não encontrada' }, 400);
      const { data, error } = await sb.from('alerta_promo_produtos').insert(linhaOfertaManual(a, cfg.aprovacao_manual)).select('id,status').single();
      if (error) return json({ ok: false, error: 'Não foi possível salvar a oferta. Tente novamente.' }, 400);
      return json({ ok: true, ...data });
    }
    if (a.acao === 'buscar') {
      if (!cfg.ativo) return json({ ok: true, novos: 0, skipped: 'inativo' });
      if (managed && !horarioBuscaEconomica()) return json({ ok: true, novos: 0, skipped: 'horario_economico' });
      await recolherPendentes(sb, cfg);
      const input = entradaApify(cfg, !managed && a.teste === true);
      const uso = consumoApify(await apify('/users/me/usage/monthly'));
      // Keep a margin for dataset reads/storage; count pending runs as well.
      const { data: pendentes, error: pendError } = await sb.from('alerta_promo_execucoes').select('custo_reservado').eq('tipo', 'buscar').eq('estado', 'reservado');
      if (pendError) throw new Error('Orçamento inconclusivo');
      const reserva = 0.10;
      if (uso + (pendentes || []).reduce((n: number, e: any) => n + Number(e.custo_reservado), 0) + reserva > Math.min(Number(cfg.apify_teto_mensal), 5) - 0.10)
        return json({ ok: true, novos: 0, skipped: 'teto_credito_apify' });
      const { data: r, error } = await sb.rpc('alerta_promo_reservar', { p_tipo: 'buscar', p_chave: chaveHorario('buscar'), p_custo: reserva });
      if (error) throw new Error('Não foi possível reservar orçamento');
      if (r.skipped) return json({ ok: true, novos: 0, ...r });
      try {
        const { data: run } = await apify(`/acts/${ACTOR}/runs?waitForFinish=60&timeout=120&maxTotalChargeUsd=0.10`, input);
        if (!run?.id) throw new Error('Apify não confirmou a busca; não repetir automaticamente');
        const { error: writeError } = await sb.from('alerta_promo_execucoes').update({ run_id: run.id, dataset_id: run.defaultDatasetId }).eq('id', r.execucao.id);
        if (writeError) throw new Error('Busca iniciada, mas registro inconclusivo; não repetir');
        const resultado = await recolherBusca(sb, cfg, { ...r.execucao, run_id: run.id });
        return json({ ok: true, ...resultado, busca: input.searchTerms[0] });
      } catch (e) {
        // An uncertain accepted request remains reserved; never start a replacement run.
        await sb.from('alerta_promo_execucoes').update({ detalhe: e instanceof Error ? e.message : String(e) }).eq('id', r.execucao.id);
        throw e;
      }
    }
    if (a.acao === 'postar' || a.acao === 'postar_proximo') {
      if (!cfg.ativo) return json({ ok: true, skipped: 'inativo' });
      const horaBrt = new Date(Date.now() - 3 * 3600000).getUTCHours();
      if (managed && (horaBrt < 9 || horaBrt > 20)) return json({ ok: true, skipped: 'fora_do_horario' });
      await recolherPendentes(sb, cfg);
      let query = sb.from('alerta_promo_produtos').select('*').eq('status', 'aprovado').order('desconto', { ascending: false }).order('created_at').order('id').limit(1);
      if (a.acao === 'postar') query = query.eq('id', a.id);
      const { data: candidato, error: consultaErro } = await query.maybeSingle();
      if (consultaErro) throw new Error('Não foi possível consultar a oferta');
      if (!candidato) return json({ ok: true, skipped: 'sem_oferta_aprovada' });
      // All local/config checks happen before claiming any product or daily slot.
      const preparado = await prepararPostagem(sb, cfg, candidato);
      const { data: r, error } = await sb.rpc('alerta_promo_reservar', { p_tipo: 'postar', p_chave: chaveHorario('postar'), p_produto: candidato.id });
      if (error) throw new Error('Não foi possível reservar a postagem');
      if (r.skipped) return json({ ok: true, ...r });
      try {
        await postar(sb, r.produto, preparado);
        await sb.from('alerta_promo_execucoes').update({ estado: 'concluido' }).eq('id', r.execucao.id);
        return json({ ok: true, postado: r.produto.id });
      } catch (e) {
        const detalhe = e instanceof Error ? e.message : String(e);
        await sb.from('alerta_promo_execucoes').update({ estado: 'incerto', detalhe }).eq('id', r.execucao.id);
        await sb.from('alerta_promo_produtos').update({ status: 'conferir', erro: detalhe + '; confira o grupo antes de reenviar' }).eq('id', r.produto.id);
        throw e;
      }
    }
    return json({ ok: false, error: 'Ação não implementada' }, 400);
  } catch (e) {
    return json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 200);
  }
});
