import { assert, assertEquals, assertFalse } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { dadosPropostaNegociacaoAtendente, ehBotaoFalarAtendente, ehIntencaoRenegociacao, textoPropostaAtendente } from './iago-proposta-atendente.ts';
import { extrairPropostaDoTexto } from './proposta-previa.ts';
import { opcoesNegociacaoIago } from './iago-opcoes.ts';

const normalizarEspacos = (texto: string) => texto.replace(/\u00a0/g, ' ');

Deno.test('Natália recebe todas as opções pares autorizadas e nunca saudação Falar', () => {
  const texto = normalizarEspacos(textoPropostaAtendente({ nomeCliente: 'Natália', valorAvista: 2565, opcoes: opcoesNegociacaoIago(2565, '2026-12-21') }));
  assert(texto.includes('Olá, Natália!'));
  for (const n of [2,4,6,8,10]) assert(texto.includes(`• ${n}x de`));
  for (const n of [12,14,16,18]) assertFalse(texto.includes(`• ${n}x de`));
  assert(texto.includes('✅ São parcelas MENSAIS, não quinzenais.'));
  assert(texto.includes('*Qual opção fica melhor para você?*'));
  assert(textoPropostaAtendente({ nomeCliente: 'Falar Com Atendente', valorAvista: 100 }).includes('Olá!'));
});
Deno.test('proposta omite a diferença da última parcela e mantém os valores das opções', () => {
  const opcoes = opcoesNegociacaoIago(1001.01, '2026-12-21');
  const texto = normalizarEspacos(textoPropostaAtendente({ nomeCliente: 'Natália', valorAvista: 1001.01, opcoes }));
  assertFalse(texto.includes('última de'));
  for (const opcao of opcoes) {
    assert(texto.includes(`• ${opcao.parcelas}x de R$ ${opcao.valorParcela.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`));
    assertEquals(Math.round((opcao.valorParcela * (opcao.parcelas - 1) + opcao.valorUltima) * 100) / 100, opcao.total);
  }
});

Deno.test('botão exato não se confunde com pedido digitado de humano', () => {
  for (const texto of ['FALAR COM ATENDENTE', ' falar com o atendente! ', 'Falar com atendente.']) {
    assert(ehBotaoFalarAtendente(texto), texto);
  }
  for (const texto of ['Quero falar com um atendente', 'Pode me passar para um atendente?', 'Falar com atendente por favor']) {
    assertFalse(ehBotaoFalarAtendente(texto), texto);
  }
});

Deno.test('intenção clara de renegociar apresenta proposta sem aceitar recusa ou pergunta', () => {
  for (const texto of ['Gostaria de renegociar', 'Quero renegociar minha dívida', 'Preciso negociar meu débito.']) {
    assert(ehIntencaoRenegociacao(texto), texto);
  }
  for (const texto of ['Não quero renegociar', 'Como posso renegociar?', 'Gostaria de falar com atendente']) {
    assertFalse(ehIntencaoRenegociacao(texto), texto);
  }
});

Deno.test('proposta do botão reproduz o formato e os valores da imagem', () => {
  const texto = normalizarEspacos(textoPropostaAtendente({
    nomeCliente: 'Samella Silva',
    total: 2772,
    valorAvista: 2772,
    opcoes: [
      { parcelas: 2, valorParcela: 1524.60 },
      { parcelas: 4, valorParcela: 762.30 },
      { parcelas: 8, valorParcela: 381.15 },
      { parcelas: 10, valorParcela: 304.92 },
      { parcelas: 12, valorParcela: 254.10 },
      { parcelas: 18, valorParcela: 169.40 },
    ],
  }));

  assertEquals(texto, `*Atendente Iago:*

Olá, Samella! Localizei seu débito no valor total de R$ 2.772,00.

💵 *À vista:* R$ 2.772,00

📄 *Parcelado:*
• 2x de R$ 1.524,60
• 4x de R$ 762,30
• 8x de R$ 381,15
• 10x de R$ 304,92

✅ São parcelas MENSAIS, não quinzenais.

*Qual opção fica melhor para você?*`);
});

Deno.test('proposta sem parcela válida oferece somente à vista', () => {
  const texto = textoPropostaAtendente({
    nomeCliente: 'Samella', total: 150, valorAvista: 150,
    opcoes: [{ parcelas: 2, valorParcela: 82.50 }],
  });
  assert(!texto.includes('Parcelado'));
  assert(!texto.includes('82,50'));
  assert(texto.includes('À vista'));
});

Deno.test('proposta anterior conserva valores e reconhece o total explícito', () => {
  const anterior = extrairPropostaDoTexto(`Olá, Samella! Localizei seu débito no valor total de R$ 2.772,00.

💵 *À vista:* R$ 2.772,00

📄 *Parcelado:*
• 2x de R$ 1.524,60
• 18x de R$ 169,40`);
  assert(anterior);
  assertEquals(anterior.totalNumero, 2772);
  assertEquals(anterior.valorAvistaNumero, 2772);
  assertEquals(anterior.parcelas.map((p) => p.quantidade), [2, 18]);
  assertEquals(anterior.parcelas.map((p) => p.valorNumero), [1524.60, 169.40]);
});

Deno.test('seleção do botão preserva a proposta anterior e mantém todas as proteções', () => {
  const propostaPrevia = extrairPropostaDoTexto('Débito no valor total de R$ 2.772,00. À vista R$ 2.772,00. 2x de R$ 1.524,60');
  assert(propostaPrevia);
  const base = {
    texto: 'FALAR COM ATENDENTE',
    modoCaixaPadrao: true,
    temAcordo: false,
    multiplosCandidatos: false,
    propostaPrevia,
    proposta: { nomeCliente: 'Outro Nome', total: 9999, valorAvista: 9000, opcoes: [{ parcelas: 2, valorParcela: 4999.50 }] },
    nomeCliente: 'Samella Silva',
  };
  const selecionada = dadosPropostaNegociacaoAtendente(base);
  assert(selecionada);
  assertEquals(selecionada.nomeCliente, 'Samella Silva');
  assertEquals(selecionada.total, 2772);
  assertEquals(selecionada.valorAvista, 2772);
  assertEquals(selecionada.opcoes, [{ parcelas: 2, valorParcela: 1524.60 }]);

  assertEquals(dadosPropostaNegociacaoAtendente({ ...base, temAcordo: true }), null);
  assertEquals(dadosPropostaNegociacaoAtendente({ ...base, multiplosCandidatos: true }), null);
  assertEquals(dadosPropostaNegociacaoAtendente({ ...base, modoCaixaPadrao: false }), null);
  assert(dadosPropostaNegociacaoAtendente({ ...base, texto: 'Gostaria de renegociar' }));
  assertEquals(dadosPropostaNegociacaoAtendente({ ...base, texto: 'Quero falar com um atendente' }), null);
  assertEquals(dadosPropostaNegociacaoAtendente({ ...base, propostaPrevia: null, proposta: null }), null);
});

Deno.test('total ausente não é inventado na apresentação', () => {
  const texto = textoPropostaAtendente({ nomeCliente: '', total: null, valorAvista: 100, opcoes: [] });
  assert(texto.includes('Olá! Localizei seu débito.'));
  assertFalse(texto.includes('valor total'));
});
