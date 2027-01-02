// Fechamento automático de acordo pelo IAGO (somente UME e Odres Cred).
// Régua do Iago: à vista = principal; parcelado = principal +10%, 2–10x,
// parcela mínima R$100, 1º vencimento entre hoje e +10 dias (BRT).
// Qualquer recusa devolve ok:false e o IAGO transfere para um humano.
import { umeApi, type UmeAmbiente } from './ume-api.ts';
import { consultarUme } from './ume-desconto.ts';
import { notificarAdmin } from './notificar-admin.ts';
import { alvoUme, contaUmeDaInstancia } from './ume-conta.ts';
import { pagamentoRenegociacao } from './ume-cobranca.ts';
import { TETO_IAGO, escolhaAcimaTetoIago } from './limite-negociacao.ts';
import { fontePoliticaPortal } from './portal-fonte-politica.ts';
import type { PoliticaPortal } from './portal-politica.ts';
import { principalExatoIago } from './iago-principal.ts';

export const ADMIN_ACORDO_IAGO = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
export const CARTEIRA_IAGO: Record<string, 'ume' | 'odres_cred'> = { '201845262': 'ume', '217490215': 'odres_cred' };

const r2 = (v: number) => Math.round(v * 100) / 100;
export const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const br = (d: string) => d.split('-').reverse().join('/');
const addDias = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const addMeses = (d: string, n: number) => {
  const [y, m, day] = d.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
  dt.setUTCDate(Math.min(day, last));
  return dt.toISOString().slice(0, 10);
};
const pctComissao = (d: number) => d <= 0 ? 0 : d <= 60 ? 2 : d <= 90 ? 3 : d <= 180 ? 4 : d <= 360 ? 5 : d <= 720 ? 7 : 9;

export type PlanoAcordo =
  | { ok: true; parcelas: number; total: number; valores: number[]; vencimento: string }
  | { ok: false; motivo: string };

/** Regra pura: escolha do cliente ('à vista' | 'Nx') + data => plano validado. */
export function planoAcordoIago(escolha: string, principal: number, vencimento: string | null, hoje: string, politicaPortal?: PoliticaPortal): PlanoAcordo {
  if (!Number.isFinite(principal) || principal <= 0) return { ok: false, motivo: 'sem_principal' };
  if (!vencimento || vencimento < hoje || vencimento > addDias(hoje, 10)) return { ok: false, motivo: 'data_fora_prazo' };
  const e = String(escolha || '').toLowerCase();
  let n = 0;
  if (/vista/.test(e)) n = 1;
  else { const m = e.match(/^(\d{1,2})x$/); if (m) n = Number(m[1]); }
  if (!n) return { ok: false, motivo: 'escolha_indefinida' };
  if (n > TETO_IAGO) return { ok: false, motivo: 'parcelas_acima_teto' };
  // Só a proposta estruturada do portal usa sua política recalculada no servidor.
  // Negociações assistidas continuam com a régua própria do IAGO.
  const total = politicaPortal
    ? n === 1 ? politicaPortal.avista : politicaPortal.opcoes.find(p => p.quantidade === n)?.total
    : n === 1 ? r2(principal) : r2(principal * 1.1);
  if (total == null || !Number.isFinite(total) || total <= 0) return { ok: false, motivo: 'condicao_indisponivel' };
  const cents = Math.round(total * 100), each = Math.floor(cents / n);
  if (n > 1 && each < 10000) return { ok: false, motivo: 'parcela_minima' };
  const valores = Array.from({ length: n }, (_, i) => (i === n - 1 ? cents - each * (n - 1) : each) / 100);
  return { ok: true, parcelas: n, total, valores, vencimento };
}

export type ResultadoAcordoIago =
  | { ok: true; credor: string; nome: string; parcelas: number; valores: number[]; total: number; vencimento: string; pixCode: string; invoiceUrl: string; barcode?: string; acordoId: string | null }
  | { ok: false; motivo: string };

export function totalAcordoConfere(plano: { total: number }, esperado?: number): boolean {
  return esperado == null || r2(plano.total) === r2(esperado);
}

export async function efetivarAcordoIago(db: any, p: {
  cpf: string; escolha: string; vencimento: string | null; hoje: string; telefone: string; instanciaId: string | null;
  totalEsperado?: number;
  origemPortal?: boolean;
  confirmacaoAtual: () => Promise<boolean>;
}): Promise<ResultadoAcordoIago> {
  if (!await p.confirmacaoAtual()) return { ok: false, motivo: 'confirmacao_desatualizada' };
  if (escolhaAcimaTetoIago(p.escolha)) return { ok: false, motivo: 'parcelas_acima_teto' };
  const cpf = String(p.cpf || '').replace(/\D/g, '');
  if (cpf.length !== 11) return { ok: false, motivo: 'cpf_invalido' };
  const { data: ativos, error: erroAtivos } = await db.from('acordos').select('id').eq('cliente_cpf', cpf).eq('status', 'ativo').limit(1);
  if (erroAtivos) return { ok: false, motivo: 'acordos_indisponiveis' };
  if (ativos?.length) return { ok: false, motivo: 'acordo_existente' };

  const { data: cli } = await db.from('ume_carteira_clientes').select('borrower_id, nome, carteira').eq('cpf', cpf).maybeSingle();
  const credor = CARTEIRA_IAGO[String(cli?.carteira || '')];
  if (!cli?.borrower_id || !credor) return { ok: false, motivo: 'fora_carteira_ume_odres' };
  const { data: parc, error: erroParcelas } = await db.from('ume_carteira_parcelas').select('installment_id, vencimento, valor')
    .eq('cpf', cpf).eq('carteira', cli.carteira).order('vencimento').limit(501);
  if (erroParcelas || !parc?.length || parc.length > 500) return { ok: false, motivo: 'sem_parcelas' };

  const consulta = await consultarUme(db, cpf, { perfil: 'essencial', horasCache: 12, aguardarCache: true });
  const fontePortal = p.origemPortal ? await fontePoliticaPortal(db, cpf, credor, consulta, p.hoje) : null;
  if (fontePortal && (!fontePortal.parcelas.length || fontePortal.parcelas.length > 500)) return { ok: false, motivo: 'sem_parcelas_validas' };
  const parcelasOficiais = fontePortal?.parcelas ?? parc;
  const principal = p.origemPortal ? consulta?.valorSemJuros : principalExatoIago(consulta?.valorSemJuros ?? null, parc);
  const plano = planoAcordoIago(p.escolha, Number(principal), p.vencimento, p.hoje, fontePortal?.politica);
  if (!plano.ok) return plano;
  if (!totalAcordoConfere(plano, p.totalEsperado)) return { ok: false, motivo: 'condicoes_desatualizadas' };

  const ambiente: UmeAmbiente = Deno.env.get('UME_PRD_LIBERADO') === 'true' ? 'prd' : 'dev';
  const alvo = alvoUme(ambiente, await contaUmeDaInstancia(db, p.instanciaId));
  const corpo = {
    borrowerId: String(cli.borrower_id), installmentsIds: parcelasOficiais.map((x: any) => String(x.installment_id)),
    monetaryDiscount: 0, firstPaymentDueDate: plano.vencimento, numberOfPayments: plano.parcelas, interestRate: 0,
  };
  const sim = await umeApi.simularRenegociacao(alvo, corpo);
  const totalDebt = Number((sim.data as any)?.totalDebt);
  if (!sim.ok || !Number.isFinite(totalDebt) || plano.total > totalDebt) return { ok: false, motivo: 'ume_simulacao' };
  corpo.monetaryDiscount = r2(totalDebt - plano.total);
  if (!await p.confirmacaoAtual()) return { ok: false, motivo: 'confirmacao_desatualizada' };
  const fechado = await umeApi.fecharAcordo(alvo, corpo);
  await db.from('ume_acordo_api_log').insert({
    user_id: ADMIN_ACORDO_IAGO, cpf, borrower_id: corpo.borrowerId, ambiente, acao: 'efetivar', parcelas: plano.parcelas,
    primeiro_vencimento: plano.vencimento, desconto: corpo.monetaryDiscount, juros: 0, installment_ids: corpo.installmentsIds,
    sucesso: fechado.ok, resposta: { origem: 'iago', ...((fechado.data as object) ?? {}) },
  });
  if (!fechado.ok) return { ok: false, motivo: 'ume_fechamento' };

  const renegotiationId = String((fechado.data as any)?.renegotiationId ?? '');
  const pagamento1 = pagamentoRenegociacao(fechado.data, 1);
  const paymentId = String(pagamento1?.paymentId ?? '');
  const bol = renegotiationId && paymentId
    ? await umeApi.gerarBoletoAcordo(alvo, corpo.borrowerId, renegotiationId, [paymentId], plano.vencimento)
    : { status: 422, ok: false, data: { title: 'RENEGOTIATION_PAYMENT_NOT_FOUND', message: 'A UME não devolveu os identificadores da 1ª parcela.' } };
  const d = (bol.data ?? {}) as Record<string, unknown>;
  const pixCode = bol.ok ? String(d.pixCode ?? '') : '';
  const invoiceUrl = bol.ok ? String(d.invoiceUrl ?? '') : '';
  const barcode = bol.ok ? String(d.barcode ?? '') : '';
  const pagamentoValido = !!(pixCode || invoiceUrl || barcode);
  if (pagamentoValido) await db.from('ume_boleto_log').insert({
    user_id: ADMIN_ACORDO_IAGO, cpf, borrower_id: corpo.borrowerId, invoice_id: String(d.invoiceId ?? d.id ?? '') || null,
    valor: Number(d.invoiceTotalValue ?? 0) || null, vencimento: String(d.invoiceDueDate ?? plano.vencimento).slice(0, 10),
    invoice_url: invoiceUrl || null, origem: 'iago', ambiente,
  });

  const dias = Math.max(1, Math.floor((Date.parse(`${p.hoje}T00:00:00Z`) - Date.parse(`${parc[0].vencimento}T00:00:00Z`)) / 86400000));
  const pct = pctComissao(dias);
  const nome = String(cli.nome || consulta?.nome || 'CLIENTE').toUpperCase();
  const label = credor === 'ume' ? 'UME' : 'Odres Cred';
  let acordoId: string | null = null;
  const { data: ac, error } = await db.from('acordos').insert({
    user_id: ADMIN_ACORDO_IAGO, cliente_nome: nome, cliente_cpf: cpf, cliente_telefone: String(p.telefone || '').replace(/\D/g, '').slice(-13),
    valor_total: plano.total, parcelas: plano.parcelas, valor_parcela: plano.valores[0], data_primeiro_pagamento: plano.vencimento,
    dias_atraso: dias, percentual_comissao: pct, comissao_total: r2(plano.valores.reduce((s, v) => s + v * pct / 100, 0)),
    observacoes: `Acordo fechado pelo IAGO no WhatsApp (${label}) — ${ambiente.toUpperCase()}${pagamentoValido ? ' — PIX/boleto emitido, envio pendente' : ' — boleto pendente'}`,
    empresa: credor === 'ume' ? 'mundo_da_moda' : 'odres_cred', boleto_enviado: false, termo_formalizacao_status: 'pendente',
    ume_renegotiation_id: renegotiationId || null,
  }).select('id').single();
  if (error) console.error('[iago-acordo] lançamento', error.message);
  else {
    acordoId = ac.id;
    const { error: e2 } = await db.from('pagamentos').insert(plano.valores.map((v, i) => ({
      acordo_id: ac.id, numero_parcela: i + 1, data_prevista: addMeses(plano.vencimento, i), valor_parcela: v,
      comissao_parcela: r2(v * pct / 100), status: 'pendente',
      ume_payment_id: String(pagamentoRenegociacao(fechado.data, i + 1)?.paymentId ?? '') || null,
    })));
    if (e2) console.error('[iago-acordo] parcelas', e2.message);
  }

  const n = plano.parcelas;
  await notificarAdmin(db, {
    tipo: 'portal_acordo_emitido',
    chaveIdempotencia: `iago-acordo:${cpf}:${p.hoje}:${n}:${plano.total}`,
    umaVezPorChave: true,
    mensagem: [
      '🤖 *Novo acordo fechado pelo IAGO no WhatsApp!*', '',
      `👤 Cliente: ${nome}`, `📱 Telefone: ${p.telefone}`, `🏦 Credor: ${label}`,
      `💰 Negociação: ${n === 1 ? `À vista ${fmt(plano.total)}` : `${n}x de ${fmt(plano.valores[0])} — total ${fmt(plano.total)}`}`,
      `📅 1º vencimento: ${br(plano.vencimento)}`, `⏱️ Atraso: ${dias} dias (comissão ${pct}%)`,
      pagamentoValido ? '⚡ PIX/boleto emitido; envio na conversa ainda precisa ser confirmado.' : '⚠️ Acordo fechado, mas o boleto NÃO foi emitido — gerar manualmente.',
      acordoId ? '✅ Lançado no seu login em Meus Acordos.' : '⚠️ Falha ao lançar em Meus Acordos — lançar manualmente.',
    ].join('\n'),
  }).catch((e: unknown) => console.error('[iago-acordo] aviso', String(e)));

  return { ok: true, credor: label, nome, parcelas: n, valores: plano.valores, total: plano.total, vencimento: plano.vencimento, pixCode, invoiceUrl, barcode, acordoId };
}

export function mensagemAcordoIago(r: Extract<ResultadoAcordoIago, { ok: true }>, primeiroNome: string): string {
  const neg = r.parcelas === 1 ? `à vista de *${fmt(r.total)}*` : `em *${r.parcelas}x de ${fmt(r.valores[0])}*`;
  return [
    `Perfeito${primeiroNome ? `, ${primeiroNome}` : ''}! Seu acordo com a ${r.credor} ${neg} foi formalizado ✅`,
    `📅 *Vencimento da 1ª parcela:* ${br(r.vencimento)}`,
    r.parcelas > 1 ? 'As demais parcelas vencem mensalmente no mesmo dia (ou no último dia do mês, quando necessário).' : null,
    r.pixCode ? `\n🔑 *PIX copia e cola:*\n${r.pixCode}` : null,
    r.invoiceUrl ? `\n📄 *Boleto (PDF):* ${r.invoiceUrl}` : null,
    !r.invoiceUrl && r.barcode ? `\n📄 *Linha digitável do boleto:*\n${r.barcode}` : null,
    '\nAssim que pagar, me avise por aqui! 🙏',
  ].filter(Boolean).join('\n');
}

/** Mensagem enviada logo após o PIX/boleto, com o portal de cada credor. */
export function mensagemPosPixIago(r: Extract<ResultadoAcordoIago, { ok: true }>): string | null {
  if (!r.pixCode && !r.invoiceUrl && !r.barcode) return null;
  if (r.credor === 'Odres Cred') return [
    'Assim que realizar o pagamento, me encaminhe o comprovante por gentileza para agilizarmos a liberação do seu telefone.',
    '', '✅ *Pagando via PIX, seu telefone é desbloqueado em até 2h!*',
    '', '🌐 Você também pode acompanhar seu acordo pelo nosso portal de negociação: meusacordos.com.br/odrescred',
    '', 'Por lá, você consegue conferir seus pagamentos e emitir 2ª via de boletos/PIX.',
  ].join('\n');
  if (r.credor === 'UME') return [
    'Você também pode acompanhar seu acordo pelo nosso portal: https://meusacordos.com.br/',
    '', 'Por lá, você consegue acompanhar seus pagamentos e emitir 2ª via do pix.',
  ].join('\n');
  return null;
}
