import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { credorPixData, pedidoPixData, decidirPixData, decidirPixTurno, entradasTurnoPix, dataPix, executarPixData, ehBotaoPixLembrete, respostaLembreteImediata } from './pix-data.ts';
import { iagoPodeResponder } from '../_shared/iago-pode-responder.ts';
const hoje = '2026-12-16';
for (const pedido of ['QUERO O BOLETO', 'SIM ENVIAR PIX AGORA', 'Sim, enviar PIX agora', 'me manda o pix', 'pode enviar o boleto?', 'pix']) {
  Deno.test(`PIX data: ${pedido} pergunta antes de emitir`, () => {
    assertEquals(pedidoPixData(pedido), true);
    assertEquals(decidirPixData(pedido, null, hoje).acao, 'perguntar');
  });
}
Deno.test('PIX data: sim emite hoje sem deslocar para dia útil', () => {
  assertEquals(decidirPixData('sim', 'hoje', hoje), { acao: 'emitir', data: hoje });
  assertEquals(decidirPixData('sim', 'hoje', '2026-12-20'), { acao: 'emitir', data: '2026-12-20' });
});
Deno.test('PIX data: não pergunta qual dia, não emite', () => {
  const r = decidirPixData('não consigo', 'hoje', hoje);
  assertEquals(r.acao, 'perguntar');
  if (r.acao === 'perguntar') assertEquals(r.etapa, 'data');
});
for (const [texto, data] of [['amanhã', '2026-12-17'], ['depois de amanhã', '2026-12-18'], ['sexta-feira', '2026-12-18'], ['dia 20', '2026-12-20'], ['20/12/2026', '2026-12-20'], ['2027-01-05', '2027-01-05'], ['hoje não, só amanhã', '2026-12-17']]) {
  Deno.test(`PIX data: ${texto} usa data escolhida`, () => assertEquals(decidirPixData(texto, 'data', hoje), { acao: 'emitir', data }));
}
Deno.test('PIX data: datas passadas, inválidas e vagas não emitem', () => {
  for (const t of ['15/12/2026', '31/02/2027', 'mês que vem', 'não sei', 'sim']) assertEquals(decidirPixData(t, 'data', hoje).acao, 'perguntar');
  assertEquals(dataPix('dia 31', '2026-04-16'), null);
});
Deno.test('PIX data: UME/Odres somente; outras carteiras ficam fora', () => {
  assertEquals(credorPixData('UME'), true); assertEquals(credorPixData('Odres Cred'), true);
  assertEquals(credorPixData('Novo Mundo'), false); assertEquals(credorPixData(''), false);
});
Deno.test('PIX data: pagamento feito e textos automáticos não iniciam', () => {
  for (const t of ['já paguei o pix', 'não quero boleto', 'segue comprovante do pix', 'resposta automática: pode enviar pix']) assertEquals(pedidoPixData(t), false);
});
Deno.test('PIX data: Rodrigo é autorizado para atendimento completo, IAGO permanece', () => {
  const args = { tags: ['Atendente: RODRIGO RIBEIRO DE SOUZA'], nomeIago: 'IAGO' };
  assertEquals(iagoPodeResponder(args), true);
  assertEquals(iagoPodeResponder({ ...args, permitirRodrigoPix: true }), true);
  assertEquals(iagoPodeResponder({ ...args, tags: ['Atendente: outro operador'], permitirRodrigoPix: true }), false);
  assertEquals(iagoPodeResponder({ tags: ['Atendente: IAGO'], nomeIago: 'IAGO' }), true);
});
Deno.test('PIX data: operador recente continua protegido nas duas etiquetas', () => {
  const agora = Date.parse(`${hoje}T15:00:00Z`);
  for (const nome of ['IAGO', 'RODRIGO RIBEIRO DE SOUZA']) assertEquals(iagoPodeResponder({ tags: [`Atendente: ${nome}`], nomeIago: 'IAGO', permitirRodrigoPix: true, ultimaHumanaEm: new Date(agora - 60_000).toISOString(), agora }), false);
});
Deno.test('PIX data: conversa completa não emite antes da data e envia o resultado da API', async () => {
  let etapa: any = null; const datas: string[] = [], mensagens: string[] = [];
  const deps = { salvar: async (e: any) => { etapa = e; }, enviar: async (s: string) => { mensagens.push(s); }, emitir: async (d: string) => { datas.push(d); return `PIX atualizado 20/12 R$ 185,00 código REAL-DA-API`; } };
  for (const texto of ['QUERO O BOLETO', 'não consigo', 'dia 20']) await executarPixData(decidirPixData(texto, etapa, hoje), deps);
  assertEquals(datas, ['2026-12-20']); assertEquals(etapa, null);
  assertEquals(mensagens.length, 3); assertEquals(mensagens[2], 'PIX atualizado 20/12 R$ 185,00 código REAL-DA-API');
});
Deno.test('PIX data: falha de emissão não envia nem encerra diálogo, não tenta novamente', async () => {
  let envios = 0, chamadas = 0, salvos = 0;
  await assertRejects(() => executarPixData({ acao: 'emitir', data: hoje }, {
    salvar: async () => { salvos++; }, enviar: async () => { envios++; }, emitir: async () => { chamadas++; throw new Error('502'); },
  }));
  assertEquals([envios, chamadas, salvos], [0, 1, 0]);
});
Deno.test('PIX data: falha no envio não marca PIX enviado', async () => {
  let salvos = 0;
  await assertRejects(() => executarPixData({ acao: 'emitir', data: hoje }, {
    salvar: async () => { salvos++; }, enviar: async () => { throw new Error('Meta recusou'); }, emitir: async () => 'PIX',
  })); assertEquals(salvos, 0);
});

Deno.test('PIX turno: data antes do botão do print emite sexta 18/12 sem perguntar hoje', () => {
  assertEquals(decidirPixTurno(['Bom dia vou o pagamento sexta feira', 'QUERO O BOLETO'], null, hoje), { acao: 'emitir', data: '2026-12-18' });
});
Deno.test('PIX turno: pedido antes da data também emite', () => {
  assertEquals(decidirPixTurno(['QUERO O BOLETO', 'sexta-feira'], null, hoje), { acao: 'emitir', data: '2026-12-18' });
});
Deno.test('PIX turno: três respostas e negativa de hoje não apagam sexta', () => {
  assertEquals(decidirPixTurno(['QUERO O BOLETO', 'não consigo hoje', 'sexta-feira'], null, hoje), { acao: 'emitir', data: '2026-12-18' });
  assertEquals(decidirPixTurno(['QUERO O BOLETO', 'hoje não, só sexta'], null, hoje), { acao: 'emitir', data: '2026-12-18' });
});
Deno.test('PIX turno: última data explícita corrige a anterior', () => {
  assertEquals(decidirPixTurno(['QUERO O BOLETO', 'sexta-feira', 'melhor segunda'], null, hoje), { acao: 'emitir', data: '2026-12-21' });
});
Deno.test('PIX turno: pedido novo após recusa volta a permitir emissão', () => {
  assertEquals(decidirPixTurno(['não quero boleto', 'QUERO O BOLETO', 'sexta-feira'], null, hoje), { acao: 'emitir', data: '2026-12-18' });
  assertEquals(decidirPixTurno(['QUERO O BOLETO', 'sexta-feira', 'não quero boleto'], null, hoje).acao, 'perguntar');
});
Deno.test('PIX turno: botão sozinho continua sem confirmar hoje', () => {
  assertEquals(decidirPixTurno(['QUERO O BOLETO'], null, hoje).acao, 'perguntar');
});
Deno.test('PIX turno: data passada pede nova data e inválida não emite', () => {
  const passada = decidirPixTurno(['QUERO O BOLETO', '15/12/2026'], null, hoje);
  assertEquals(passada.acao, 'perguntar');
  if (passada.acao === 'perguntar') assertEquals(passada.etapa, 'data');
  assertEquals(decidirPixTurno(['QUERO O BOLETO', '31/02/2027'], null, hoje).acao, 'perguntar');
});
Deno.test('PIX turno: sexta na virada do ano vira 01/01/2027', () => {
  assertEquals(decidirPixTurno(['QUERO O BOLETO', 'sexta-feira'], null, '2026-12-31'), { acao: 'emitir', data: '2027-01-01' });
});
Deno.test('PIX turno: mensagens antes da última saída não influenciam a data', () => {
  const agora = Date.parse('2026-12-16T15:00:00Z');
  const entradas = entradasTurnoPix([
    { direcao: 'entrada', conteudo: 'quero boleto para dia 20', criado_em: '2026-12-15T14:00:00Z' },
    { direcao: 'saida', conteudo: 'Como posso ajudar?', criado_em: '2026-12-15T14:01:00Z' },
    { direcao: 'entrada', conteudo: 'QUERO O BOLETO', criado_em: '2026-12-16T14:25:00Z' },
  ], 'QUERO O BOLETO', agora);
  assertEquals(entradas, ['QUERO O BOLETO']);
  assertEquals(decidirPixTurno(entradas, null, hoje).acao, 'perguntar');
});
Deno.test('PIX turno: sem saída anterior usa somente 24h e inclui webhook não persistido', () => {
  const agora = Date.parse('2026-12-16T15:00:00Z');
  const entradas = entradasTurnoPix([
    { direcao: 'entrada', conteudo: 'quero boleto para dia 20', criado_em: '2026-12-15T14:59:59Z' },
    { direcao: 'entrada', transcricao: 'vou pagar sexta-feira', conteudo: '[áudio]', criado_em: '2026-12-16T14:25:00Z' },
  ], 'QUERO O BOLETO', agora);
  assertEquals(entradas, ['vou pagar sexta-feira', 'QUERO O BOLETO']);
  assertEquals(decidirPixTurno(entradas, null, hoje), { acao: 'emitir', data: '2026-12-18' });
});

Deno.test('PIX lembrete: somente os botões exatos permitem emissão direta', () => {
  for (const botao of ['QUERO O BOLETO', 'quero o boleto!', 'ENVIAR PIX AGORA', 'SIM ENVIAR PIX AGORA', 'Sim, enviar PIX agora']) {
    assertEquals(ehBotaoPixLembrete(botao), true);
    assertEquals(decidirPixTurno([botao], null, hoje, { emissaoDireta: true }), { acao: 'emitir', data: hoje });
  }
  for (const texto of ['me manda o PIX', 'quero o boleto para sexta', 'não quero boleto', 'já tenho o boleto']) {
    assertEquals(ehBotaoPixLembrete(texto), false);
  }
});

Deno.test('PIX lembrete: exige template de lembrete como última saída', () => {
  const entrada = { direcao: 'entrada', conteudo: 'QUERO O BOLETO', criado_em: '2026-12-17T13:00:00Z' };
  const lembrete = { direcao: 'saida', conteudo: 'Seu boleto vence em 10/12/2026', template_nome: 'novo_lembrete_envio_boleto_variavel', criado_em: '2026-12-17T12:59:00Z' };
  assertEquals(respostaLembreteImediata([lembrete, entrada], 'QUERO O BOLETO'), true);
  assertEquals(respostaLembreteImediata([{ ...lembrete, template_nome: 'nova_parcela_vencida_2' }, entrada], 'QUERO O BOLETO'), true);
  assertEquals(respostaLembreteImediata([{ ...lembrete, template_nome: 'odres_portal_de_negociacao' }, entrada], 'QUERO O BOLETO'), false);
  assertEquals(respostaLembreteImediata([lembrete, { direcao: 'saida', conteudo: 'Você consegue pagar hoje?', template_nome: null }, entrada], 'QUERO O BOLETO'), false);
  assertEquals(respostaLembreteImediata([lembrete, entrada], 'me manda o PIX'), false);
});

Deno.test('PIX lembrete: data explícita válida continua prevalecendo sobre hoje', () => {
  assertEquals(decidirPixTurno(['vou pagar sexta-feira', 'QUERO O BOLETO'], null, hoje, { emissaoDireta: true }), { acao: 'emitir', data: '2026-12-18' });
  const passada = decidirPixTurno(['15/12/2026', 'QUERO O BOLETO'], null, hoje, { emissaoDireta: true });
  assertEquals(passada.acao, 'perguntar');
  if (passada.acao === 'perguntar') assertEquals(passada.etapa, 'data');
});

Deno.test('PIX lembrete: pagamento informado e recusa posterior não emitem', () => {
  assertEquals(decidirPixTurno(['já paguei', 'QUERO O BOLETO'], null, hoje, { emissaoDireta: true }), { acao: 'encerrar', motivo: 'pagamento_informado' });
  assertEquals(decidirPixTurno(['QUERO O BOLETO', 'não quero boleto'], null, hoje, { emissaoDireta: true }).acao, 'perguntar');
});

Deno.test('PIX lembrete: emite uma vez e envia somente a cobrança, sem pergunta', async () => {
  const datas: string[] = [], mensagens: string[] = [];
  let etapa: any = null;
  const decisao = decidirPixTurno(['QUERO O BOLETO'], null, hoje, { emissaoDireta: true });
  await executarPixData(decisao, {
    salvar: async (e: any) => { etapa = e; },
    emitir: async (data: string) => { datas.push(data); return 'PIX atualizado com código REAL-DA-API'; },
    enviar: async (texto: string) => { mensagens.push(texto); },
  });
  assertEquals(datas, [hoje]);
  assertEquals(mensagens, ['PIX atualizado com código REAL-DA-API']);
  assertEquals(etapa, null);
});
