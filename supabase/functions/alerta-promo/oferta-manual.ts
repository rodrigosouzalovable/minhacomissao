import { z } from 'https://esm.sh/zod@3.23.8';
import { descontoPct } from './mensagem.ts';

function hostSeguro(value: string, dominios: string[]) {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && !u.username && !u.password && !u.port && dominios.some(d => u.hostname === d || u.hostname.endsWith('.' + d));
  } catch { return false; }
}
const link = z.string().trim().url().max(2000).refine(v => hostSeguro(v, ['mercadolivre.com.br', 'mercadolibre.com', 'meli.la']), 'Use um link HTTPS do Mercado Livre ou meli.la');
export const ofertaManualSchema = z.object({
  acao: z.literal('cadastrar_oferta'),
  titulo: z.string().trim().min(3).max(200),
  preco: z.number().finite().positive().max(1000000),
  preco_original: z.number().finite().positive().max(1000000).optional(),
  permalink: link,
  link_afiliado: link.optional(),
  imagem: z.string().trim().url().max(2000).refine(v => hostSeguro(v, ['mlstatic.com']), 'Use uma imagem HTTPS do Mercado Livre (mlstatic.com)').optional(),
});

export function linhaOfertaManual(a: z.infer<typeof ofertaManualSchema>, aprovacaoManual: boolean) {
  return {
    ml_id: `manual_${crypto.randomUUID()}`, titulo: a.titulo, preco: a.preco,
    preco_original: a.preco_original ?? null, desconto: descontoPct(a.preco, a.preco_original),
    permalink: a.permalink, link_afiliado: a.link_afiliado ?? null, imagem: a.imagem ?? null,
    busca: 'Cadastro manual', status: aprovacaoManual ? 'pendente' : 'aprovado',
  };
}

export function resultadoConsulta(nome: string, status: number) {
  return { nome, status, liberado: status >= 200 && status < 300,
    mensagem: status >= 200 && status < 300 ? 'Consulta liberada' : status === 403 ? 'Acesso negado pelo Mercado Livre; a resposta não identifica qual permissão ou política falta.' : status === 401 ? 'Autorização recusada; conecte a conta novamente.' : status === 0 ? 'Consulta inconclusiva: não respondeu no prazo.' : `Consulta recusada (HTTP ${status})` };
}

export async function diagnosticarML(token: string, request: typeof fetch = fetch) {
  const consultar = async (nome: string, path: string) => {
    try {
      const r = await request('https://api.mercadolibre.com' + path, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(6000) });
      const body = await r.json().catch(() => null);
      return { resultado: resultadoConsulta(nome, r.status), body };
    } catch { return { resultado: resultadoConsulta(nome, 0), body: null }; }
  };
  const [conta, busca, catalogo, categorias] = await Promise.all([
    consultar('Conta conectada', '/users/me'),
    consultar('Busca geral de ofertas', '/sites/MLB/search?q=fone%20bluetooth&limit=1'),
    consultar('Catálogo de produtos', '/products/search?site_id=MLB&q=fone%20bluetooth&limit=1'),
    consultar('Categorias', '/sites/MLB/categories'),
  ]);
  const consultas = [conta.resultado, busca.resultado, catalogo.resultado];
  const id = Array.isArray(categorias.body) ? categorias.body.find((c: { id?: string }) => /^MLB\d+$/.test(c.id || ''))?.id : null;
  if (categorias.resultado.liberado && id) consultas.push((await consultar('Destaques por categoria', `/highlights/MLB/category/${id}`)).resultado);
  else consultas.push({ ...categorias.resultado, nome: 'Destaques por categoria', liberado: false, mensagem: 'Não foi possível obter uma categoria para testar os destaques.' });
  return { consultas, busca_ok: busca.resultado.liberado, conta_ok: conta.resultado.liberado,
    resultados: Array.isArray(busca.body?.results) ? busca.body.results.length : 0,
    erro: busca.resultado.liberado ? null : busca.resultado.mensagem };
}