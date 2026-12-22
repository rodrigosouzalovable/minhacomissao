// Matching is deliberately strict: a CPF alone never proves a local agreement.
export function encontrarAcordoOficial(acordo: any, locais: any[], oficiais: any[], customerId: string): any | null {
  if (!locais.length || locais.length !== Number(acordo.parcelas)) return null;
  const matches = oficiais.filter(r => {
    if (!/^\d{1,19}$/.test(String(r?.renegotiationId ?? '')) || r.status !== 'DUE') return false;
    if (r.customerId != null && String(r.customerId) !== customerId) return false;
    if (acordo.ume_renegotiation_id && String(r.renegotiationId) !== String(acordo.ume_renegotiation_id)) return false;
    if (!Array.isArray(r.payments) || r.payments.length !== locais.length) return false;
    const ids = new Set<string>(); const numeros = new Set<number>();
    return r.payments.every((p: any) => {
      const id = String(p?.paymentId ?? ''); const numero = Number(p?.number);
      if (!/^\d{1,19}$/.test(id) || ids.has(id) || numeros.has(numero) || p.isDownPayment) return false;
      ids.add(id); numeros.add(numero);
      const local = locais.find(l => Number(l.numero_parcela) === numero);
      return local && Number.isFinite(Number(p.amount)) && Number(p.amount) > 0
        && Math.round(Number(local.valor_parcela) * 100) === Math.round(Number(p.amount) * 100)
        && String(local.data_prevista).slice(0, 10) === p.dueDate
        && (!local.ume_payment_id || String(local.ume_payment_id) === id);
    });
  });
  return matches.length === 1 ? matches[0] : null;
}

export function boletoValido(b: any, hoje: string): boolean {
  return b?.status === 'PENDING' && /^\d{4}-\d{2}-\d{2}$/.test(b.dueDate ?? '') && b.dueDate >= hoje
    && Boolean(b.url || b.invoiceUrl || b.paymentMethods?.some((m: any) => m.code));
}

export function boletoDasParcelas(invoices: any[], ids: string[], campo: 'installments' | 'payments', hoje: string): any | null {
  const key = campo === 'payments' ? 'paymentId' : 'installmentId';
  return invoices.find(b => boletoValido(b, hoje) && Array.isArray(b[campo])
    && b[campo].length === ids.length && new Set(b[campo].map((p: any) => String(p[key]))).size === ids.length
    && b[campo].every((p: any) => ids.includes(String(p[key])))) ?? null;
}