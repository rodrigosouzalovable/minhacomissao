import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { contextoRepescagemAtual, dataPermitidaRepescagem, limiteRepescagem, diaPedidoRepescagem, recuperarPedidoRepescagem, extrairDataRepescagem, executarAlteracaoRepescagem, PERGUNTA_DATA_REPESCAGEM } from './repescagem-data.ts';

Deno.test('Repescagem: 02/01 permite 07/01 inclusive, não 08/01 ou 09/01', () => {
  assertEquals(limiteRepescagem('2027-01-02'), '2027-01-07');
  for (const [data, esperado] of [['2027-01-02', true], ['2027-01-07', true], ['2027-01-08', false], ['2027-01-09', false]] as const) {
    assertEquals(dataPermitidaRepescagem(data, '2027-01-02', '2027-01-02'), esperado);
  }
});
Deno.test('Repescagem: resposta no dia seguinte não renova os cinco dias', () => {
  assertEquals(dataPermitidaRepescagem('2027-01-07', '2027-01-03', '2027-01-02'), true);
  assertEquals(dataPermitidaRepescagem('2027-01-08', '2027-01-03', '2027-01-02'), false);
  assertEquals(dataPermitidaRepescagem('2027-01-09', '2027-01-08', '2027-01-02'), false);
});
Deno.test('Repescagem: dias corridos incluem fim de semana e virada de mês/ano', () => {
  assertEquals(limiteRepescagem('2026-12-29'), '2027-01-03');
  assertEquals(limiteRepescagem('2027-01-29'), '2027-02-03');
  assertEquals(limiteRepescagem('2028-02-27'), '2028-03-03');
});
Deno.test('Repescagem: dia do pedido é Brasília, não UTC', () => {
  assertEquals(diaPedidoRepescagem('2027-01-03T01:59:00Z'), '2027-01-02');
  assertEquals(diaPedidoRepescagem('2027-01-03T03:00:00Z'), '2027-01-03');
  assertEquals(diaPedidoRepescagem('inválido'), null);
});
Deno.test('Repescagem: não aceita data passada, inexistente ou pedido desconhecido/futuro', () => {
  assertEquals(dataPermitidaRepescagem('2027-01-01', '2027-01-02', '2027-01-02'), false);
  assertEquals(dataPermitidaRepescagem('2027-02-30', '2027-02-27', '2027-02-27'), false);
  assertEquals(dataPermitidaRepescagem('2027-01-07', '2027-01-02', null), false);
  assertEquals(dataPermitidaRepescagem('2027-01-07', '2027-01-02', '2027-01-03'), false);
  assertEquals(extrairDataRepescagem('31/02/2027', '2027-01-02'), null);
  assertEquals(extrairDataRepescagem('07.01.2027', '2027-01-02'), '2027-01-07');
  assertEquals(extrairDataRepescagem('2027-01-07', '2027-01-02'), '2027-01-07');
  assertEquals(extrairDataRepescagem('dia 7', '2027-01-02'), '2027-01-07');
});
const historico = [
  { direcao: 'entrada', conteudo: 'ALTERAR DATA', criado_em: '2026-12-20T15:00:00Z' },
  { direcao: 'saida', template_nome: 'nova_parcela_vencida_2', criado_em: '2027-01-02T12:00:00Z' },
  { direcao: 'entrada', conteudo: 'ALTERAR DATA', criado_em: '2027-01-02T13:00:00Z' },
  { direcao: 'saida', conteudo: PERGUNTA_DATA_REPESCAGEM, criado_em: '2027-01-02T13:00:01Z' },
  { direcao: 'entrada', conteudo: 'ALTERAR DATA', criado_em: '2027-01-03T13:00:00Z' },
];
Deno.test('Repescagem: legado recupera primeiro pedido, sem renovar por clique repetido', () => {
  assertEquals(recuperarPedidoRepescagem({}, historico, '2027-01-03'), '2027-01-02');
  assertEquals(recuperarPedidoRepescagem({ repescagem_pedido_em: '2027-01-02' }, historico, '2027-01-03'), '2027-01-02');
  assertEquals(recuperarPedidoRepescagem({}, historico.slice(3), '2027-01-03'), null);
  assertEquals(recuperarPedidoRepescagem({}, [{ direcao: 'entrada', conteudo: '07/01/2027' }], '2027-01-03'), null);
});
Deno.test('Repescagem: data rejeitada não chama emissão nem envia/grava', async () => {
  let emissoes = 0, envios = 0;
  const deps = { emitir: async () => { emissoes++; return { vencimento: '2027-01-09' }; }, enviarSalvar: async () => { envios++; } };
  assertEquals(await executarAlteracaoRepescagem('2027-01-09', '2027-01-02', '2027-01-02', deps), false);
  assertEquals([emissoes, envios], [0, 0]);
});
Deno.test('Repescagem: vencimento oficial fora do prazo não envia nem grava', async () => {
  let emissoes = 0, envios = 0;
  const deps = { emitir: async () => { emissoes++; return { vencimento: '2027-01-08' }; }, enviarSalvar: async () => { envios++; } };
  assertEquals(await executarAlteracaoRepescagem('2027-01-07', '2027-01-02', '2027-01-02', deps), false);
  assertEquals([emissoes, envios], [1, 0]);
});
Deno.test('Repescagem: data permitida emite e envia/grava uma vez', async () => {
  const passos: string[] = [];
  assertEquals(await executarAlteracaoRepescagem('2027-01-07', '2027-01-03', '2027-01-02', {
    emitir: async data => { passos.push(`emitir:${data}`); return { vencimento: data }; },
    enviarSalvar: async () => { passos.push('enviar/salvar'); },
  }), true);
  assertEquals(passos, ['emitir:2027-01-07', 'enviar/salvar']);
});
Deno.test('Repescagem: emissão recusada não envia nem grava', async () => {
  let envios = 0;
  assertEquals(await executarAlteracaoRepescagem('2027-01-07', '2027-01-02', '2027-01-02', {
    emitir: async () => null, enviarSalvar: async () => { envios++; },
  }), false);
  assertEquals(envios, 0);
});

Deno.test('Repescagem: novo lembrete não herda prazo e espera do mês anterior', () => {
  const mensagens = [
    { id: 'novo', direcao: 'saida', template_nome: 'nova_parcela_vencida_2', criado_em: '2027-02-02T12:00:00Z' },
    { direcao: 'entrada', conteudo: 'ALTERAR DATA', criado_em: '2027-02-02T13:00:00Z' },
  ];
  const anterior = { repescagem_pedido_em: '2027-01-02', repescagem_aguardando_data: true, repescagem_confirmar_novo_pedido: true, repescagem_template_id: 'antigo' };
  const atual = contextoRepescagemAtual(anterior, mensagens);
  assertEquals(atual.repescagem_aguardando_data, false);
  assertEquals(atual.repescagem_confirmar_novo_pedido, false);
  assertEquals(atual.repescagem_template_id, 'novo');
  assertEquals(recuperarPedidoRepescagem(anterior, mensagens, '2027-02-02'), '2027-02-02');
  assertEquals(dataPermitidaRepescagem('2027-02-07', '2027-02-02', recuperarPedidoRepescagem(anterior, mensagens, '2027-02-02')), true);
});
Deno.test('Repescagem: mesmo lembrete mantém prazo apesar de resposta posterior', () => {
  const ctx = { repescagem_pedido_em: '2027-01-02', repescagem_aguardando_data: true, repescagem_template_id: 'mesmo' };
  const msgs = [{ id: 'mesmo', direcao: 'saida', template_nome: 'nova_parcela_vencida_2', criado_em: '2027-01-02T12:00:00Z' }];
  assertEquals(contextoRepescagemAtual(ctx, msgs), ctx);
  assertEquals(recuperarPedidoRepescagem(ctx, msgs, '2027-01-03'), '2027-01-02');
});
Deno.test('Repescagem: novo lembrete no mesmo dia reinicia ciclo pelo identificador', () => {
  const ctx = { repescagem_pedido_em: '2027-01-02', repescagem_aguardando_data: true, repescagem_template_id: 'anterior' };
  const msgs = [{ id: 'novo', direcao: 'saida', template_nome: 'nova_parcela_vencida_2', criado_em: '2027-01-02T17:00:00Z' }];
  assertEquals(contextoRepescagemAtual(ctx, msgs).repescagem_pedido_em, null);
  assertEquals(contextoRepescagemAtual(ctx, msgs).repescagem_aguardando_data, false);
});
