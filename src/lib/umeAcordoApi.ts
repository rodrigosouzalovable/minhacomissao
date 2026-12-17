import type { CredorProposta } from './umePropostaModelo';
import type { PropostaPortal } from './umePropostaPortal';

export interface OpcaoAcordoUme {
  parcelas: number;
  valorParcela: number;
  total: number;
}

/** Lista de lançamento independente da grade resumida usada nas mensagens. */
export function opcoesLancamentoSemJurosUme(principal: number | null, teto: number) {
  if (principal == null || !Number.isFinite(principal) || principal <= 0 || !Number.isInteger(teto) || teto < 1) return [];
  const round = (v: number) => Math.round(v * 100) / 100;
  const total = round(principal * 1.1);
  return Array.from({ length: Math.min(teto, 18) }, (_, i) => ({
    parcelas: i + 1,
    valorParcela: round(i === 0 ? principal : total / (i + 1)),
  })).filter((p) => p.parcelas === 1 || p.valorParcela >= 100);
}

export interface PagamentoOficialUme {
  number: number;
  paymentId: string;
  value?: number;
  dueDate?: string;
}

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

export function propostaDaCalculadora({ cpf, opcao, credor }: {
  cpf: string;
  opcao: OpcaoAcordoUme;
  credor: CredorProposta;
}): PropostaPortal {
  return {
    cpf: cpf.replace(/\D/g, ''),
    total: opcao.total,
    parcelas: opcao.parcelas,
    primeiroVencimento: null,
    credor: credor === 'odres_cred' ? 'odres_cred' : 'mundo_da_moda',
  };
}

export function chaveSimulacaoUme(dados: { cpf: string; total: number; parcelas: number; primeiroVencimento: string }): string {
  return [dados.cpf.replace(/\D/g, ''), dados.total.toFixed(2), dados.parcelas, dados.primeiroVencimento].join('|');
}
