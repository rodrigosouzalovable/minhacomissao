// Política de 21/12/2026. Valores desconhecidos nunca viram desconto presumido.
export interface FontePoliticaPortal {
  principal: number | null;
  atualizado: number | null;
  dias: number | null;
  restantes: number | null;
  padrao?: { parcelas: { parcelas: number; valorParcela: number }[] };
}
export interface PoliticaPortal {
  avista: number | null;
  opcoes: { quantidade: number; total: number }[];
  teto: number;
  descricao: string;
}
const r2 = (n: number) => Math.round(n * 100) / 100;
const positivo = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;
export function politicaPortal(credor: 'ume' | 'odres_cred', f: FontePoliticaPortal): PoliticaPortal {
  const teto = credor === 'ume' ? 10 : Number.isInteger(f.restantes) && f.restantes! >= 0 ? Math.floor(f.restantes! / 2) : 0;
  const vazio = (descricao: string): PoliticaPortal => ({ avista: null, opcoes: [], teto, descricao });
  if (f.dias == null || !Number.isFinite(f.dias) || f.dias < 0) return vazio('Precisamos confirmar os dias de atraso para oferecer uma condição.');
  // O método de financiamento de 1% a.m. não está especificado na tabela.
  // Não presumir juros simples ou Price, nem oferecer financiamento sem juros.
  if (credor === 'odres_cred' && f.dias <= 60) return vazio('Esta faixa usa o valor atualizado com juros de 1% ao mês. Fale com a equipe para obter a simulação oficial.');
  const usaPadrao = credor === 'ume' ? f.dias >= 31 && f.dias <= 60 : f.dias <= 180;
  const usaAtualizado = credor === 'ume' && f.dias < 31;
  const acrescimo = credor === 'ume' && f.dias >= 181 ? 6 : 10;
  const base = usaAtualizado ? f.atualizado : f.principal;
  const tabela = f.padrao?.parcelas ?? [];
  const totalPara = (n: number): number | null => {
    if (usaPadrao) {
      const linha = tabela.find(p => p.parcelas === n);
      return linha && positivo(linha.valorParcela) ? r2(linha.valorParcela * n) : null;
    }
    if (!positivo(base)) return null;
    if (usaAtualizado || (credor === 'ume' && n === 1)) return r2(base);
    return r2(base * (1 + acrescimo / 100));
  };
  const opcoes: PoliticaPortal['opcoes'] = [];
  for (let n = 2; n <= Math.min(teto, 500); n++) {
    const total = totalPara(n);
    if (positivo(total) && Math.floor(Math.round(total * 100) / n) >= 10000) opcoes.push({ quantidade: n, total });
  }
  return { avista: totalPara(1), opcoes, teto, descricao: usaPadrao ? 'Tabela de desconto padrão da UME, conforme disponibilidade oficial.' : usaAtualizado ? 'Valor total atualizado, sem desconto presumido.' : `Parcelamento sobre o principal + ${acrescimo}%, sem juros mensais, sujeito à validação oficial da UME.` };
}