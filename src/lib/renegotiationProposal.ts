/** Public, anonymous snapshot. No runtime database access or financial writes. */
export const proposalSnapshot = {
  extractedAt: '22/12/2026 (BRT)',
  period: '01/10/2026 a 21/12/2026, às 14h (BRT)',
  creditors: [
    { name: 'Odres Cred', total: 2842, older: 2833, aboveTen: 2083, groups: [
      { name: 'Até 10x', total: 759, due: 734, paid: 367, average: 354.98 },
      { name: '11x a 14x', total: 476, due: 457, paid: 276, average: 132.04 },
      { name: '15x ou mais', total: 1607, due: 1548, paid: 905, average: 144.34 },
    ] },
    { name: 'UME', total: 765, older: 707, aboveTen: 74, groups: [
      { name: 'Até 10x', total: 691, due: 685, paid: 293, average: 296.58 },
      { name: '11x a 14x', total: 47, due: 47, paid: 10, average: 157.81 },
      { name: '15x ou mais', total: 27, due: 27, paid: 8, average: 157.61 },
    ] },
  ],
  portal: [
    { day: '14/12', value: 17 }, { day: '15/12', value: 15 },
    { day: '16/12', value: 11 }, { day: '17/12', value: 15 },
    { day: '18/12', value: 10 }, { day: '19/12', value: 16 },
    { day: '20/12', value: 2 }, { day: '21/12', value: 10 },
    { day: '22/12*', value: 2 },
  ],
};
export const currency = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const percent = (part: number, total: number) => total ? part * 100 / total : 0;
export function simulateProposal(amount: number) {
  if (!Number.isFinite(amount) || amount < 100) return null;
  const cap = amount <= 1000 ? 10 : amount <= 1800 ? 14 : 18;
  const cents = Math.round(amount * 100);
  const affordable = Math.floor(cents / 10000);
  const current = Math.min(10, affordable);
  const proposed = Math.min(cap, affordable);
  const currentPayment = cents / current / 100;
  const proposedPayment = cents / proposed / 100;
  return { cap, current, proposed, currentPayment, proposedPayment,
    reduction: (1 - proposedPayment / currentPayment) * 100 };
}
