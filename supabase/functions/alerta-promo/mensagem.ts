// Pure helpers for Alerta de Promo: offer filtering, affiliate link and WhatsApp caption.

export type ProdutoML = {
  id: string; title: string; price: number; original_price?: number | null;
  thumbnail?: string; permalink: string;
  shipping?: { free_shipping?: boolean; logistic_type?: string };
};

export function descontoPct(preco: number, original?: number | null): number {
  if (!original || original <= preco || preco <= 0) return 0;
  return Math.round((1 - preco / original) * 100);
}

/** Keeps only real discounts at or above the minimum and under the optional price ceiling. */
export function filtrarOfertas(itens: ProdutoML[], descontoMinimo: number, precoMaximo?: number | null): ProdutoML[] {
  return itens.filter((i) => {
    const d = descontoPct(i.price, i.original_price);
    if (d < descontoMinimo) return false;
    if (precoMaximo && i.price > precoMaximo) return false;
    return true;
  });
}

/** Appends the configured affiliate query parameters (e.g. "matt_word=x&matt_tool=y") to the product URL. */
export function linkAfiliado(permalink: string, parametros?: string | null): string {
  const p = String(parametros || '').trim().replace(/^[?&]+/, '');
  if (!p) return permalink;
  const url = new URL(permalink);
  const params = new URLSearchParams(p);
  for (const chave of ['matt_word', 'matt_tool']) {
    const valor = params.get(chave);
    if (valor) url.searchParams.set(chave, valor);
  }
  return url.toString();
}

/** Large product image (ML thumbnails come in a small "-I" size). */
export function imagemGrande(thumb?: string): string | null {
  if (!thumb) return null;
  return thumb.replace(/^http:/, 'https:').replace(/-I\.(jpg|webp)$/i, '-O.$1');
}

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function montarMensagem(p: { titulo: string; preco: number; preco_original?: number | null; desconto?: number | null; full?: boolean; frete_gratis?: boolean; link: string }): string {
  const linhas = [`🔥 *${p.titulo}*`, ''];
  if (p.preco_original && p.preco_original > p.preco) linhas.push(`De: ~${brl(p.preco_original)}~`);
  linhas.push(`Por apenas: *${brl(p.preco)}*${p.desconto ? ` (${p.desconto}% OFF)` : ''} 😱`);
  if (p.full) linhas.push('⚡ Entrega FULL rápida');
  else if (p.frete_gratis) linhas.push('🚚 Frete grátis');
  linhas.push('', '👉 Compre pelo link oficial do Mercado Livre:', p.link, '', '⚠️ Preço e estoque podem mudar a qualquer momento!');
  return linhas.join('\n');
}
