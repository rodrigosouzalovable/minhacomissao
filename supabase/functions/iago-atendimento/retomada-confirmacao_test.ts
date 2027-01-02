import { assertEquals } from 'jsr:@std/assert';
import { portalConfirmadoAtual, propostaRetomada, pedidoHumanoRealRetomada, contextoNegociacaoIgual, type EntradaRetomada } from './retomada-confirmacao.ts';
const proposta = 'Olá! Meu nome é Fabrício, CPF 00331705257. Quero negociar meu débito com UME. Principal: R$ 296,00. Total: R$ 313,76. 2 parcelas: R$ 156,88 cada. Primeiro pagamento: 02/01/2027. Gostaria de confirmar as condições e solicitar o boleto.';
const m = (id: string, conteudo: string, direcao = 'entrada', origem_envio?: string): EntradaRetomada => ({ id, conteudo, direcao, origem_envio, criado_em: `2027-01-02T12:0${id}:00Z` });
Deno.test('botão de proposta não é pedido explícito de operador humano', () => {
  assertEquals(pedidoHumanoRealRetomada('FALAR COM ATENDENTE'), false);
  assertEquals(pedidoHumanoRealRetomada('Quero falar com uma pessoa real'), true);
});
Deno.test('reserva atômica não muda condições; alterações reais continuam bloqueadas', () => {
  assertEquals(contextoNegociacaoIgual({ escolha: '10x' }, { escolha: '10x', processando_em: 'agora', processando_entrada_id: 'entrada' }), true);
  assertEquals(contextoNegociacaoIgual({ escolha: '10x' }, { escolha: '8x', processando_em: 'agora' }), false);
});
Deno.test('proposta do cliente seguida de dúvida de crédito e Olá continua confirmada', () => {
  const msgs = [m('1', proposta), m('2', 'Eu pagando volta meu crédito'), m('3', 'Ola')];
  assertEquals(portalConfirmadoAtual(msgs, '1'), true);
  assertEquals(propostaRetomada(msgs, '', '', {})?.proposta.total, 313.76);
});
for (const texto of ['Não quero mais', 'Pode ser dia 10?', 'Quero em 10x', 'Meu CPF é 12345678901', 'Quero falar com humano']) {
  Deno.test(`proposta do portal não fecha após alteração: ${texto}`, () => assertEquals(portalConfirmadoAtual([m('1', proposta), m('2', texto)], '1'), false));
}
Deno.test('intervenção humana invalida proposta anterior', () => assertEquals(portalConfirmadoAtual([m('1', proposta), m('2', 'Segue boleto', 'saida', 'humano')], '1'), false));
Deno.test('saudação após boleto do Iago não tenta fechar novamente', () => assertEquals(portalConfirmadoAtual([m('1', proposta), m('2', 'Seu acordo foi formalizado. PIX copia e cola: 000201', 'saida', 'iago'), m('3', 'Oi')], '1'), false));
Deno.test('resumo assistido entregue seguido de Sim e dúvida de agenda autoriza retomada', () => {
  const ctx = { resumo_negociacao: 'Resumo completo', termos_negociacao: { escolha: '10x', data: '2027-01-07', total: 1156.93 } };
  const msgs = [m('1', ctx.resumo_negociacao, 'saida', 'iago'), m('2', 'Sim'), m('3', 'As parcelas vão ser sempre na mesma data né ?')];
  assertEquals(propostaRetomada(msgs, '07767184447', 'UME', ctx)?.portal, false);
  assertEquals(propostaRetomada([m('2', 'Sim')], '07767184447', 'UME', ctx), null);
  assertEquals(propostaRetomada([...msgs, m('4', 'Não quero')], '07767184447', 'UME', ctx), null);
  assertEquals(propostaRetomada([m('1', ctx.resumo_negociacao, 'saida', 'iago'), m('2', 'com firmo'), m('3', 'sim'), m('4', 'comfiimo'), m('5', 'oi')], '07767184447', 'UME', ctx)?.portal, false);
});
Deno.test('resumo original do Iago pode recuperar termos perdidos sem inferir texto do cliente', () => {
  const resumo = 'Sua negociação fica em 10 parcelas mensais de R$ 185,09, com a última de R$ 185,13, total de R$ 1.850,94, com o primeiro pagamento em 10/01/2027. Confirma essas condições para eu formalizar o acordo e enviar o boleto/PIX?';
  assertEquals(propostaRetomada([m('1', resumo, 'saida', 'iago'), m('2', 'Sim')], '05489815663', 'UME', {})?.proposta.total, 1850.94);
  assertEquals(propostaRetomada([m('1', resumo, 'saida', 'humano'), m('2', 'Sim')], '05489815663', 'UME', {}), null);
});