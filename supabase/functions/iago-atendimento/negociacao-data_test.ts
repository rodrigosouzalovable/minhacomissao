import { assertEquals, assertStringIncludes } from 'jsr:@std/assert';
import { decidirNegociacaoData } from './negociacao-data.ts';
import { entradasTurnoPix } from './pix-data.ts';
const H = '2026-12-16';
const decidir = (textos: string[], etapa = 'proposta', data: string | null = null, hoje = H) => decidirNegociacaoData(textos, hoje, '11x', etapa, data, 'Odres Cred');
Deno.test('escolha 11x não presume pagamento hoje', () => {
  assertEquals(decidir(['Posso em 11 vezes']).acao, 'perguntar');
});
Deno.test('Cacilda: quinto dia útil do mês seguinte bloqueia o fechamento', () => {
  const r = decidir(['Posso em 11 vezes', 'Mais a entrada vou conseguir só no quinto dia útil do mês que vem']);
  assertEquals(r.acao, 'limite');
  assertEquals(r.data, null);
  assertStringIncludes(r.mensagem, '26/12/2026');
});
Deno.test('26 dezembro permitido, mas exige confirmação', () => {
  const r = decidir(['Posso em 11 vezes', 'Posso pagar dia 26']);
  assertEquals(r.acao, 'confirmar');
  assertEquals(r.data, '2026-12-26');
});
Deno.test('27 dezembro recusado mesmo dentro do mês', () => assertEquals(decidir(['dia 27']).acao, 'limite'));
Deno.test('sim após resumo confirmado autoriza data exata, não hoje', () => assertEquals(decidir(['Sim'], 'confirmar_entrada', '2026-12-26').data, '2026-12-26'));
Deno.test('sim sem resumo não fecha', () => assertEquals(decidir(['Sim']).acao, 'perguntar'));
Deno.test('nova data prevalece sobre sim do resumo', () => assertEquals(decidir(['Sim', 'Só mês que vem'], 'confirmar_entrada', '2026-12-26').acao, 'limite'));
Deno.test('recusa do limite encerra com canais e sem PIX', () => {
  const r = decidir(['Não consigo pagar agora'], 'entrada_fora_prazo');
  assertEquals(r.acao, 'encerrar');
  assertEquals(r.data, null);
  assertStringIncludes(r.mensagem, 'meusacordos.com.br/odrescred');
  assertStringIncludes(r.mensagem, '(62) 98181-0202');
});
Deno.test('aceite do limite solicita confirmação antes de fechar', () => assertEquals(decidir(['Sim'], 'entrada_fora_prazo').acao, 'confirmar'));
Deno.test('mês seguinte dentro de D+10 não é automaticamente proibido', () => {
  assertEquals(decidir(['Posso pagar dia 5'], 'proposta', null, '2026-12-28').acao, 'confirmar');
});
Deno.test('dia útil não vira quinta-feira', () => assertEquals(decidir(['Quinto dia útil']).acao, 'perguntar'));
Deno.test('confirmação antiga ou vencida não autoriza fechamento', () => assertEquals(decidir(['Sim'], 'confirmar_entrada', '2026-12-15').acao, 'perguntar'));
Deno.test('turno descarta data anterior à mensagem da empresa', () => {
  const textos = entradasTurnoPix([{direcao:'entrada',conteudo:'dia 20'}, {direcao:'saida',conteudo:'Confirma?'}, {direcao:'entrada',conteudo:'Só mês que vem'}], 'Só mês que vem');
  assertEquals(decidir(textos, 'confirmar_entrada', '2026-12-20').acao, 'limite');
});