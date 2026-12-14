export type Credor = 'UME' | 'ODRES';
export type Filtro = 'TOTAL' | Credor;

export interface PorCredor {
  credor: Credor; inicio: string; acordos: number; negociado: number; a_vista: number;
  acordos_com_pagamento: number; parcelas_pagas: number; recebido: number; acionamentos: number; entregues: number;
}
export interface Mensal { mes: string; credor: Credor; acordos: number; negociado: number; recebido: number }
export interface EnvioMensal { mes: string; acionamentos: number; entregues: number; responderam: number }
export interface BenchmarkDados { atualizado_em: string; por_credor: PorCredor[]; mensal: Mensal[]; envios_mensal: EnvioMensal[] }

/** Soma os indicadores do filtro escolhido (Total = UME + ODRES). */
export function somar(lista: PorCredor[], filtro: Filtro) {
  const sel = lista.filter((c) => filtro === 'TOTAL' || c.credor === filtro);
  const s = (k: keyof PorCredor) => sel.reduce((t, c) => t + Number(c[k] || 0), 0);
  const acordos = s('acordos');
  return {
    acordos, negociado: s('negociado'), recebido: s('recebido'), a_vista: s('a_vista'),
    acordos_com_pagamento: s('acordos_com_pagamento'), parcelas_pagas: s('parcelas_pagas'),
    acionamentos: s('acionamentos'), entregues: s('entregues'),
    ticket: acordos ? s('negociado') / acordos : 0,
    pct_pagamento: acordos ? s('acordos_com_pagamento') / acordos : 0,
  };
}

/** Mês a mês a partir de maio/2026 (início da operação UME), com acumulado. */
export function serieMensal(mensal: Mensal[], desde = '2026-05-01') {
  const meses = [...new Set(mensal.filter((m) => m.mes >= desde).map((m) => m.mes))].sort();
  let acUme = 0, acOdres = 0;
  return meses.map((mes) => {
    const u = mensal.find((m) => m.mes === mes && m.credor === 'UME');
    const o = mensal.find((m) => m.mes === mes && m.credor === 'ODRES');
    acUme += Number(u?.recebido || 0); acOdres += Number(o?.recebido || 0);
    return {
      mes, rotulo: rotuloMes(mes),
      ume_recebido: Number(u?.recebido || 0), odres_recebido: Number(o?.recebido || 0),
      ume_acordos: u?.acordos || 0, odres_acordos: o?.acordos || 0,
      ume_negociado: Number(u?.negociado || 0), odres_negociado: Number(o?.negociado || 0),
      ume_acumulado: acUme, odres_acumulado: acOdres,
    };
  });
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const rotuloMes = (iso: string) => `${MESES[Number(iso.slice(5, 7)) - 1]}/${iso.slice(2, 4)}`;
export const brl = (v: number, dec = 0) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: dec, minimumFractionDigits: dec });
export const num = (v: number) => Math.round(v).toLocaleString('pt-BR');
export const pct = (v: number, d = 1) => `${(v * 100).toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d })}%`;
