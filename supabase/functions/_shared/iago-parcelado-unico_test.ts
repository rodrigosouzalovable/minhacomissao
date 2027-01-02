import { assertEquals } from 'jsr:@std/assert';
import { escolhaParceladoUnico } from './escolha-numero.ts';
Deno.test('parcelado escolhe a única opção válida apresentada ao Fabricio', () => {
  assertEquals(escolhaParceladoUnico('Parcelado', [2]), 2);
  assertEquals(escolhaParceladoUnico('Quero parcelado', [2]), 2);
});
Deno.test('parcelado não adivinha entre múltiplas opções nem transforma dúvida em escolha', () => {
  for (const t of ['Parcelado', 'Quero parcelado']) assertEquals(escolhaParceladoUnico(t, [2,4,6,8,10]), null);
  for (const t of ['Não quero parcelado', 'Pode ser parcelado?', 'parcelado se diminuir o valor', 'Até 18x']) assertEquals(escolhaParceladoUnico(t, [2]), null);
  assertEquals(escolhaParceladoUnico('Parcelado', []), null);
  assertEquals(escolhaParceladoUnico('Parcelado', [18]), null);
});