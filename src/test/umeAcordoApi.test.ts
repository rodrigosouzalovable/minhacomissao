import { describe, expect, it } from 'vitest';
import { chaveSimulacaoUme, opcoesLancamentoSemJurosUme, pagamentosOficiaisUme, propostaDaCalculadora } from '@/lib/umeAcordoApi';

describe('proposta da calculadora para acordo oficial', () => {
  it('oferece todos os números de 1 a 18 com os valores do exemplo', () => {
    const opcoes = opcoesLancamentoSemJurosUme(2015, 18);
    expect(opcoes.map((p) => p.parcelas)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
    expect(opcoes[0].valorParcela).toBe(2015);
    expect(opcoes[2].valorParcela).toBe(738.83);
    expect(opcoes[5].valorParcela).toBe(369.42);
    expect(opcoes[17].valorParcela).toBe(123.14);
    expect(propostaDaCalculadora({ cpf: '12345678900', credor: 'odres_cred', opcao: { ...opcoes[5], total: 2216.5 } })).toMatchObject({ parcelas: 6, total: 2216.5 });
  });
  it('respeita teto por equipe e não oferece parcela abaixo de R$100', () => {
    expect(opcoesLancamentoSemJurosUme(2015, 10).map((p) => p.parcelas)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(opcoesLancamentoSemJurosUme(200, 18)).toEqual([{ parcelas: 1, valorParcela: 200 }, { parcelas: 2, valorParcela: 110 }]);
    expect(opcoesLancamentoSemJurosUme(90, 18)).toEqual([{ parcelas: 1, valorParcela: 90 }]);
    expect(opcoesLancamentoSemJurosUme(2015, 0)).toEqual([]);
    expect(opcoesLancamentoSemJurosUme(null, 18)).toEqual([]);
    expect(opcoesLancamentoSemJurosUme(2015, 24)).toHaveLength(18);
  });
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
