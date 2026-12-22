import { describe, expect, it } from 'vitest';
import { simulateProposal, percent } from './renegotiationProposal';
describe('simulação ilustrativa da proposta, sem modificar regras reais', () => {
  it('mantém até 10x até R$1.000', () => expect(simulateProposal(1000)?.proposed).toBe(10));
  it('propõe até 14x de R$1.000,01 até R$1.800', () => {
    expect(simulateProposal(1000.01)?.cap).toBe(14);
    expect(simulateProposal(1800)?.proposed).toBe(14);
  });
  it('propõe até 18x acima de R$1.800', () => expect(simulateProposal(1800.01)?.proposed).toBe(18));
  it('preserva parcela mínima de R$100', () => {
    expect(simulateProposal(1100)?.proposed).toBe(11);
    expect(simulateProposal(999.99)?.proposed).toBe(9);
    expect(simulateProposal(100)?.proposedPayment).toBe(100);
  });
  it('compara o mesmo total, sem criar juros ou projetar conversão', () => {
    const s = simulateProposal(2400)!;
    expect(s.currentPayment).toBe(240);
    expect(s.proposedPayment).toBeCloseTo(133.3333);
    expect(s.reduction).toBeCloseTo(44.4444);
    expect(s.proposedPayment * s.proposed).toBeCloseTo(2400);
  });
  it('recusa valores inválidos ou abaixo do mínimo', () => {
    for (const value of [0, -5, 99.99, NaN, Infinity]) expect(simulateProposal(value)).toBeNull();
  });
  it('calcula indicadores com denominador explícito', () => {
    expect(percent(367,734)).toBe(50);
    expect(percent(0,0)).toBe(0);
  });
});
