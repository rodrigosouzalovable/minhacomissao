import { assertEquals, assertStringIncludes } from 'jsr:@std/assert';
import { respostaLinkOficial, perguntaSobreGolpe } from './iago-link-oficial.ts';
const url = 'https://pagamento.exemplo.test/documento/123';
const historico = [{ direcao: 'saida', conteudo: `Boleto: ${url}` }];
const registros = [{ invoice_url: url, origem: 'iago_acordo', ambiente: 'prd' }];
Deno.test('link UME emitido e enviado recebe resposta oficial da UME', () => {
  assertStringIncludes(respostaLinkOficial('Isso é golpe?', 'UME', true, historico, registros)!, 'oficial da UME');
});
Deno.test('link Odres emitido e enviado recebe resposta oficial da ODRES CRED', () => {
  assertStringIncludes(respostaLinkOficial('Esse link é confiável?', 'Odres Cred', true, historico, registros)!, 'oficial da ODRES CRED');
});
Deno.test('não certifica link sem emissão ou sem envio na conversa', () => {
  assertEquals(respostaLinkOficial('É golpe?', 'UME', true, historico, []), null);
  assertEquals(respostaLinkOficial('É golpe?', 'UME', true, [], registros), null);
});
Deno.test('não certifica portal do escritório no lugar de boleto', () => {
  assertEquals(respostaLinkOficial('É golpe? https://meusacordos.com.br', 'UME', true, historico, registros), null);
});
Deno.test('identidade duvidosa, credor indefinido ou ambiente teste silenciam', () => {
  assertEquals(respostaLinkOficial('É golpe?', 'UME', false, historico, registros), null);
  assertEquals(respostaLinkOficial('É golpe?', '', true, historico, registros), null);
  assertEquals(respostaLinkOficial('É golpe?', 'UME', true, historico, [{ ...registros[0], ambiente: 'dev' }]), null);
});
Deno.test('não certifica um link diferente enviado pelo cliente', () => {
  assertEquals(respostaLinkOficial('É golpe? https://outro.exemplo.test/pagar', 'UME', true, historico, registros), null);
});
Deno.test('pergunta em áudio transcrito é reconhecida, saudação não', () => {
  assertEquals(perguntaSobreGolpe('Golpista, isso parece fraude'), true);
  assertEquals(perguntaSobreGolpe('Bom dia'), false);
});