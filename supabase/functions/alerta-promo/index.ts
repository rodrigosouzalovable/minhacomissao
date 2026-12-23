// alerta-promo: searches Mercado Livre offers and posts them to the configured WhatsApp group (UAZAPI).
// Actions: buscar | postar {id} | postar_proximo | status_ml
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://esm.sh/zod@3.23.8';
import { ofertaManualSchema, linhaOfertaManual, diagnosticarML } from './oferta-manual.ts';
import { requireCaller } from '../_shared/auth-guard.ts';
import { filtrarOfertas, descontoPct, linkAfiliado, imagemGrande, montarMensagem, type ProdutoML } from './mensagem.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
const db = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const Body = z.discriminatedUnion('acao', [
  ofertaManualSchema,
  z.object({ acao: z.literal('buscar') }),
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

async function buscarML(q: string, token: string | null): Promise<{ itens: ProdutoML[]; erro?: string }> {
  const url = `https://api.mercadolibre.com/sites/MLB/search?q=${encodeURIComponent(q)}&limit=50`;
  const r = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const txt = await r.text();
  if (!r.ok) return { itens: [], erro: `${r.status}: ${txt.slice(0, 200)}` };
  try { return { itens: JSON.parse(txt).results || [] }; } catch { return { itens: [], erro: 'resposta inválida' }; }
}

async function postar(sb: any, cfg: any, p: any) {
  if (!cfg.instance_id || !cfg.grupo_jid) throw new Error('Configure a instância e o grupo primeiro');
  const { data: inst } = await sb.from('user_whatsapp_instances').select('server_url, instance_token').eq('id', cfg.instance_id).maybeSingle();
  if (!inst?.server_url || !inst?.instance_token) throw new Error('Instância sem conexão configurada');
  const base = String(inst.server_url).replace(/\/+$/, '');
  const link = p.link_afiliado || linkAfiliado(p.permalink, cfg.afiliado_parametros);
  const texto = p.mensagem || montarMensagem({ titulo: p.titulo, preco: Number(p.preco), preco_original: p.preco_original ? Number(p.preco_original) : null, desconto: p.desconto, full: p.full_envio, frete_gratis: p.frete_gratis, link });
  const payload = p.imagem
    ? { endpoint: '/send/media', body: { number: cfg.grupo_jid, type: 'image', file: p.imagem, text: texto } }
    : { endpoint: '/send/text', body: { number: cfg.grupo_jid, text: texto } };
  const r = await fetch(base + payload.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', token: inst.instance_token }, body: JSON.stringify(payload.body) });
  const resp = await r.text();
  if (!r.ok || /disconnected|not connected|"error"/i.test(resp)) {
    await sb.from('alerta_promo_produtos').update({ erro: resp.slice(0, 300) }).eq('id', p.id);
    throw new Error(/disconnected|not connected/i.test(resp) ? 'WhatsApp do grupo desconectado' : 'Falha ao enviar ao grupo');
  }
  await sb.from('alerta_promo_produtos').update({ status: 'postado', postado_em: new Date().toISOString(), erro: null, link_afiliado: link, mensagem: texto }).eq('id', p.id);
}

async function postadosHoje(sb: any): Promise<number> {
  const hojeBrt = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
  const { count } = await sb.from('alerta_promo_produtos').select('id', { count: 'exact', head: true }).eq('status', 'postado').gte('postado_em', `${hojeBrt}T03:00:00Z`);
  return count || 0;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const caller = await requireCaller(req, { user: 'admin', scheduler: true, corsHeaders: cors });
  if (caller instanceof Response) return caller;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
  const sb = db();
  const { data: cfg } = await sb.from('alerta_promo_config').select('*').eq('id', 1).single();
  try {
    const a = parsed.data;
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
      const token = await tokenML(sb);
      let novos = 0; const erros: string[] = [];
      for (const q of (cfg.buscas || []).slice(0, 15)) {
        const { itens, erro } = await buscarML(q, token);
        if (erro) { erros.push(`${q}: ${erro}`); continue; }
        const ofertas = filtrarOfertas(itens, cfg.desconto_minimo, cfg.preco_maximo).slice(0, 10);
        if (!ofertas.length) continue;
        const rows = ofertas.map((i) => ({
          ml_id: i.id, titulo: i.title.slice(0, 200), preco: i.price, preco_original: i.original_price ?? null,
          desconto: descontoPct(i.price, i.original_price), imagem: imagemGrande(i.thumbnail), permalink: i.permalink,
          frete_gratis: !!i.shipping?.free_shipping, full_envio: i.shipping?.logistic_type === 'fulfillment', busca: q,
          status: cfg.aprovacao_manual ? 'pendente' : 'aprovado',
        }));
        const { data } = await sb.from('alerta_promo_produtos').upsert(rows, { onConflict: 'ml_id', ignoreDuplicates: true }).select('id');
        novos += data?.length || 0;
      }
      return json({ ok: true, novos, erros });
    }
    if (a.acao === 'postar') {
      const { data: p } = await sb.from('alerta_promo_produtos').select('*').eq('id', a.id).maybeSingle();
      if (!p) return json({ ok: false, error: 'Produto não encontrado' }, 404);
      await postar(sb, cfg, p);
      return json({ ok: true });
    }
    // postar_proximo: used by the automatic routine; respects active flag and daily cap.
    if (!cfg.ativo) return json({ ok: true, skipped: 'inativo' });
    if ((await postadosHoje(sb)) >= cfg.max_posts_dia) return json({ ok: true, skipped: 'limite_diario' });
    const { data: prox } = await sb.from('alerta_promo_produtos').select('*').eq('status', 'aprovado').order('desconto', { ascending: false }).limit(1).maybeSingle();
    if (!prox) return json({ ok: true, skipped: 'fila_vazia' });
    await postar(sb, cfg, prox);
    return json({ ok: true, postado: prox.id });
  } catch (e) {
    return json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 200);
  }
});
