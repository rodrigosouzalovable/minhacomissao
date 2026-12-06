import { describe, expect, test } from 'vitest';
import { estenderParcelasUme } from './umePropostaModelo';

describe('tabela UME até 10x', () => {
  const base = Array.from({ length: 3 }, (_, i) => ({ parcelas: i + 1, valorParcela: 1 }));
  test('Desconto Especial (4x+ = 2.986) vai até 10x de 299', () => {
    const r = estenderParcelasUme(base, 2986);
    expect(r.length).toBe(10);
    expect(r.find((p) => p.parcelas === 10)?.valorParcela).toBe(299);
  });
  test('nunca oferece acima de 10x, mesmo se a UME mostrar 11x', () => {
    const r = estenderParcelasUme([...base, { parcelas: 11, valorParcela: 1 }], 2986);
    expect(r.some((p) => p.parcelas > 10)).toBe(false);
  });
  test('Padrão (4x+ = 3.411) 10x de 341', () => {
    expect(estenderParcelasUme(base, 3411).find((p) => p.parcelas === 10)?.valorParcela).toBe(341);
  });
});
