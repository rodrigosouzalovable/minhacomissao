import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { descontoPct, filtrarOfertas, linkAfiliado } from './mensagem.ts';

Deno.test('desconto só conta quando há preço original maior', () => {
  assertEquals(descontoPct(80, 100), 20);
  assertEquals(descontoPct(100, null), 0);
  assertEquals(descontoPct(100, 90), 0);
});

Deno.test('filtra por desconto mínimo e preço máximo', () => {
  const itens = [
    { id: 'a', title: 'A', price: 50, original_price: 100, permalink: 'x' },
    { id: 'b', title: 'B', price: 95, original_price: 100, permalink: 'x' },
    { id: 'c', title: 'C', price: 500, original_price: 1000, permalink: 'x' },
  ];
  assertEquals(filtrarOfertas(itens, 20, 300).map((i) => i.id), ['a']);
});

Deno.test('link de afiliado acrescenta parâmetros', () => {
  assertEquals(linkAfiliado('https://ml.com/p', 'matt_word=alertadepromo'), 'https://ml.com/p?matt_word=alertadepromo');
  assertEquals(linkAfiliado('https://ml.com/p?x=1', '?matt_tool=123'), 'https://ml.com/p?x=1&matt_tool=123');
  assertEquals(linkAfiliado('https://ml.com/p', ''), 'https://ml.com/p');
});

Deno.test('parâmetros não copiam referência de outro produto nem ficam depois do fragmento', () => {
  assertEquals(linkAfiliado('https://ml.com/p?matt_word=antigo#ficha', 'matt_word=novo&matt_tool=123&ref=produto-antigo'), 'https://ml.com/p?matt_word=novo&matt_tool=123#ficha');
});
