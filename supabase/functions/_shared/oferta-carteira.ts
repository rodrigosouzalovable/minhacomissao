// Texto da oferta da campanha diária da carteira SFTP (UME / Odres Cred).
// Regra comercial: à vista = principal (soma das parcelas em aberto, sem juros/multa);
// parcelado = principal + 10%, parcela mínima R$ 100, no máximo 18x.
export const PARCELA_MINIMA = 100;
export const MAX_PARCELAS = 18;
export const ACRESCIMO_PARCELADO = 0.10;

const brl = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function calcularOferta(principal: number) {
  const avista = Math.round(principal * 100) / 100;
  const total = avista * (1 + ACRESCIMO_PARCELADO);
  const parcelas = Math.min(MAX_PARCELAS, Math.floor(total / PARCELA_MINIMA + 1e-9));
  return parcelas >= 2
    ? { avista, parcelas, valorParcela: Math.round((total / parcelas) * 100) / 100 }
    : { avista, parcelas: 1, valorParcela: avista };
}

// mes = 1..12 (BRT). Em novembro a UME usa a chamada de Black Friday.
export function textoOferta(credor: 'ume' | 'odres_cred', principal: number, mes: number): string {
  const o = calcularOferta(principal);
  const parcelado = o.parcelas >= 2 ? ` ou parcele em até ${o.parcelas}x de R$ ${brl(o.valorParcela)}` : '';
  if (credor === 'odres_cred') {
    return `*Odres Cred referente ao seu telefone. Quite à vista por apenas R$ ${brl(o.avista)}${parcelado}${parcelado ? ' POR MÊS (mensal, não quinzenal)' : ''}. Pagou a 1ª parcela, seu aparelho é desbloqueado e seu nome sai do Serasa e SPC!*`;
  }
  const chamada = mes === 11 ? 'de BLACK FRIDAY de final de ano' : mes === 12 ? 'de final de ano' : 'para quitar seu débito';
  return `*UME com condições especiais ${chamada}. Quite à vista por R$ ${brl(o.avista)}${parcelado}. Quitou a dívida, seu crédito volta para novas compras!*`;
}

// Variável {{2}} do modelo odres_desbloqueio_aparelho_pix ("Condição disponível: {{2}}.").
// À vista + até 5 opções de parcelamento distribuídas até o máximo permitido, em linha única.
export function opcoesParcelas(maximo: number, quantidade = 5): number[] {
  if (maximo < 2) return [];
  if (maximo - 1 <= quantidade) return Array.from({ length: maximo - 1 }, (_, i) => i + 2);
  const set = new Set<number>();
  for (let k = 1; k <= quantidade; k++) set.add(Math.max(2, Math.round((maximo * k) / quantidade)));
  return [...set].sort((a, b) => a - b);
}

// Benefício informado logo após os valores; sem pontuação final porque o modelo fecha a frase com ponto.
export const BENEFICIO_ODRES = 'Pagou a 1ª parcela, destravou: seu telefone é desbloqueado e seu nome sai do Serasa e SPC';
export const BENEFICIO_UME = 'Quitou, voltou: ao concluir o pagamento da dívida, seu crédito UME é liberado de novo para novas compras';
export const BENEFICIO_QUITACAO_UME = 'Pagou, zerou: seu crédito UME é reabilitado para novas compras e você começa 2027 com o nome limpo';

// A Meta recusa variáveis com quebra de linha (erro 132018): marcadores na mesma linha.
function condicao(principal: number): { avista: string; parcelado: string } {
  const o = calcularOferta(principal);
  const avista = `à vista por R$ ${brl(o.avista)}`;
  if (o.parcelas < 2) return { avista, parcelado: '' };
  const total = o.avista * (1 + ACRESCIMO_PARCELADO);
  const linhas = opcoesParcelas(o.parcelas).map((n) => `• ${n}x de R$ ${brl(Math.round((total / n) * 100) / 100)}`);
  return { avista, parcelado: ` ou parcelado: ${linhas.join(' ')}` };
}

export function textoCondicaoOdres(principal: number): string {
  const c = condicao(principal);
  return `${c.avista}${c.parcelado}. ${c.parcelado ? 'As parcelas são mensais, não quinzenais. ' : ''}${BENEFICIO_ODRES}`;
}

// Variável {{2}} do modelo ume_notificacao_liberacao_credito_pix_1 ("Opções: {{2}}."): mesmos valores, benefício da UME.
export function textoCondicaoUme(principal: number): string {
  const c = condicao(principal);
  return `${c.avista}${c.parcelado}. ${BENEFICIO_UME}`;
}

// Lote de quitação da UME (saldos menores): destaca o valor à vista, que é o principal sem juros nem multa.
export function textoQuitacaoUme(principal: number): string {
  const c = condicao(principal);
  return `quitação ${c.avista}, sem juros e sem multa. ${BENEFICIO_QUITACAO_UME}${c.parcelado ? '. Se preferir, também é possível parcelar' : ''}`;
}
