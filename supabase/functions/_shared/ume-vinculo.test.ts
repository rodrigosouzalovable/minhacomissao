import { assertEquals, assert } from 'jsr:@std/assert';
import { encontrarAcordoOficial, boletoValido, boletoDasParcelas } from './ume-vinculo.ts';
import { obterTokenUme, umeApi } from './ume-api.ts';

const local = { parcelas: 2, ume_renegotiation_id: null };
const parcelas = [
  { numero_parcela: 1, valor_parcela: 125.18, data_prevista: '2026-12-23' },
  { numero_parcela: 2, valor_parcela: 125.19, data_prevista: '2027-01-23' },
];
const oficial = { renegotiationId: '123', customerId: '9', status: 'DUE', payments: [
  { number: 1, paymentId: '41', amount: 125.18, dueDate: '2026-12-23' },
  { number: 2, paymentId: '42', amount: 125.19, dueDate: '2027-01-23' },
] };
Deno.test('vínculo exige agenda inteira e preserva centavos finais', () => {
  assertEquals(encontrarAcordoOficial(local, parcelas, [oficial], '9'), oficial);
  assertEquals(encontrarAcordoOficial(local, parcelas, [{ ...oficial, payments: oficial.payments.slice(0, 1) }], '9'), null);
});
Deno.test('vínculo recusa valor, vencimento, cliente e status divergentes', () => {
  assertEquals(encontrarAcordoOficial(local, parcelas, [{ ...oficial, customerId: '8' }], '9'), null);
  assertEquals(encontrarAcordoOficial(local, parcelas, [{ ...oficial, status: 'DEFAULTED' }], '9'), null);
  for (const mudanca of [{ amount: 125.20 }, { dueDate: '2027-01-24' }]) {
    assertEquals(encontrarAcordoOficial(local, parcelas, [{ ...oficial, payments: [oficial.payments[0], { ...oficial.payments[1], ...mudanca }] }], '9'), null);
  }
});
Deno.test('vínculo recusa ambiguidade e IDs/números repetidos', () => {
  assertEquals(encontrarAcordoOficial(local, parcelas, [oficial, { ...oficial, renegotiationId: '124' }], '9'), null);
  assertEquals(encontrarAcordoOficial(local, parcelas, [{ ...oficial, payments: [oficial.payments[0], { ...oficial.payments[1], paymentId: '41' }] }], '9'), null);
  assertEquals(encontrarAcordoOficial({ ...local, ume_renegotiation_id: '999' }, parcelas, [oficial], '9'), null);
});
Deno.test('pendente vencido ou sem data nunca é reutilizado', () => {
  assert(!boletoValido({ status: 'PENDING', dueDate: '2026-12-21', url: 'url' }, '2026-12-22'));
  assert(!boletoValido({ status: 'PENDING', url: 'url' }, '2026-12-22'));
  assert(!boletoValido({ status: 'PAID', dueDate: '2026-12-23', url: 'url' }, '2026-12-22'));
  assert(boletoValido({ status: 'PENDING', dueDate: '2026-12-22', url: 'url' }, '2026-12-22'));
});
Deno.test('boleto só é reaproveitado para o conjunto exato de parcelas', () => {
  const b = { status: 'PENDING', dueDate: '2026-12-23', url: 'url', installments: [{ installmentId: '1' }, { installmentId: '2' }] };
  assertEquals(boletoDasParcelas([b], ['1'], 'installments', '2026-12-22'), null);
  assertEquals(boletoDasParcelas([b], ['2','1'], 'installments', '2026-12-22'), b);
});
Deno.test('API v3 usa GET por cliente e POST default sem repetição financeira', async () => {
  const original = globalThis.fetch; const chamadas: any[] = [];
  for (const key of ['CLIENT_ID', 'CLIENT_SECRET', 'USERNAME', 'PASSWORD']) Deno.env.set('UME_EXT_DEV_' + key, 'teste');
  globalThis.fetch = async (input, init) => {
    const url = String(input); chamadas.push({ url, init });
    return new Response(JSON.stringify(url.includes('/keycloak/') ? { access_token: 'teste', expires_in: 300 } : { title: 'FAILURE' }), { status: url.includes('/keycloak/') ? 200 : 500 });
  };
  try {
    await obterTokenUme('dev', true);
    await umeApi.consultarAcordos('dev', '9'); await umeApi.consultarBoletos('dev', '9');
    const r = await umeApi.quebrarAcordo('dev', '9', '123');
    assertEquals(r.status, 500);
    assertEquals(chamadas[1].init.method, 'GET'); assert(chamadas[1].url.endsWith('/collections/renegotiations?customerId=9'));
    assertEquals(chamadas[2].init.method, 'GET'); assert(chamadas[2].url.endsWith('/collections/invoices?customerId=9'));
    assert(chamadas[3].url.endsWith('/collections/renegotiations/123/default'));
    assertEquals(JSON.parse(chamadas[3].init.body), { customerId: '9' }); assertEquals(chamadas.length, 4);
  } finally { globalThis.fetch = original; }
});
Deno.test('timeout de boleto é seguido apenas por consulta sem novo POST', async () => {
  const original = globalThis.fetch; const chamadas: any[] = [];
  const vencimento = '2099-12-23';
  for (const key of ['CLIENT_ID', 'CLIENT_SECRET', 'USERNAME', 'PASSWORD']) Deno.env.set('UME_EXT_DEV_' + key, 'teste');
  globalThis.fetch = async (input, init) => {
    const url = String(input); chamadas.push({ url, init });
    if (url.includes('/keycloak/')) return new Response(JSON.stringify({ access_token: 'teste', expires_in: 300 }));
    if (init?.method === 'POST') throw new Error('timeout');
    return new Response(JSON.stringify({ invoices: [{ invoiceId: '555', status: 'PENDING', dueDate: vencimento, url: 'url', amount: 125.18, installments: [{ installmentId: '1' }] }] }));
  };
  try {
    const r = await umeApi.gerarBoletos('dev', '9', ['1'], vencimento);
    assert(r.ok); assertEquals((r.data as any).invoiceId, '555');
    assertEquals(chamadas.filter(c => c.init?.method === 'POST' && !c.url.includes('/keycloak/')).length, 1);
    assertEquals(chamadas.filter(c => c.init?.method === 'GET').length, 1);
  } finally { globalThis.fetch = original; }
});