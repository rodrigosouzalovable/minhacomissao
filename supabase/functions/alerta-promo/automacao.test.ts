import { assertEquals, assertThrows } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { entradaApify, custoMaximo, horarioBuscaEconomica, linhasApify, chaveHorario, consumoApify } from './automacao.ts';

const cfg = { buscas: ['air fryer', 'fone', 'casa', 'ferramentas', 'relógio'], desconto_minimo: 20, preco_maximo: 300, aprovacao_manual: false };
Deno.test('economia pesquisa só uma categoria com mínimo real de 48 produtos', () => {
  const input = entradaApify(cfg, true);
  assertEquals(input.searchTerms, ['air fryer']);
  assertEquals(input.maxItems, 48);
  assertEquals(input.includeProductDetails, false);
  assertEquals(custoMaximo(1), 0.088);
  assertEquals(custoMaximo(5), 0.44);
});
Deno.test('uma busca por dia alterna horários e categorias', () => {
  const a = new Date('2026-12-24T11:30:00Z');
  const b = new Date('2026-12-25T11:30:00Z');
  assertEquals(horarioBuscaEconomica(a) !== horarioBuscaEconomica(b), true);
  assertEquals(horarioBuscaEconomica(a) !== horarioBuscaEconomica(new Date('2026-12-24T20:30:00Z')), true);
  assertEquals(entradaApify(cfg, false, a).searchTerms[0] !== entradaApify(cfg, false, b).searchTerms[0], true);
});
Deno.test('normaliza preços reais, deduplica e recusa produtos inválidos', () => {
  const p = { itemId: 'MLB123', title: 'Fritadeira', price: 80, originalPrice: 100, url: 'https://www.mercadolivre.com.br/p/MLB123', currency: 'BRL', thumbnail: 'https://http2.mlstatic.com/foto.jpg', isFull: true };
  const result = linhasApify([p, p, { ...p, itemId: 'MLB124', price: 95 }, { ...p, currency: 'USD' }, { ...p, url: 'https://mercadolivre.com.br.evil.com/a' }, { ...p, itemId: 'MLB125', originalPrice: null }, { ...p, itemId: 'MLB126', price: 500, originalPrice: 1000 }], cfg);
  assertEquals(result.length, 1);
  assertEquals(result[0].desconto, 20);
  assertEquals(result[0].status, 'aprovado');
  assertEquals(linhasApify([p], { ...cfg, aprovacao_manual: true })[0].status, 'pendente');
});
Deno.test('mesma hora compartilha reserva e nova hora não', () => {
  assertEquals(chaveHorario('postar', new Date('2026-12-23T21:00:00Z')), chaveHorario('postar', new Date('2026-12-23T21:59:00Z')));
  assertEquals(chaveHorario('postar', new Date('2026-12-23T21:00:00Z')) !== chaveHorario('postar', new Date('2026-12-23T22:00:00Z')), true);
});
Deno.test('consumo inconclusivo nunca autoriza nova busca', () => {
  assertEquals(consumoApify({ data: { totalUsageCreditsUsdAfterVolumeDiscount: 4.9 } }), 4.9);
  assertThrows(() => consumoApify({ data: {} }));
});