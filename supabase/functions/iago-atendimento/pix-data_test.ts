import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { credorPixData, pedidoPixData, decidirPixData, dataPix, executarPixData } from './pix-data.ts';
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
Deno.test('PIX data: Rodrigo é autorizado só no fluxo de pagamento, IAGO permanece', () => {
  const args = { tags: ['Atendente: RODRIGO RIBEIRO DE SOUZA'], nomeIago: 'IAGO' };
  assertEquals(iagoPodeResponder(args), false);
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
