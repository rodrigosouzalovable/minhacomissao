import { assert, assertEquals } from 'jsr:@std/assert';
import { opcoesNegociacaoIago } from './iago-opcoes.ts';
import { planoAcordoIago } from './iago-acordo-auto.ts';
const H = '2026-12-21';
Deno.test('Iago oferece somente as opções pares elegíveis até 10x', () => {
  const opcoes = opcoesNegociacaoIago(2565, H);
  assertEquals(opcoes.map(o => o.parcelas), [2, 4, 6, 8, 10]);
  assert(opcoes.every(o => o.parcelas <= 10));
  assertEquals(opcoes.find(o => o.parcelas === 10)?.valorParcela, 282.15);
  assert(opcoes.every(o => o.parcelas % 2 === 0));
});
Deno.test('Iago inclui a maior opção par elegível sem reduzir a cinco', () => {
  for (const max of [6, 8, 10]) {
    const opcoes = opcoesNegociacaoIago((max * 100 + 0.2) / 1.1, H);
    assertEquals(opcoes.at(-1)?.parcelas, max);
    assertEquals(opcoes.map(o => o.parcelas), Array.from({ length: max / 2 }, (_, i) => (i + 1) * 2));
    assert(opcoes.every(o => o.valorParcela >= 100));
  }
});
Deno.test('saldo pequeno oferece somente opções válidas, sem duplicar', () => {
  assertEquals(opcoesNegociacaoIago(455, H).map(o => o.parcelas), [2, 4]);
  for (const principal of [0, -5, NaN, Infinity, 150]) assertEquals(opcoesNegociacaoIago(principal, H), []);
});
Deno.test('oferta mantém os mesmos centavos do fechamento, inclusive última parcela', () => {
  for (const o of opcoesNegociacaoIago(1001.01, H)) {
    const plano = planoAcordoIago(`${o.parcelas}x`, 1001.01, H, H);
    assert(plano.ok);
    assertEquals(o.valorParcela, plano.valores[0]);
    assertEquals(o.valorUltima, plano.valores.at(-1));
    assertEquals(o.total, Math.round(plano.valores.reduce((a,b) => a+b, 0)*100)/100);
  }
});