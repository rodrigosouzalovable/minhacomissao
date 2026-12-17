import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { erroComprovacaoRegistroUme, erroRegraComercialUme, pagamentosOficiaisUme, totalComercialUme } from './ume-acordo-regras.ts';

Deno.test('à vista usa o principal e parcelado usa principal mais dez por cento', () => {
  assertEquals(totalComercialUme(1000, 1), 1000);
  assertEquals(totalComercialUme(1000, 18), 1100);
  assertEquals(erroRegraComercialUme(1000, 1, 1000), null);
  assertEquals(erroRegraComercialUme(2000, 18, 2200), null);
  assertEquals(erroRegraComercialUme(1000, 18, 1000)?.includes('principal mais 10%'), true);
});

Deno.test('parcela mínima considera a menor parcela após o arredondamento', () => {
  assertEquals(erroRegraComercialUme(200, 2, 220), null);
  assertEquals(erroRegraComercialUme(90, 2, 99)?.includes('pelo menos 100.00'), true);
  assertEquals(erroRegraComercialUme(1000, 19, 1100)?.includes('entre 1 e 18'), true);
});

Deno.test('lê os identificadores oficiais em ordem sem inventar parcelas ausentes', () => {
  assertEquals(pagamentosOficiaisUme({ payments: [
    { number: 2, paymentId: 'p2' }, { number: 1, paymentId: 'p1' },
  ] }), [{ number: 1, paymentId: 'p1' }, { number: 2, paymentId: 'p2' }]);
  assertEquals(pagamentosOficiaisUme({ payments: [{ number: 1 }] }), []);
  assertEquals(pagamentosOficiaisUme({ renegotiatedInstallments: [{ installmentNumber: 1, id: 'p1' }] }), []);
  assertEquals(pagamentosOficiaisUme({ payments: [{ number: 1, paymentId: 'p1', value: 110, dueDate: '2026-12-20' }] }), [{ number: 1, paymentId: 'p1', value: 110, dueDate: '2026-12-20' }]);
});

Deno.test('registro local aceita somente o snapshot oficial comprovado', () => {
  const comprovacao = {
    parcelas: 2,
    primeiro_vencimento: '2026-12-20',
    resposta: {
      solicitado: { totalAlvo: 220 },
      payments: [
        { number: 1, paymentId: 'p1', value: 100, dueDate: '2026-12-20' },
        { number: 2, paymentId: 'p2', value: 120, dueDate: '2027-01-20' },
      ],
    },
  };
  const dados = {
    total: 220, parcelas: 2, primeiroVencimento: '2026-12-20',
    payments: pagamentosOficiaisUme(comprovacao.resposta),
  };
  assertEquals(erroComprovacaoRegistroUme(comprovacao, dados), null);
  assertEquals(erroComprovacaoRegistroUme(comprovacao, { ...dados, primeiroVencimento: '2026-12-21' }), 'termos_divergentes');
  assertEquals(erroComprovacaoRegistroUme(comprovacao, { ...dados, total: 221 }), 'termos_divergentes');
  assertEquals(erroComprovacaoRegistroUme(comprovacao, { ...dados, payments: dados.payments.map((p, i) => i === 1 ? { ...p, dueDate: '2027-01-21' } : p) }), 'parcelas_divergentes');
  assertEquals(erroComprovacaoRegistroUme(comprovacao, { ...dados, payments: dados.payments.map((p, i) => i === 0 ? { ...p, value: 101 } : p) }), 'parcelas_divergentes');
});
