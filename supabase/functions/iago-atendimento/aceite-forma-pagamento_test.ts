import { assertEquals } from 'jsr:@std/assert';
import { aceiteFormaPagamento, aceiteNegociacao } from './negociacao-data.ts';
import { conduzirNegociacao, termosEntregues, type TermosNegociacao } from './negociacao-condicao.ts';
import { contextoNegociacaoPix } from './aceite-pix.ts';

const hoje = '2026-12-24';
const conduzir = (texto: string, termos: TermosNegociacao | null, overrides = {}) => conduzirNegociacao({
  textos: [texto], hoje, escolha: '10x', etapa: termos ? 'confirmar_entrada' : 'aguardando_data',
  pendente: termos?.data || null, credor: 'Odres Cred', anterior: termos?.data || null,
  principal: 1581.92, termosEnviados: termos, ...overrides,
});
const resumo = conduzir(hoje, null);
const saida = { direcao: 'saida', origem_envio: 'iago', conteudo: resumo.decisao.mensagem, criado_em: hoje + 'T11:20:39Z' };
const estado = { etapa: 'confirmar_entrada', contexto: { opcao_escolhida: '10x', entrada_pendente: hoje } };

for (const texto of ['Pix', 'PIX!', 'via PIX', 'no pix', 'por PIX', 'boleto', 'pelo boleto']) {
  Deno.test(`forma ${texto} fecha somente após resumo completo entregue`, () => {
    const termos = termosEntregues([saida], saida.conteudo, resumo.termos, hoje);
    assertEquals(contextoNegociacaoPix([saida], [texto], estado, hoje), { escolha: '10x', data: hoje });
    const r = conduzir(texto, termos);
    assertEquals(r.decisao.acao, 'fechar');
    assertEquals(r.decisao.data, hoje);
    assertEquals(r.termos?.total, 1740.11);
    assertEquals(r.termos?.valores, [174.01,174.01,174.01,174.01,174.01,174.01,174.01,174.01,174.01,174.02]);
    assertEquals(r.decisao.mensagem, '');
    assertEquals(aceiteNegociacao(texto), false);
    assertEquals(aceiteFormaPagamento(texto, false), false);
    assertEquals(conduzir(texto, null).decisao.acao, 'perguntar');
  });
}

Deno.test('forma isolada não fecha sem entrega atual nem com condições alteradas', () => {
  for (const historico of [[], [{ ...saida, origem_envio: 'humano' }], [{ ...saida, criado_em: '2026-12-23T11:20:39Z' }], [saida, { ...saida, template_nome: 'campanha' }]]) {
    const termos = termosEntregues(historico, saida.conteudo, resumo.termos, hoje);
    assertEquals(termos, null);
    assertEquals(conduzir('Pix', termos).decisao.acao, 'perguntar');
  }
  for (const alterados of [{ ...resumo.termos!, total: 1700 }, { ...resumo.termos!, escolha: '8x' }, { ...resumo.termos!, valores: [174.01] }]) {
    assertEquals(conduzir('Pix', alterados).decisao.acao, 'confirmar');
  }
  assertEquals(conduzir('Pix', resumo.termos, { principal: 1600 }).decisao.acao, 'confirmar');
  assertEquals(conduzir('Pix', resumo.termos, { etapa: 'aguardando_data' }).decisao.acao, 'confirmar');
  assertEquals(conduzir('Pix amanhã', resumo.termos).decisao.acao, 'confirmar');
  assertEquals(conduzir('Pix', resumo.termos, { hoje: '2026-12-25' }).decisao.acao, 'perguntar');
});

Deno.test('recusa, dúvida e condição não confirmam negociação', () => {
  for (const texto of ['Não quero PIX', 'Pix?', 'Pix se baixar o valor', 'boleto mas só mês que vem', 'Já paguei no PIX', 'O que é PIX?']) {
    assertEquals(aceiteFormaPagamento(texto, true), false);
    assertEquals(conduzir(texto, resumo.termos).decisao.acao === 'fechar', false);
  }
  const r = conduzirNegociacao({ textos: ['Não confirmo', 'Pix'], hoje, escolha: '10x', etapa: 'confirmar_entrada', pendente: hoje, credor: 'Odres Cred', anterior: hoje, principal: 1581.92, termosEnviados: resumo.termos });
  assertEquals(r.decisao.acao, 'confirmar');
});

Deno.test('PIX na escolha inicial não inventa plano nem reabre acordo fechado', () => {
  assertEquals(contextoNegociacaoPix([{ ...saida, conteudo: 'Como posso ajudar?' }], ['via Pix'], {}, hoje), null);
  assertEquals(contextoNegociacaoPix([saida], ['Pix'], { ...estado, etapa: 'acordo_fechado_iago' }, hoje), null);
});