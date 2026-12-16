import { assertEquals, assertStringIncludes } from 'jsr:@std/assert';
import { decidirNegociacaoData, dataClienteNaNegociacao, fecharNegociacaoAutorizada } from './negociacao-data.ts';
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

const entrada = (conteudo: string) => ({ direcao: 'entrada', conteudo, criado_em: '2026-12-16T20:00:00Z' });
const saida = (conteudo: string, origem_envio = 'iago') => ({ direcao: 'saida', conteudo, origem_envio, criado_em: '2026-12-16T20:01:00Z' });
Deno.test('sábado antes da escolha sobrevive à proposta e pergunta intermediária', () => {
  const anterior = dataClienteNaNegociacao([entrada('vou pagar sábado'), saida('Qual opção?'), entrada('3x')], H);
  const r = decidirNegociacaoData(['3x'], H, '3x', 'proposta', null, 'UME', anterior);
  assertEquals(r.acao, 'confirmar'); assertEquals(r.data, '2026-12-19');
});
Deno.test('Ok seguido de sábado pede confirmação com dia 19, não pergunta data', () => {
  assertEquals(decidir(['Ok', 'Sábado']).acao, 'confirmar');
  assertEquals(decidir(['Ok', 'Sábado']).data, '2026-12-19');
});
for (const texto of ['191226', '19122026']) Deno.test(`data compacta ${texto} não perde escolha`, () => {
  assertEquals(decidir([texto], 'confirmar_entrada', '2026-12-19').acao, 'confirmar');
  assertEquals(decidir([texto]).data, '2026-12-19');
});
Deno.test('data compacta inválida não autoriza', () => assertEquals(decidir(['310226']).acao, 'perguntar'));
Deno.test('9 parcelas não é dia 9', () => assertEquals(decidirNegociacaoData(['9', 'Quero parcelar em 9x'], H, '9x', 'proposta', null, 'Odres Cred').acao, 'perguntar'));
Deno.test('dia 19 explícito continua aceito', () => assertEquals(decidir(['dia 19']).data, '2026-12-19'));
Deno.test('saída humana invalida a data anterior', () => assertEquals(dataClienteNaNegociacao([entrada('sábado'), saida('Vou conferir', 'humano'), entrada('3x')], H), null));
Deno.test('data inventada na saída não é prova', () => assertEquals(dataClienteNaNegociacao([saida('Você pagará sábado'), entrada('3x')], H), null));
Deno.test('nova campanha e acordo fechado não reaproveitam data', () => {
  assertEquals(dataClienteNaNegociacao([entrada('sábado'), { ...saida('Oferta'), template_nome: 'campanha' }, entrada('3x')], H), null);
  assertEquals(dataClienteNaNegociacao([entrada('sábado'), saida('Seu acordo foi formalizado'), entrada('3x')], H), null);
});
Deno.test('pagamento informado e recusa cancelam a data anterior', () => {
  for (const texto of ['Paguei ontem', 'Não consigo', 'Só mês que vem']) assertEquals(dataClienteNaNegociacao([entrada('sábado'), saida('Qual opção?'), entrada(texto)], H), null);
});
Deno.test('data de ontem não entra na negociação de hoje', () => assertEquals(dataClienteNaNegociacao([{ ...entrada('sexta'), criado_em: '2026-12-15T20:00:00Z' }, saida('Qual opção?')], H), null));
Deno.test('nova data exige novo resumo, não fecha pelo sim anterior', () => assertEquals(decidirNegociacaoData(['Sim', 'dia 20'], H, '3x', 'confirmar_entrada', '2026-12-19', 'UME', '2026-12-19').acao, 'confirmar'));
Deno.test('Sim com resumo válido formaliza a data 18 e devolve PIX', async () => {
  const r = decidirNegociacaoData(['Sim'], H, '9x', 'confirmar_entrada', '2026-12-18', 'Odres Cred');
  const chamadas: string[] = [];
  const fechado = await fecharNegociacaoAutorizada(true, async () => {
    assertEquals(r.acao, 'fechar'); chamadas.push(`fechar:${r.data}`);
    return { ok: true, pixCode: 'PIX_SIMULADO' };
  });
  assertEquals(chamadas, ['fechar:2026-12-18']);
  assertEquals(fechado.resultado?.pixCode, 'PIX_SIMULADO'); assertEquals(fechado.mensagem, '');
});
Deno.test('identidade bloqueada não chama financeiro nem envia aviso', async () => {
  let chamadas = 0;
  const r = await fecharNegociacaoAutorizada(false, async () => { chamadas++; return { ok: true }; });
  assertEquals(chamadas, 0); assertEquals(r.resultado, null); assertEquals(r.mensagem, '');
});
Deno.test('recusa e falha inconclusiva silenciam sem repetir POST', async () => {
  for (const falha of [false, true]) {
    let chamadas = 0;
    const r = await fecharNegociacaoAutorizada(true, async () => { chamadas++; if (falha) throw new Error('timeout'); return { ok: false, motivo: 'ume_fechamento' }; });
    assertEquals(chamadas, 1); assertEquals(r.mensagem, '');
  }
});
// ===== Conversa do Victor (16/12/2026): nunca repetir, responder à dúvida, fechar no primeiro aceite =====
import { aceiteNegociacao, assuntoNegociacao, escolhaComEvidencia, lembretePendencia, pedidoOpcoes, recusaNegociacao } from './negociacao-data.ts';
import { textoRepetido } from '../_shared/iago-anti-repeticao.ts';
import { assert, assertFalse, assertNotEquals } from 'jsr:@std/assert';
const d18 = (textos: string[], etapa: string, pendente: string | null) => decidirNegociacaoData(textos, H, '18x', etapa, pendente, 'Odres Cred');

Deno.test('Victor: pedir as opções com o máximo de parcelas não é escolher 18x', () => {
  const t = 'Quero ver as opções de pagamento do aparelho para desbloqueá-lo o máximo de parcelas com valor mínimo';
  assert(pedidoOpcoes(t));
  assertFalse(escolhaComEvidencia('18x', [t]));
  assert(escolhaComEvidencia('9x', ['9']));
  assert(escolhaComEvidencia('à vista', ['prefiro a vista']));
  assertFalse(pedidoOpcoes('Quero em 10x'));
});
Deno.test('Victor: pergunta sobre parcela menor é outro assunto, não recusa nem data', () => {
  const p1 = 'O máximo de parcelas são 18 não teria opção para a parcela ficar com o preço menor porque eu já perdi r$ 700 pagando parcelas com aparelho quebrado e vieram me devolver o aparelho em outubro depois de 4 meses';
  const p2 = 'O valor da parcela em 18 vezes é de r$ 110 não poderia ser com o número maior de parcelas e reduzir o valor mensal';
  assertEquals(assuntoNegociacao([p1], H), 'outro');
  assertEquals(assuntoNegociacao([p2], H), 'outro');
  assertFalse(recusaNegociacao(p1));
});
Deno.test('Victor: "Sim eu confirmo e desbloqueio em quanto tempo" fecha na primeira vez', () => {
  const r = d18(['Sim eu confirmo e desbloqueio em quanto tempo'], 'confirmar_entrada', '2026-12-17');
  assertEquals(r.acao, 'fechar');
  assertEquals(r.data, '2026-12-17');
});
Deno.test('confirmações em linguagem comum', () => {
  for (const t of ['Sim confirmado', 'Confirmo', 'confirmado', 'Pode fechar sim', 'Isso mesmo', 'ok', 'Sim, confirmo dia 17']) {
    assertEquals(d18([t], 'confirmar_entrada', '2026-12-17').acao, 'fechar', t);
  }
});
Deno.test('negação ou condição nunca fecha', () => {
  for (const t of ['Sim, mas só se baixar a parcela', 'Só se for em 24x', 'Não confirmo', 'sim mas quanto fica?', 'talvez']) {
    assertFalse(aceiteNegociacao(t), t);
    assertNotEquals(d18([t], 'confirmar_entrada', '2026-12-17').acao, 'fechar', t);
  }
});
Deno.test('aviso de ligação permitida não entra no turno nem gera nova pergunta', () => {
  const turno = entradasTurnoPix([{ direcao: 'saida', conteudo: 'Confirma?' }, { direcao: 'entrada', conteudo: '📞 Cliente permitiu ligações' }], '📞 Cliente permitiu ligações');
  assertEquals(turno, []);
  const comAceite = entradasTurnoPix([{ direcao: 'saida', conteudo: 'Confirma?' }, { direcao: 'entrada', conteudo: 'Sim confirmado' }, { direcao: 'entrada', conteudo: '📞 Cliente permitiu ligações' }], '📞 Cliente permitiu ligações');
  assertEquals(d18(comAceite, 'confirmar_entrada', '2026-12-17').acao, 'fechar');
});
Deno.test('data nova continua pedindo confirmação, sem fechar sozinha', () => {
  assertEquals(assuntoNegociacao(['Amanhã eu consigo pagar a primeira parcela de r$ 110'], H), 'data');
  const r = d18(['Amanhã eu consigo pagar a primeira parcela de r$ 110'], 'aguardando_data', null);
  assertEquals(r.acao, 'confirmar');
  assertEquals(r.data, '2026-12-17');
});
Deno.test('lembrete do ponto pendente usa outras palavras e sai uma única vez', () => {
  const resumo = d18(['amanhã'], 'aguardando_data', null).mensagem;
  const lembrete = lembretePendencia('confirmar_entrada', '18x', '2026-12-17', H);
  assert(lembrete.includes('17/12/2026'));
  assertFalse(textoRepetido(lembrete, [{ conteudo: resumo }]));
  assert(textoRepetido(lembrete, [{ conteudo: lembrete }]));
  assertEquals(lembretePendencia('conversando', '18x', null, H), '');
});
