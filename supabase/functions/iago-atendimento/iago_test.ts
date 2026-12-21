import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { ehNumeroErrado, ehPropostaPortal, ehPedidoAtendenteHumano, extrairDoc, garantirAcolhimentoNatural } from '../_shared/iago.ts';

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

Deno.test('acolhimento natural não cria envio silencioso nem repete saudação', () => {
  assertEquals(garantirAcolhimentoNatural([], true, true), []);
  assertEquals(garantirAcolhimentoNatural(['Olá, como posso ajudar?'], true, true), ['Olá, como posso ajudar?']);
  assertEquals(garantirAcolhimentoNatural(['Como posso ajudar?'], true, true), ['Olá! Como posso ajudar?']);
  assertEquals(garantirAcolhimentoNatural(['Continuando'], false, true), ['Continuando']);
  assertEquals(garantirAcolhimentoNatural(['Continuando'], true, false), ['Continuando']);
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
