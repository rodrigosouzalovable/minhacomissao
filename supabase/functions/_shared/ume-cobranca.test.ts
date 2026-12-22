import { assert, assertEquals } from 'jsr:@std/assert';
import { corpoReneg, normalizarBoletoUme, umeApi } from './ume-api.ts';
import { gerarBoletoCpf, pagamentoRenegociacao, vencimentoParaCobranca } from './ume-cobranca.ts';
import { respostaErroCobrancaUme } from './ume-erros.ts';

Deno.test('normaliza a cobrança nova com PIX, boleto e identificadores', () => {
  const b = normalizarBoletoUme({
    invoiceId: '900', amount: 123.45, dueDate: '2026-12-20', url: 'https://boletos.ume.com.br/i/abc',
    paymentMethods: [{ type: 'BANK_SLIP', code: '001234' }, { type: 'PIX', code: 'pix-copia-e-cola' }],
  }, '2026-12-19');
  assertEquals(b.id, '900');
  assertEquals(b.invoiceTotalValue, 123.45);
  assertEquals(b.invoiceDueDate, '2026-12-20');
  assertEquals(b.invoiceUrl, 'https://boletos.ume.com.br/i/abc');
  assertEquals(b.pixCode, 'pix-copia-e-cola');
  assertEquals(b.barcode, '001234');
});

Deno.test('acordo novo usa os campos da external-integrations e juros em fração', () => {
  const b = corpoReneg({ borrowerId: '123', installmentsIds: [1, '2'], monetaryDiscount: 50, firstPaymentDueDate: '2026-12-20', numberOfPayments: 10, interestRate: 2 });
  assertEquals(b, {
    customerId: '123', installmentIds: ['1', '2'], discountAmount: 50,
    firstPaymentDueDate: '2026-12-20', numberOfPayments: 10, monthlyInterestRate: 0.02,
  });
  assert(!('generatedAt' in b));
  assert(!('borrowerId' in b));
});

Deno.test('conta Amaral usa o formato v2 sem campos da API legada', () => {
  const b = corpoReneg({ borrowerId: '123', installmentsIds: [1], monetaryDiscount: 0, firstPaymentDueDate: '2026-12-20', numberOfPayments: 1, interestRate: 0 }) as any;
  assertEquals(b.customerId, '123');
  assertEquals(b.installmentIds, ['1']);
  assert(!('borrowerId' in b));
  assert(!('generatedAt' in b));
});

Deno.test('cada parcela usa somente seu próprio paymentId', () => {
  const data = { payments: [
    { number: 1, paymentId: 'p1' }, { number: 2, paymentId: 'p2' }, { number: 3, paymentId: 'p3' },
  ] };
  assertEquals(pagamentoRenegociacao(data, 1)?.paymentId, 'p1');
  assertEquals(pagamentoRenegociacao(data, 2)?.paymentId, 'p2');
  assertEquals(pagamentoRenegociacao(data, 3)?.paymentId, 'p3');
  assertEquals(pagamentoRenegociacao(data, 4), null);
});

Deno.test('vencimento futuro é preservado, atrasado vai para hoje e escolha manual prevalece', () => {
  assertEquals(vencimentoParaCobranca(undefined, '2026-12-25', '2026-12-15'), '2026-12-25');
  assertEquals(vencimentoParaCobranca(undefined, '2026-12-01', '2026-12-15'), '2026-12-15');
  assertEquals(vencimentoParaCobranca('2026-12-20', '2026-12-25', '2026-12-15'), '2026-12-20');
});

Deno.test('acordo antigo sem código não cai na cobrança da dívida original', async () => {
  const linhas = (data: any[]) => {
    const q: any = {
      select: () => q, in: () => q, eq: () => q, neq: () => q, order: () => q, limit: () => q,
      maybeSingle: async () => ({ data: data[0] ?? null, error: null }),
      then: (resolve: any, reject: any) => Promise.resolve({ data, error: null }).then(resolve, reject),
    };
    return q;
  };
  const db = { from: (t: string) => linhas(t === 'acordos' ? [{ id: 'acordo-antigo', ume_renegotiation_id: null }] : []) };
  const r = await gerarBoletoCpf(db, 'prd', { cpf: '12345678901', borrowerId: '123', vencimento: '2026-12-20', acordoId: 'acordo-antigo' });
  assertEquals(r.status, 422);
  assertEquals((r.data as any).title, 'RENEGOTIATION_ID_MISSING');
});

Deno.test('erro 5xx na efetivação não dispara uma segunda cobrança', async () => {
  const originalFetch = globalThis.fetch;
  const chamadas: Array<{ url: string; init?: RequestInit }> = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    chamadas.push({ url, init });
    if (url.includes('/keycloak/realms/external-integrations/')) {
      return new Response(JSON.stringify({ access_token: 'token-teste', expires_in: 300 }), { status: 200 });
    }
    return new Response(JSON.stringify({ title: 'INTERNAL_ERROR', detail: 'falha inconclusiva' }), { status: 500 });
  };
  try {
    Deno.env.set('UME_EXT_PRD_CLIENT_ID', 'id-teste');
    Deno.env.set('UME_EXT_PRD_CLIENT_SECRET', 'secret-teste');
    Deno.env.set('UME_EXT_PRD_USERNAME', 'usuario-teste');
    Deno.env.set('UME_EXT_PRD_PASSWORD', 'senha-teste');
    const r = await umeApi.gerarBoletos('prd', '123', ['900001'], '2026-12-20');
    assertEquals(r.status, 500);
    assertEquals(chamadas.length, 3);
    assertEquals(chamadas.filter(c => c.init?.method === 'POST' && !c.url.includes('/keycloak/')).length, 1);
    assertEquals(chamadas[2].init?.method, 'GET');
    const api = chamadas[1];
    assertEquals(api.url, 'https://api.ume.com.br/integrations/external-integrations-api/collections/invoices');
    assertEquals((api.init?.headers as Record<string, string>).Authorization, 'Bearer token-teste');
    assertEquals(JSON.parse(String(api.init?.body)), { customerId: '123', installmentIds: ['900001'], dueDate: '2026-12-20' });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

Deno.test('Amaral sem parcela SFTP retorna falha local sem solicitar emissão', async () => {
  const originalFetch = globalThis.fetch;
  let chamadas = 0;
  globalThis.fetch = () => { chamadas++; throw new Error('não deve consultar o provedor'); };
  const q: any = {
    select: () => q, in: () => q, eq: () => q, order: () => q, limit: () => q,
    then: (resolve: any, reject: any) => Promise.resolve({ data: [], error: null }).then(resolve, reject),
    maybeSingle: async () => ({ data: null, error: null }),
  };
  try {
    const r = await gerarBoletoCpf({ from: () => q }, { amb: 'prd', conta: 'amaral' }, {
      cpf: '80135480310', borrowerId: '16822261', vencimento: '2026-12-20',
    });
    const erro = respostaErroCobrancaUme(r, 'a atualização da parcela');
    assertEquals(erro.error, 'INSTALLMENT_NOT_FOUND');
    assertEquals(erro.origem, 'sistema');
    assert(erro.message.includes('Nenhuma emissão foi solicitada à UME'));
    assert(!erro.message.includes('A UME recusou'));
    assertEquals(chamadas, 0);
  } finally { globalThis.fetch = originalFetch; }
});

Deno.test('falha de leitura local não acusa indisponibilidade da UME', () => {
  const erro = respostaErroCobrancaUme({ status: 500, data: {
    origem: 'sistema', title: 'INSTALLMENT_LOOKUP_FAILED', message: 'Não foi possível localizar a parcela original.',
  } }, 'o boleto');
  assertEquals(erro.error, 'INSTALLMENT_LOOKUP_FAILED');
  assertEquals(erro.message, 'Não foi possível localizar a parcela original.');
});

Deno.test('segunda via antiga preserva orientação local de backoffice', () => {
  const erro = respostaErroCobrancaUme({ status: 422, data: {
    origem: 'sistema', title: 'PAYMENT_ID_MISSING', message: 'Esta parcela não tem o código exigido pela nova API da UME. Emita a segunda via no backoffice.',
  } }, 'o boleto');
  assertEquals(erro.error, 'PAYMENT_ID_MISSING');
  assertEquals(erro.origem, 'sistema');
  assert(erro.message.includes('backoffice'));
});

Deno.test('recusa oficial preserva o código mesmo quando a descrição vem antes', () => {
  const erro = respostaErroCobrancaUme({ status: 422, data: {
    title: 'PENDING_INVOICE_ALREADY_EXISTS', detail: 'Request cannot be processed.',
  } }, 'o boleto');
  assertEquals(erro.origem, 'ume');
  assertEquals(erro.error, 'PENDING_INVOICE_ALREADY_EXISTS');
  assert(erro.message.includes('Já existe um boleto pendente'));
});

Deno.test('recusa de autenticação oficial continua classificada como acesso negado', () => {
  const erro = respostaErroCobrancaUme({ status: 403, data: { message: 'Forbidden' } }, 'o boleto');
  assertEquals(erro.origem, 'ume');
  assert(erro.message.includes('O acesso à UME foi negado'));
});
