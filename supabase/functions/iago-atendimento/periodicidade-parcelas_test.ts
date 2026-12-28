import { assert, assertFalse, assertEquals } from 'jsr:@std/assert';
import { ehDuvidaPeriodicidadeParcelas, RESPOSTA_PERIODICIDADE_PARCELAS } from './negociacao-data.ts';

Deno.test('dúvidas e objeções sobre mensalidade ou quinzena são reconhecidas', () => {
  for (const texto of [
    'A parcela é mensal?', 'As parcelas são mensais?', 'As parcelas são quinzenais?', 'O vencimento é mensalmente?', 'Não consigo pagar a cada 15 dias',
    'Prefiro uma vez por mês', 'O pagamento é de 15 em 15 dias?',
  ]) assert(ehDuvidaPeriodicidadeParcelas(texto), texto);
  assertEquals(RESPOSTA_PERIODICIDADE_PARCELAS, 'As parcelas são mensais, não quinzenais. Você paga uma parcela por mês.');
});

Deno.test('a pergunta de periodicidade não é escolha, data nem aceite', () => {
  for (const texto of ['Quero 10x', 'Pago hoje', 'Pode mandar o PIX', 'Qual é o valor total?']) {
    assertFalse(ehDuvidaPeriodicidadeParcelas(texto), texto);
  }
});
