import { describe, expect, it } from 'vitest';
import { chaveSimulacaoUme, pagamentosOficiaisUme, propostaDaCalculadora } from '@/lib/umeAcordoApi';

describe('proposta da calculadora para acordo oficial', () => {
  it('leva a opção e o credor escolhidos sem preencher uma data presumida', () => {
    expect(propostaDaCalculadora({ cpf: '123.456.789-00', credor: 'odres_cred', opcao: { parcelas: 18, valorParcela: 61.12, total: 1100 } })).toEqual({
      cpf: '12345678900', total: 1100, parcelas: 18, primeiroVencimento: null, credor: 'odres_cred',
    });
  });
  it('invalida a simulação quando qualquer termo muda', () => {
    const base = { cpf: '12345678900', total: 1100, parcelas: 18, primeiroVencimento: '2026-12-20' };
    const chave = chaveSimulacaoUme(base);
    expect(chaveSimulacaoUme({ ...base, total: 1100.01 })).not.toBe(chave);
    expect(chaveSimulacaoUme({ ...base, parcelas: 17 })).not.toBe(chave);
    expect(chaveSimulacaoUme({ ...base, primeiroVencimento: '2026-12-21' })).not.toBe(chave);
  });
  it('não fabrica identificadores para parcelas sem resposta oficial', () => {
    expect(pagamentosOficiaisUme({ payments: [{ number: 1, paymentId: 'p1', value: 100, dueDate: '2026-12-20' }, { number: 2 }] })).toEqual([{ number: 1, paymentId: 'p1', value: 100, dueDate: '2026-12-20' }]);
    expect(pagamentosOficiaisUme({ payments: [{ number: 1, id: 'nao-e-payment-id' }] })).toEqual([]);
  });
});
