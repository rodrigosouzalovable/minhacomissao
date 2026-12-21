import { assertEquals } from 'jsr:@std/assert';
import { extrairNomeInformado, nomePerfilConfiavel, nomeClienteConfiavel, nomeDeSaudacaoEnviada } from './iago.ts';
for (const nome of ['FALAR COM ATENDENTE', 'Falar', 'Bloquear contato', 'Portal de negociação', 'Enviar PIX', 'Copiar boleto']) {
  Deno.test(`botão ou comando não é nome: ${nome}`, () => {
    assertEquals(extrairNomeInformado(nome), '');
    assertEquals(nomePerfilConfiavel(nome), false);
    assertEquals(nomeClienteConfiavel(nome), '');
  });
}
Deno.test('nome salvo contaminado não impede saudação válida da campanha', () => {
  const nome = nomeClienteConfiavel('Falar Com Atendente') || nomeDeSaudacaoEnviada([
    { direcao: 'saida', conteudo: 'Olá, Natalia. Informamos as opções de negociação.' },
    { direcao: 'saida', conteudo: 'Olá, Falar! Localizei seu débito.' },
  ]);
  assertEquals(nome, 'Natalia');
});
Deno.test('mantém nomes reais e acentos e ignora saudações contaminadas', () => {
  assertEquals(extrairNomeInformado('Meu nome é Natália'), 'Natália');
  assertEquals(nomeClienteConfiavel('Natália Silva'), 'Natália Silva');
  assertEquals(nomeDeSaudacaoEnviada([{ direcao: 'saida', conteudo: 'Olá, Falar! Localizei seu débito.' }]), '');
  assertEquals(nomeClienteConfiavel('.'), '');
});