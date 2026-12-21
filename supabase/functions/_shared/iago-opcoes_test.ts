import { assert, assertEquals } from 'jsr:@std/assert';
import { opcoesNegociacaoIago } from './iago-opcoes.ts';
import { planoAcordoIago } from './iago-acordo-auto.ts';
const H = '2026-12-21';
Deno.test('Iago oferece exatamente 2/4/6/8/10x quando cabe 10x', () => {
  assertEquals(opcoesNegociacaoIago(2565, H).map(o => o.parcelas), [2, 4, 6, 8, 10]);
  assertEquals(opcoesNegociacaoIago(2565, H).at(-1)?.valorParcela, 282.15);
});
Deno.test('Iago mantém cinco opções distintas e inclui maior teto elegível', () => {
  for (const max of [6, 7, 8, 9]) {
    const opcoes = opcoesNegociacaoIago((max * 100 + 0.2) / 1.1, H);
    assertEquals(opcoes.length, 5);
    assertEquals(new Set(opcoes.map(o => o.parcelas)).size, 5);
    assertEquals(opcoes.at(-1)?.parcelas, max);
    assert(opcoes.every(o => o.valorParcela >= 100));
  }
});
Deno.test('saldo pequeno oferece somente opções válidas, sem duplicar', () => {
  assertEquals(opcoesNegociacaoIago(455, H).map(o => o.parcelas), [2, 3, 4, 5]);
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