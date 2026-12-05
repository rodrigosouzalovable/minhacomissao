import { assertEquals, assert } from 'jsr:@std/assert';
import { textoConfirmacaoOdres } from './odres-0202.ts';
Deno.test('PIX vai em mensagem separada, sozinho', () => {
  const m = textoConfirmacaoOdres({ nome: 'THALIA X', parcelas: 18, valorParcela: 150.21, total: 2703.8, vencimento: '2026-12-08', pixCode: 'PIX123', invoiceUrl: 'https://b/i/1' });
  assertEquals(m.length, 2); assertEquals(m[1], 'PIX123');
  assert(!m[0].includes('PIX123'));
  assert(m[0].indexOf('📄 Boleto') < m[0].indexOf('Após o pagamento via PIX'));
});
Deno.test('sem PIX envia só a confirmação', () => {
  assertEquals(textoConfirmacaoOdres({ nome: 'a', parcelas: 1, valorParcela: 100, total: 100, vencimento: '2026-12-08' }).length, 1);
});
