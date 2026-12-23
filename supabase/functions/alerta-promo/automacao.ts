import { descontoPct, filtrarOfertas, type ProdutoML } from './mensagem.ts';

export const ACTOR = 'riseandcode~apify-mercadolivre-search';
export function entradaApify(cfg: any, teste = false, agora = new Date()) {
  let termos = [...new Set<string>((cfg.buscas || []).map((q: string) => q.trim()).filter(Boolean))].slice(0, 5);
  if (!termos.length) throw new Error('Configure pelo menos uma busca');
  const dia = Math.floor((agora.getTime() - 3 * 3600000) / 86400000);
  termos = [termos[teste ? 0 : dia % termos.length]];
  return { searchTerms: termos, country: 'BR', maxItems: 48, condition: 'new',
    includeProductDetails: false,
    ...(cfg.desconto_minimo >= 5 && cfg.desconto_minimo <= 80 ? { minDiscount: cfg.desconto_minimo } : {}),
    ...(Number(cfg.preco_maximo) > 0 ? { maxPrice: Math.ceil(Number(cfg.preco_maximo)) } : {}) };
}
export function custoMaximo(termos: number) { return Math.round(termos * 0.088 * 1000) / 1000; }
export function horarioBuscaEconomica(agora = new Date()) {
  const brt = new Date(agora.getTime() - 3 * 3600000);
  const dia = Math.floor(brt.getTime() / 86400000);
  return brt.getUTCHours() === (dia % 2 === 0 ? 8 : 17);
}
export function consumoApify(dados: any): number {
  const valor = dados?.data?.totalUsageCreditsUsdAfterVolumeDiscount;
  if (!Number.isFinite(valor) || valor < 0) throw new Error('Consumo da Apify inconclusivo; busca suspensa por segurança');
  return valor;
}
export function chaveHorario(tipo: string, agora = new Date()) {
  return `${tipo}:${agora.toISOString().slice(0, 13)}`;
}
export function linhasApify(itens: any[], cfg: any) {
  const pares = itens.slice(0, 240).flatMap((i: any) => {
    let url: URL;
    try { url = new URL(i.url); } catch { return []; }
    const host = url.hostname.toLowerCase();
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !(host === 'mercadolivre.com.br' || host.endsWith('.mercadolivre.com.br')) ||
      i.currency !== 'BRL' || !Number.isFinite(i.price) || i.price <= 0 || typeof i.title !== 'string') return [];
    const id = String(i.itemId || i.productId || '');
    if (!/^MLB\d+$/.test(id)) return [];
    const p: ProdutoML = { id, title: i.title, price: i.price,
      original_price: Number.isFinite(i.originalPrice) ? i.originalPrice : null, permalink: url.toString() };
    return [{ p, i }];
  });
  const aceitos = new Set(filtrarOfertas(pares.map(({ p }) => p), cfg.desconto_minimo, cfg.preco_maximo).map(p => p.id));
  const vistos = new Set<string>();
  return pares.filter(({ p }) => aceitos.has(p.id) && !vistos.has(p.id) && !!vistos.add(p.id)).map(({ p, i }) => {
    let imagem: string | null = null;
    try { const u = new URL(i.thumbnail); if (u.protocol === 'https:' && u.hostname.endsWith('.mlstatic.com')) imagem = u.toString(); } catch { /* optional */ }
    return { ml_id: p.id, titulo: p.title.slice(0, 200), preco: p.price, preco_original: p.original_price,
      desconto: descontoPct(p.price, p.original_price), imagem, permalink: p.permalink,
      frete_gratis: i.isFreeShipping === true, full_envio: i.isFull === true,
      busca: String(i.searchTerm || '').slice(0, 200), status: cfg.aprovacao_manual ? 'pendente' : 'aprovado' };
  });
}

export async function apify(path: string, body?: object) {
  const key = Deno.env.get('APIFY_API_KEY');
  const lovable = Deno.env.get('LOVABLE_API_KEY');
  if (!key || !lovable) throw new Error('Conecte a Apify nas conexões do projeto');
  const r = await fetch(`https://connector-gateway.lovable.dev/apify${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${lovable}`, 'X-Connection-Api-Key': key, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(body ? 75000 : 12000),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`Apify [${r.status}]: ${text.slice(0, 400)}`);
  return JSON.parse(text);
}

export async function recolherBusca(sb: any, cfg: any, e: any) {
  if (!e.run_id) return { novos: 0, pendente: true };
  const { data: run } = await apify(`/actor-runs/${encodeURIComponent(e.run_id)}`);
  if (['READY', 'RUNNING'].includes(run.status)) return { novos: 0, pendente: true };
  if (run.status !== 'SUCCEEDED') {
    await sb.from('alerta_promo_execucoes').update({ estado: 'erro', detalhe: `Apify: ${run.status}` }).eq('id', e.id);
    throw new Error(`Busca na Apify terminou com ${run.status}; não será repetida automaticamente`);
  }
  const itens = await apify(`/datasets/${encodeURIComponent(run.defaultDatasetId)}/items?limit=240&clean=true`);
  if (!Array.isArray(itens)) throw new Error('Apify retornou dados inválidos');
  const rows = linhasApify(itens, cfg);
  let novos = 0;
  if (rows.length) {
    const { data, error } = await sb.from('alerta_promo_produtos').upsert(rows, { onConflict: 'ml_id', ignoreDuplicates: true }).select('id');
    if (error) throw new Error('Falha ao guardar ofertas: ' + error.message);
    novos = data.length;
  }
  const { error } = await sb.from('alerta_promo_execucoes').update({ estado: 'concluido', dataset_id: run.defaultDatasetId,
    detalhe: `${novos} novas ofertas; ${itens.length} resultados; custo ${run.usageTotalUsd ?? 'não informado'}` }).eq('id', e.id);
  if (error) throw new Error('Falha ao registrar conclusão da busca');
  return { novos, pendente: false };
}