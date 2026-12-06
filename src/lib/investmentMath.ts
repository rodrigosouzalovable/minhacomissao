// Educational calculations only. Rates and prices are assumptions, never quotes.
export const INVESTMENT_OWNER_ID = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
export const canAccessInvestments = (userId: string | undefined, isAdmin: boolean) =>
  isAdmin && userId === INVESTMENT_OWNER_ID;

function finite(...values: number[]) {
  if (values.some(v => !Number.isFinite(v))) throw new Error('Preencha todos os valores com números válidos.');
}
export function compound(initial: number, contribution: number, annualPercent: number, years: number) {
  finite(initial, contribution, annualPercent, years);
  if (initial < 0 || contribution < 0 || annualPercent <= -100 || years < 1 || years > 50 || !Number.isInteger(years))
    throw new Error('Use valores positivos, prazo de 1 a 50 anos e taxa maior que −100%.');
  const monthly = Math.pow(1 + annualPercent / 100, 1 / 12) - 1;
  let balance = initial;
  const points = [{ year: 0, balance, contributed: initial }];
  for (let month = 1; month <= years * 12; month++) {
    balance = balance * (1 + monthly) + contribution; // End-of-month contributions.
    if (!Number.isFinite(balance) || balance > 1e15) throw new Error('Valores muito grandes para esta simulação.');
    if (month % 12 === 0) points.push({ year: month / 12, balance, contributed: initial + month * contribution });
  }
  return { balance, contributed: initial + years * 12 * contribution, points };
}
export function realReturn(gross: number, taxPercent: number, feePercent: number, inflationPercent: number) {
  finite(gross, taxPercent, feePercent, inflationPercent);
  if (gross <= -100 || inflationPercent <= -100 || taxPercent < 0 || taxPercent > 100 || feePercent < 0 || feePercent > 100)
    throw new Error('Confira taxas e inflação: os percentuais informados são inválidos.');
  const net = gross - Math.max(gross, 0) * taxPercent / 100 - feePercent;
  return { net, real: ((1 + net / 100) / (1 + inflationPercent / 100) - 1) * 100 };
}
export function positionSize(capital: number, riskPercent: number, entry: number, stop: number, cost: number) {
  finite(capital, riskPercent, entry, stop, cost);
  if (capital <= 0 || riskPercent <= 0 || riskPercent > 100 || entry <= 0 || stop < 0 || stop >= entry || cost < 0)
    throw new Error('Informe capital e entrada positivos, risco entre 0 e 100% e stop abaixo da entrada.');
  const budget = capital * riskPercent / 100;
  const units = Math.max(0, Math.floor(Math.min((budget - cost) / (entry - stop), (capital - cost) / entry)));
  return { units, budget, invested: units * entry + cost, estimatedLoss: units ? units * (entry - stop) + cost : 0 };
}
export type PracticeTrade = { id: number; side: 'buy' | 'sell'; asset: string; units: number; price: number; fee: number };
export function practicePortfolio(initial: number, trades: PracticeTrade[]) {
  finite(initial);
  if (initial < 0) throw new Error('Saldo inicial inválido.');
  let cash = initial;
  const positions: Record<string, { units: number; cost: number }> = {};
  let realized = 0;
  for (const trade of trades) {
    finite(trade.units, trade.price, trade.fee);
    if (!trade.asset.trim() || !Number.isInteger(trade.units) || trade.units <= 0 || trade.price <= 0 || trade.fee < 0)
      throw new Error('Informe ativo, quantidade inteira positiva, preço positivo e custo não negativo.');
    const asset = trade.asset.trim().toUpperCase();
    const position = positions[asset] ?? { units: 0, cost: 0 };
    if (trade.side === 'buy') {
      const value = trade.units * trade.price + trade.fee;
      if (value > cash) throw new Error('Saldo fictício insuficiente para esta compra.');
      cash -= value;
      positions[asset] = { units: position.units + trade.units, cost: position.cost + value };
    } else {
      if (trade.units > position.units) throw new Error('Você não tem essa quantidade para vender.');
      const basis = position.cost / position.units * trade.units;
      const proceeds = trade.units * trade.price - trade.fee;
      if (cash + proceeds < 0) throw new Error('Saldo insuficiente para os custos desta venda.');
      cash += proceeds;
      realized += proceeds - basis;
      positions[asset] = { units: position.units - trade.units, cost: position.cost - basis };
    }
  }
  return { cash, positions, realized };
}