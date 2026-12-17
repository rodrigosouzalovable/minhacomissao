export const PARCELA_MINIMA_UME = 100;

export function totalComercialUme(principal: number, parcelas: number): number {
  return Math.round(principal * (parcelas === 1 ? 1 : 1.1) * 100) / 100;
}

export function erroRegraComercialUme(principal: number, parcelas: number, total: number): string | null {
  if (!Number.isFinite(principal) || principal <= 0) return 'Não foi possível confirmar o principal da dívida na UME.';
  if (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > 18) return 'A quantidade de parcelas deve estar entre 1 e 18.';
  const esperado = totalComercialUme(principal, parcelas);
  if (Math.abs(total - esperado) > 0.011) {
    return parcelas === 1
      ? `O acordo à vista deve totalizar o principal de ${esperado.toFixed(2)}.`
      : `O acordo parcelado deve totalizar o principal mais 10%: ${esperado.toFixed(2)}.`;
  }
  const menorParcela = Math.floor(Math.round(esperado * 100) / parcelas) / 100;
  if (parcelas > 1 && menorParcela < PARCELA_MINIMA_UME) return `Cada parcela precisa ser de pelo menos ${PARCELA_MINIMA_UME.toFixed(2)}.`;
  return null;
}

export type PagamentoOficialUme = { number: number; paymentId: string; value?: number; dueDate?: string };

export function pagamentosOficiaisUme(resultado: unknown): PagamentoOficialUme[] {
  if (!resultado || typeof resultado !== 'object') return [];
  const r = resultado as Record<string, unknown>;
  const lista = Array.isArray(r.payments)
    ? r.payments
    : Array.isArray(r.renegotiatedInstallments)
      ? r.renegotiatedInstallments
      : Array.isArray(r.installments)
        ? r.installments
        : [];
  return lista.flatMap((item, indice) => {
    if (!item || typeof item !== 'object') return [];
    const p = item as Record<string, unknown>;
    const number = Number(p.number ?? p.installmentNumber ?? indice + 1);
    const paymentId = String(p.paymentId ?? '').trim();
    if (!Number.isInteger(number) || number <= 0 || !paymentId) return [];
    const valor = Number(p.value ?? p.installmentValue ?? p.amount);
    const data = String(p.dueDate ?? p.paymentDueDate ?? p.vencimento ?? '').slice(0, 10);
    return [{
      number,
      paymentId,
      ...(Number.isFinite(valor) && valor > 0 ? { value: Math.round(valor * 100) / 100 } : {}),
      ...(/^\d{4}-\d{2}-\d{2}$/.test(data) ? { dueDate: data } : {}),
    }];
  }).sort((a, b) => a.number - b.number);
}

export function erroComprovacaoRegistroUme(
  comprovacao: { parcelas: unknown; primeiro_vencimento: unknown; resposta: unknown },
  dados: { total: number; parcelas: number; primeiroVencimento: string; payments: PagamentoOficialUme[] },
): 'termos_divergentes' | 'parcelas_divergentes' | null {
  const totalOficial = totalAcordoOficialUme(comprovacao.resposta);
  if (Number(comprovacao.parcelas) !== dados.parcelas || String(comprovacao.primeiro_vencimento).slice(0, 10) !== dados.primeiroVencimento || totalOficial == null || Math.abs(totalOficial - dados.total) > 0.011) {
    return 'termos_divergentes';
  }
  const oficiais = pagamentosOficiaisUme(comprovacao.resposta);
  const identicos = oficiais.length === dados.payments.length && oficiais.every((p, i) => {
    const recebido = dados.payments[i];
    return p.number === recebido?.number && p.paymentId === recebido?.paymentId
      && (p.value == null || recebido?.value === p.value)
      && (p.dueDate == null || recebido?.dueDate === p.dueDate);
  });
  return identicos ? null : 'parcelas_divergentes';
}

export function totalAcordoOficialUme(resultado: unknown): number | null {
  if (!resultado || typeof resultado !== 'object') return null;
  const r = resultado as Record<string, unknown>;
  const solicitado = (r.solicitado && typeof r.solicitado === 'object' ? r.solicitado : {}) as Record<string, unknown>;
  const explicito = Number(solicitado.totalAlvo ?? r.totalAmount ?? r.totalValue ?? r.total ?? r.renegotiationTotalValue);
  if (Number.isFinite(explicito) && explicito > 0) return Math.round(explicito * 100) / 100;
  const pagamentos = pagamentosOficiaisUme(resultado);
  if (!pagamentos.length || pagamentos.some((p) => p.value == null)) return null;
  return Math.round(pagamentos.reduce((soma, p) => soma + (p.value ?? 0), 0) * 100) / 100;
}
