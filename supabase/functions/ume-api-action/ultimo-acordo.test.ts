import { assertEquals, assertRejects, assertThrows } from 'jsr:@std/assert';
import { podeGerirUltimo, PROPRIETARIO_UME, ultimoAcordo, confirmarQuebra } from './ultimo-acordo.ts';
const acordo = { renegotiationId: '123', status: 'DUE', createdAt: '2026-12-21T17:00:00Z', customerId: '9' };
Deno.test('somente proprietário com papel admin pode gerir o último acordo', () => {
  assertEquals(podeGerirUltimo(PROPRIETARIO_UME, true), true);
  assertEquals(podeGerirUltimo(PROPRIETARIO_UME, false), false);
  assertEquals(podeGerirUltimo('outro-admin', true), false);
});
Deno.test('último por criação oficial, não ordem, status ou maior ID', () => {
  const recente = { ...acordo, renegotiationId: '5', status: 'PAID', createdAt: '2026-12-22T17:00:00Z' };
  assertEquals(ultimoAcordo([acordo, recente], '9'), recente);
  assertEquals(ultimoAcordo([], '9'), null);
});
Deno.test('consulta não adivinha datas e recusa cliente divergente e empates', () => {
  assertThrows(() => ultimoAcordo([acordo, { ...acordo, createdAt: null }], '9'));
  assertThrows(() => ultimoAcordo([acordo], 'outro'));
  assertThrows(() => ultimoAcordo([acordo, { ...acordo, renegotiationId: '124' }], '9'));
});
Deno.test('acordo alterado ou pago nunca envia POST', async () => {
  let n = 0; const enviar = async () => { n++; return {}; };
  await assertRejects(() => confirmarQuebra(acordo, 'outro', enviar));
  await assertRejects(() => confirmarQuebra({ ...acordo, status: 'PAID' }, '123', enviar));
  assertEquals(n, 0);
});
Deno.test('já quebrado só confirma sem repetir envio', async () => {
  let n = 0;
  const resposta = await confirmarQuebra({ ...acordo, status: 'DEFAULTED' }, '123', async () => { n++; return {}; });
  assertEquals(resposta.status, 'DEFAULTED'); assertEquals(n, 0);
});
Deno.test('quebra exige confirmação exata e falha ou timeout não repete POST', async () => {
  let n = 0;
  await assertRejects(() => confirmarQuebra(acordo, '123', async () => { n++; return { ok: true, data: { ...acordo, status: 'DUE' } }; }));
  assertEquals(n, 1);
  await assertRejects(() => confirmarQuebra(acordo, '123', async () => { n++; throw new Error('timeout'); }));
  assertEquals(n, 2);
  const r = await confirmarQuebra(acordo, '123', async () => ({ ok: true, data: { ...acordo, status: 'DEFAULTED', payments: [{ status: 'PAID' }] } }));
  assertEquals(r.payments[0].status, 'PAID');
});