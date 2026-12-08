import { assert, assertFalse } from 'jsr:@std/assert';
import { escolhaConfiavel } from './escolha-segura.ts';
const print = `Vendedor Eleilton da Casa do Celular de Pinheiro. Atendimento das 08:00hs da manhã as 18hs! Agradeço seu contato, como posso ajudar você na escolha do seu novo celular?\n\n✅Aprovamos Negativados\n✅Sem Consulta ao Serasa\n✅ Entrada com valor mínimo\n✅ Parcelamento em até 18x\n\nObs: Aos Sábados das 08hs as 13hora!\nDomingo é Fechado!`;
Deno.test('propaganda do print não vira escolha', () => assertFalse(escolhaConfiavel(print, false)));
Deno.test('em até 12x não vale', () => assertFalse(escolhaConfiavel('parcelamento em até 12x', false)));
Deno.test('automática não vale', () => assertFalse(escolhaConfiavel('18x', true)));
Deno.test('escolhas reais valem', () => { for (const t of ['18', 'quero 18x', 'à vista', 'pode ser em 18 vezes']) assert(escolhaConfiavel(t, false)); });
