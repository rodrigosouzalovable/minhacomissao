import { assertEquals } from 'jsr:@std/assert';
import { efetivarAcordoIago } from './iago-acordo-auto.ts';
import { umeApi } from './ume-api.ts';

Deno.test('acordo confirmado usa centavos exatos, salva e emite a primeira cobrança uma única vez', async () => {
  const originais = { simular: umeApi.simularRenegociacao, fechar: umeApi.fecharAcordo, boleto: umeApi.gerarBoletoAcordo };
  const chamadas: string[] = [];
  const registros: Record<string, any[]> = {};
  const pagamentos = Array.from({ length: 10 }, (_, i) => ({ number: i + 1, paymentId: `p${i + 1}` }));
  const dados: Record<string, unknown> = {
    acordos: [], ume_carteira_clientes: { borrower_id: 'cliente', carteira: '217490215', nome: 'DIOGENES' },
    ume_carteira_parcelas: [{ installment_id: 'original', vencimento: '2026-01-01', valor: 1051.75 }],
    ume_consultas_cache: { payload: { encontrado: true, valorSemJuros: 1052 }, atualizado_em: new Date().toISOString() },
    meta_instance_parceiros: [], admin_notificacoes_config: null,
  };
  function consulta(tabela: string, escrita = false): any {
    const q: any = {};
    for (const method of ['select','eq','in','order','limit','is','not','gte']) q[method] = () => q;
    q.insert = (rows: any) => { if (tabela === 'ume_boleto_log' && !['iago','atendente'].includes(rows.origem)) throw new Error('origem inválida'); (registros[tabela] ||= []).push(rows); return consulta(tabela, true); };
    const resposta = () => ({ data: escrita && tabela === 'acordos' ? { id: 'acordo-teste' } : dados[tabela] ?? null, error: null });
    q.maybeSingle = q.single = async () => resposta();
    q.then = (resolve: any, reject: any) => Promise.resolve(resposta()).then(resolve,reject);
    return q;
  }
  const db = { from: (tabela: string) => consulta(tabela) };
  umeApi.simularRenegociacao = async () => { chamadas.push('simular'); return { ok: true, status: 200, data: { totalDebt: 3000 } }; };
  umeApi.fecharAcordo = async (_alvo: any, corpo: any) => {
    chamadas.push('fechar');
    assertEquals(corpo.numberOfPayments, 10);
    assertEquals(corpo.firstPaymentDueDate, '2027-01-07');
    assertEquals(corpo.monetaryDiscount, 1843.07);
    return { ok: true, status: 200, data: { renegotiationId: 'r1', payments: pagamentos } };
  };
  umeApi.gerarBoletoAcordo = async (_alvo: any, borrower: string, renegotiation: string, ids: any, data: string) => {
    chamadas.push('boleto');
    assertEquals([borrower,renegotiation,ids,data], ['cliente','r1',['p1'],'2027-01-07']);
    return { ok: true, status: 200, data: { invoiceUrl: 'https://example.test/primeira', pixCode: 'codigo-simulado' } };
  };
  try {
    let confirmacoes = 0;
    const r = await efetivarAcordoIago(db, { cpf: '07767184447', escolha: '10x', vencimento: '2027-01-07', hoje: '2027-01-02',
      telefone: '5581993811393', instanciaId: null, totalEsperado: 1156.93, confirmacaoAtual: async () => { confirmacoes++; return true; } });
    assertEquals(r.ok, true);
    assertEquals(r.ok && [r.total,r.acordoId,r.pixCode,r.invoiceUrl], [1156.93,'acordo-teste','codigo-simulado','https://example.test/primeira']);
    assertEquals(chamadas,['simular','fechar','boleto']);
    assertEquals(confirmacoes, 2);
    assertEquals(registros.acordos.length,1);
    assertEquals(registros.ume_boleto_log[0].origem, 'iago');
    assertEquals(registros.acordos[0].boleto_enviado,false);
    assertEquals(registros.pagamentos[0].map((p: any) => p.ume_payment_id), pagamentos.map(p => p.paymentId));
    assertEquals(registros.pagamentos[0][0].data_prevista,'2027-01-07');
  } finally {
    umeApi.simularRenegociacao = originais.simular;
    umeApi.fecharAcordo = originais.fechar;
    umeApi.gerarBoletoAcordo = originais.boleto;
  }
});