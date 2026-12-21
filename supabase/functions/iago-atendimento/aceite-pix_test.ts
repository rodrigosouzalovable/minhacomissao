import { assertEquals } from 'jsr:@std/assert';
import { contextoNegociacaoPix } from './aceite-pix.ts';
import { decidirNegociacaoData, aceiteNegociacao } from './negociacao-data.ts';
const H = '2026-12-20';
const saida = (conteudo: string) => ({ direcao: 'saida', origem_envio: 'iago', conteudo, criado_em: `${H}T23:00:00Z` });
const entrada = (conteudo: string) => ({ direcao: 'entrada', conteudo, criado_em: `${H}T23:00:01Z` });
const historico = [saida('Temos até 18x de R$ 166,72'), entrada('Parcelar'), saida('Perfeito! Fica em 18x de R$ 166,72. Você consegue realizar o pagamento hoje?'), entrada('O valor da parcela é mensal?'), saida('Sim, é mensal.'), saida('Você consegue realizar o pagamento da primeira parcela hoje?')];
for (const texto of ['Pode mandar o Pix', 'Manda o pix', 'Envia o pix pra mim pagar', 'Pode mandar']) {
  Deno.test(`aceite ${texto} permanece na negociação e exige resumo antes de fechar`, () => {
    const c = contextoNegociacaoPix(historico, [texto, 'Pra mim efetuar o pagamento'], {}, H)!;
    assertEquals(c, { escolha: '18x', data: H });
    const r = decidirNegociacaoData([texto, 'Pra mim efetuar o pagamento'], H, c.escolha, 'escolha_feita', null, 'Odres Cred', c.data);
    assertEquals(r.acao, 'confirmar');
    assertEquals(r.data, H);
    assertEquals(decidirNegociacaoData([texto], H, c.escolha, 'confirmar_entrada', H, 'Odres Cred').acao, 'fechar');
  });
}
Deno.test('sim após resumo continua negociação mesmo com antiga etapa PIX', () => {
  const ctx = contextoNegociacaoPix([...historico, saida('Você escolheu 18x, parcelas mensais e primeira parcela em 20/12/2026. Confirma essas condições?')], ['Sim'], { etapa: 'confirmar_entrada', contexto: { opcao_escolhida: '18x', entrada_pendente: H, pix_data_etapa: 'hoje' } }, H);
  assertEquals(ctx, { escolha: '18x', data: H });
});
Deno.test('pedido sem negociação não inventa plano', () => assertEquals(contextoNegociacaoPix([saida('Como posso ajudar?')], ['Manda o PIX'], {}, H), null));
Deno.test('data explícita mais recente prevalece sobre hoje', () => assertEquals(contextoNegociacaoPix(historico, ['Pode mandar o PIX', 'Vou pagar amanhã'], {}, H)?.data, '2026-12-21'));
Deno.test('negativa ou condição não aceita nem formaliza', () => {
  for (const t of ['Não manda o pix', 'Manda o pix mas só se baixar o valor']) assertEquals(aceiteNegociacao(t), false);
  assertEquals(contextoNegociacaoPix(historico, ['Não consigo pagar hoje'], {}, H), null);
});
Deno.test('resposta humana e campanha invalidam contexto', () => {
  assertEquals(contextoNegociacaoPix([...historico, { ...saida('Conferindo'), origem_envio: 'humano' }], ['Pode mandar o PIX'], {}, H), null);
  assertEquals(contextoNegociacaoPix([...historico, { ...saida('Nova oferta'), template_nome: 'campanha' }], ['Pode mandar o PIX'], {}, H), null);
});
Deno.test('negociação de ontem e acordo fechado não são reabertos', () => {
  assertEquals(contextoNegociacaoPix(historico, ['Pode mandar o PIX'], {}, '2026-12-21'), null);
  assertEquals(contextoNegociacaoPix(historico, ['Pode mandar o PIX'], { etapa: 'acordo_fechado_iago' }, H), null);
});