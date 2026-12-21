import { assertEquals, assertStringIncludes } from 'jsr:@std/assert';
import { avisarFalhaPagamentoIago, erroEntregaPagamento, enviarPagamentoComprovado, motivoPagamentoSeguro, TIPO_FALHA_IAGO } from './iago-falha-pagamento.ts';
const contato = { id: 'c1', user_id: 'ee649720-b8ce-47a2-859e-100a3a9ae6bb', folder_id: null, nome: 'Cliente Teste', cpf: '12345678900', telefone: '5511999999999' };
function banco(ativo = true) {
  const q: any = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: { tipos_permitidos: ativo ? [TIPO_FALHA_IAGO] : [] } }) };
  return { from: () => q };
}
Deno.test('aviso usa fila própria, detalhes e chave estável sem repetir por fase', async () => {
  const alertas: any[] = [];
  const notificar: any = async (_db: any, p: any) => { alertas.push(p); return { success: true }; };
  for (const motivo of ['boleto_nao_emitido', 'envio_nao_realizado']) await avisarFalhaPagamentoIago(banco(), { contato, hoje: '2026-12-21', motivo, escolha: '18x', data: '2026-12-21', acordoId: 'a1' }, notificar);
  assertEquals(alertas.length, 2);
  assertEquals(alertas[0].chaveIdempotencia, alertas[1].chaveIdempotencia);
  assertEquals(alertas[0].tipo, TIPO_FALHA_IAGO);
  assertStringIncludes(alertas[0].mensagem, 'NÃO criar outro acordo');
  assertStringIncludes(alertas[0].mensagem, '18x');
  assertStringIncludes(alertas[0].mensagem, contato.telefone);
});
Deno.test('parceiros, caixas próprias de parceiros e opção desligada não notificam', async () => {
  let n = 0; const notificar: any = async () => { n++; };
  for (const c of [{ ...contato, user_id: 'parceiro' }, { ...contato, folder_id: 'caixa-parceiro' }]) await avisarFalhaPagamentoIago(banco(), { contato: c, hoje: '2026-12-21', motivo: '422' }, notificar);
  await avisarFalhaPagamentoIago(banco(false), { contato, hoje: '2026-12-21', motivo: '422' }, notificar);
  assertEquals(n, 0);
});
Deno.test('sem confirmação do WhatsApp jamais registra entrega', () => {
  for (const r of [{}, { repetida: true }, { erro: 'falhou' }, { destinatarioInvalido: true }]) assertEquals(!!erroEntregaPagamento(r), true);
  assertEquals(erroEntregaPagamento({ mensagemId: 'm1' }), null);
});
Deno.test('erro arbitrário não vaza dados técnicos ou segredos no aviso', () => {
  assertEquals(motivoPagamentoSeguro('secret_token=privado'), 'A operação ficou inconclusiva; conferir antes de emitir ou criar novamente.');
});
Deno.test('exceção do WhatsApp vira entrega pendente e aciona o mesmo aviso sem repetir envio', async () => {
  let envios = 0; let avisos = 0;
  const envio = await enviarPagamentoComprovado(async () => { envios++; throw new Error('provider failure'); });
  const erro = erroEntregaPagamento(envio);
  assertEquals(!!erro, true);
  if (erro) await avisarFalhaPagamentoIago(banco(), { contato, hoje: '2026-12-21', motivo: erro, acordoId: 'a1' }, (async () => { avisos++; return { success: true }; }) as any);
  assertEquals(envios, 1);
  assertEquals(avisos, 1);
  assertEquals(envio.mensagemId, null);
});