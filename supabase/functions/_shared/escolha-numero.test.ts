import { assertEquals } from 'jsr:@std/assert';
import { escolhaPorNumeroDaProposta, opcoesDaProposta } from './escolha-numero.ts';

const proposta = 'à vista por R$ 1.333,20 ou parcelado: • 3x de R$ 488,84 • 6x de R$ 244,42 • 8x de R$ 183,32 • 11x de R$ 133,32 • 14x de R$ 104,75.';

Deno.test('extrai opções da proposta', () => assertEquals(opcoesDaProposta(proposta), [3, 6, 8, 11, 14]));
Deno.test('"14" sozinho vira 14x', () => assertEquals(escolhaPorNumeroDaProposta('14', [3, 6, 8, 11, 14]), { tipo: 'escolha', parcelas: 14 }));
Deno.test('"quero 6x" vira 6x', () => assertEquals(escolhaPorNumeroDaProposta('quero 6x', [3, 6, 8, 11, 14]), { tipo: 'escolha', parcelas: 6 }));
Deno.test('número fora das opções pede confirmação', () => assertEquals(escolhaPorNumeroDaProposta('10', [3, 6, 8, 11, 14]), { tipo: 'duvida', numero: 10 }));
Deno.test('frase comum não é escolha', () => assertEquals(escolhaPorNumeroDaProposta('dia 14 eu pago', [3, 14]).tipo, 'nenhuma'));

Deno.test('nova negociação aceita 10x mesmo quando campanha antiga só tinha 4,7,11,14,18', () => {
  for (const texto of ['10x', '10 vezes', '10 parcelas', '10']) {
    assertEquals(escolhaPorNumeroDaProposta(texto, [4, 7, 11, 14, 18], { novaNegociacao: true }), { tipo: 'escolha', parcelas: 10 });
  }
});
Deno.test('dia isolado durante pedido de data não vira quantidade', () => {
  assertEquals(escolhaPorNumeroDaProposta('10', [10], { novaNegociacao: true, aguardandoData: true }).tipo, 'nenhuma');
  assertEquals(escolhaPorNumeroDaProposta('10x', [], { novaNegociacao: true, aguardandoData: true }), { tipo: 'escolha', parcelas: 10 });
  assertEquals(escolhaPorNumeroDaProposta('Hoje para liberar', [4, 7, 11, 14, 18], { novaNegociacao: true }).tipo, 'nenhuma');
});
