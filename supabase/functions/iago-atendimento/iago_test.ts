import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { ehNumeroErrado, ehPropostaPortal, ehPedidoAtendenteHumano, extrairDoc, garantirApresentacaoVirtual } from '../_shared/iago.ts';

Deno.test('detecta pedidos explícitos de atendimento humano', () => {
  const pedidos = [
    'Quero falar com humano',
    'Pode me passar para um atendente?',
    'Prefiro conversar com uma pessoa de verdade',
    'chama alguém da equipe por favor',
    'Preciso falar com o responsável',
  ];
  for (const texto of pedidos) assertEquals(ehPedidoAtendenteHumano(texto), true, texto);
});

Deno.test('lê CPF mascarado enviado pelo cliente', () => {
  assertEquals(extrairDoc('Meu CPF é 608.945.863-51'), '60894586351');
});

Deno.test('primeira resposta da PADRÃO informa que é assistente virtual e oferece humano', () => {
  const mensagens = garantirApresentacaoVirtual(['Como posso ajudar?'], true, true);
  assertEquals(mensagens[0].includes('assistente virtual'), true);
  assertEquals(mensagens[0].includes('quero falar com humano'), true);
  assertEquals(garantirApresentacaoVirtual(['Continuando'], false, true), ['Continuando']);
});

Deno.test('não confunde conversa comum com pedido de humano', () => {
  const comuns = [
    'Como posso pagar?',
    'Quero falar sobre meu acordo',
    'A atendente falou comigo ontem',
    'Pode explicar novamente?',
  ];
  for (const texto of comuns) assertEquals(ehPedidoAtendenteHumano(texto), false, texto);
});
Deno.test('detecta proposta vinda do portal de negociação', () => {
  const msg = 'Olá! Meu nome é Luana, CPF 45713755819. Quero negociar meu débito com Odres Cred. Principal: R$ 1.388,00. Total: R$ 1.526,80. 15 parcelas: R$ 101,78. Primeiro pagamento: 23/10/2026. Gostaria de confirmar as condições e solicitar o boleto.';
  assertEquals(ehPropostaPortal(msg), true);
  assertEquals(ehPropostaPortal(msg.replace('Odres Cred', 'Lojas Novo Mundo')), true);
  assertEquals(ehPropostaPortal('Quero negociar meu débito'), false);
});

Deno.test('identidade errada clara interrompe inclusive pedido de boleto', () => {
  assertEquals(ehNumeroErrado('Não sou o cliente, não me mande boleto'), true);
  assertEquals(ehNumeroErrado('não conheço essa pessoa'), true);
});
Deno.test('contestação e insulto não comprovam número errado', () => {
  assertEquals(ehNumeroErrado('não conheço essa dívida'), false);
  assertEquals(ehNumeroErrado('vai pro inferno'), false);
  assertEquals(ehNumeroErrado('Sou Valdema não maluco'), false);
});
