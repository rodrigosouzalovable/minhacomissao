import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { ofertaManualSchema, linhaOfertaManual, diagnosticarML, resultadoConsulta } from './oferta-manual.ts';
const oferta = { acao: 'cadastrar_oferta' as const, titulo: 'Organizador de cozinha', preco: 80, preco_original: 100, permalink: 'https://meli.la/teste' };
Deno.test('oferta manual segue aprovação configurada e calcula desconto', () => {
  assertEquals(linhaOfertaManual(oferta, true).status, 'pendente');
  assertEquals(linhaOfertaManual(oferta, false).status, 'aprovado');
  assertEquals(linhaOfertaManual(oferta, true).desconto, 20);
});
Deno.test('cadastro rejeita preço inválido e domínios disfarçados', () => {
  for (const p of [0, -1, Infinity]) assertEquals(ofertaManualSchema.safeParse({ ...oferta, preco: p }).success, false);
  for (const u of ['javascript:alert(1)', 'https://meli.la.evil.com/a', 'https://evil.com', 'http://meli.la/a', 'https://user:pass@meli.la/a']) assertEquals(ofertaManualSchema.safeParse({ ...oferta, permalink: u }).success, false);
  assertEquals(ofertaManualSchema.safeParse({ ...oferta, imagem: 'https://evil.com/a.jpg' }).success, false);
  assertEquals(ofertaManualSchema.safeParse({ ...oferta, imagem: 'https://http2.mlstatic.com/a.jpg' }).success, true);
});
Deno.test('403 não afirma causa nem desconecta conta válida', async () => {
  const requests: string[] = [];
  const r = await diagnosticarML('teste', ((url: string | URL | Request) => {
    const u = String(url); requests.push(u);
    return Promise.resolve(new Response(JSON.stringify(u.endsWith('/categories') ? [{ id: 'MLB123' }] : {}), { status: u.includes('/sites/MLB/search') ? 403 : 200 }));
  }) as typeof fetch);
  assertEquals(r.conta_ok, true); assertEquals(r.busca_ok, false);
  assertEquals(r.consultas.length, 4); assertEquals(requests.length, 5);
  assertEquals(resultadoConsulta('Busca', 0).liberado, false);
});