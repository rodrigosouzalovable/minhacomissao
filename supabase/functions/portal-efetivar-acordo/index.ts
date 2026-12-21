import { fontePoliticaPortal } from '../_shared/portal-fonte-politica.ts';
// Autoatendimento público do portal (UME / Odres Cred): o cliente confirma a condição,
import { empresaDoPortal } from './empresa.ts';
// o acordo é fechado na UME, o PIX/boleto da 1ª parcela é emitido e o acordo é lançado
// no login do administrador, que recebe aviso no WhatsApp. Qualquer recusa devolve
// fallback:true para o portal oferecer o WhatsApp com a proposta pronta.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.88.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3.23.8';
import { umeApi, type UmeAmbiente } from '../_shared/ume-api.ts';
import { consultarUme } from '../_shared/ume-desconto.ts';
import { notificarAdmin } from '../_shared/notificar-admin.ts';
import { enviarConfirmacaoPortal } from '../_shared/portal-confirmacao-cliente.ts';
import { usaOdres0202, confirmacaoExclusiva0202, ehFimDeSemanaBRT, ehDepoisDas17BRT, enviarPeloOdres0202, textoConfirmacaoOdres } from '../_shared/odres-0202.ts';
import { pagamentoRenegociacao } from '../_shared/ume-cobranca.ts';

const ADMIN_USER_ID = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
const CARTEIRA: Record<'ume' | 'odres_cred', string> = { ume: '201845262', odres_cred: '217490215' };
const json = (b: unknown) => new Response(JSON.stringify(b), { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const fallback = (message: string, motivo: string) => { console.log('[portal-efetivar] recusa', motivo); return json({ success: false, fallback: true, motivo, message }); };
const recusa = (message: string, motivo: string) => { console.log('[portal-efetivar] recusa', motivo); return json({ success: false, motivo, message }); };
const r2 = (v: number) => Math.round(v * 100) / 100;
const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const br = (d: string) => d.split('-').reverse().join('/');
const addMonths = (d: string, n: number) => { const [y, m, day] = d.split('-').map(Number); const dt = new Date(Date.UTC(y, m - 1 + n, 1)); const last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate(); dt.setUTCDate(Math.min(day, last)); return dt.toISOString().slice(0, 10); };
const pctComissao = (d: number) => d <= 0 ? 0 : d <= 60 ? 2 : d <= 90 ? 3 : d <= 180 ? 4 : d <= 360 ? 5 : d <= 720 ? 7 : 9;

const Body = z.object({
  cpf: z.string().transform((v) => v.replace(/\D/g, '')).refine((v) => v.length === 11),
  credor: z.enum(['ume', 'odres_cred']),
  modo: z.enum(['avista', 'parcelado']),
  parcelas: z.number().int().min(1).max(250),
  totalConfirmado: z.number().finite().positive(),
  primeiroVencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  telefone: z.string().transform((v) => v.replace(/\D/g, '')).refine((v) => v.length >= 10 && v.length <= 13),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const NAO = 'Não conseguimos concluir seu acordo automaticamente. Fale com nossa equipe no WhatsApp para formalizar esta proposta.';
  try {
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) { console.log('[portal-efetivar] recusa dados_invalidos', JSON.stringify(parsed.error.flatten().fieldErrors)); return json({ success: false, motivo: 'dados_invalidos', message: 'Confira os dados informados (telefone com DDD e data).' }); }
    const b = parsed.data;
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const db = createClient(Deno.env.get('SUPABASE_URL')!, key, { auth: { persistSession: false } });

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const dig = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${key}:portal-efetivar:${ip}:${b.cpf}`));
    const chave = Array.from(new Uint8Array(dig), (v) => v.toString(16).padStart(2, '0')).join('');
    const { data: ok } = await db.rpc('portal_reservar_consulta', { p_chave: chave });
    if (ok !== true) return recusa('Muitas tentativas em pouco tempo. Aguarde alguns minutos.', 'limite_tentativas');

    // Data: de hoje até 10 dias corridos após a efetivação — BRT
    const hoje = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
    const max = new Date(Date.parse(`${hoje}T00:00:00Z`) + 10 * 86400000).toISOString().slice(0, 10);
    if (b.primeiroVencimento < hoje || b.primeiroVencimento > max) return recusa('Escolha uma data de pagamento em até 10 dias.', 'data_fora_prazo');

    // Já existe acordo ativo na nossa base → atendimento humano
    const { data: ativos, error: ativosErro } = await db.from('acordos').select('id').eq('cliente_cpf', b.cpf).eq('status', 'ativo').limit(1);
    if (ativosErro) return recusa('Não conseguimos conferir as negociações existentes. Tente novamente.', 'acordos_indisponiveis');
    if (ativos?.length) return fallback('Já existe uma negociação em andamento para o seu CPF. Fale com nossa equipe para formalizar a nova proposta.', 'acordo_existente');

    const { data: cli } = await db.from('ume_carteira_clientes').select('borrower_id, nome, carteira, telefone, telefones').eq('cpf', b.cpf).maybeSingle();
    // Usa a carteira real do SFTP (UME e Odres usam a mesma API UME e o mesmo borrowerId)
    const credorReal = (Object.keys(CARTEIRA) as Array<'ume' | 'odres_cred'>).find((k) => CARTEIRA[k] === cli?.carteira);
    if (!cli?.borrower_id || !credorReal) { console.log('[portal-efetivar] carteira', b.credor, cli?.carteira ?? 'nenhuma'); return fallback(NAO, 'fora_carteira'); }
    if (credorReal !== b.credor) return recusa('Atualize a consulta para conferir o credor correto.', 'credor_divergente');

    // Principal recalculado no servidor (nunca confia no valor do navegador)
    const consulta = await consultarUme(db, b.cpf, { perfil: 'essencial', horasCache: 12, aguardarCache: true });
    const principal = Number(consulta?.valorSemJuros);
    if (!Number.isFinite(principal) || principal <= 0) return fallback(NAO, 'sem_principal');
    const { politica, parcelas: parc } = await fontePoliticaPortal(db, b.cpf, credorReal, consulta, hoje);
    if (!parc.length || parc.length > 500) return fallback(NAO, 'sem_parcelas_validas');
    const n = b.modo === 'avista' ? 1 : b.parcelas;
    const total = b.modo === 'avista' ? politica.avista : politica.opcoes.find(p => p.quantidade === n)?.total;
    if (total == null) return fallback(politica.descricao + ' Fale com nossa equipe para conferir sua condição.', 'condicao_indisponivel');
    if (Math.round(total * 100) !== Math.round(b.totalConfirmado * 100)) return recusa('A condição mudou. Atualize a consulta e confira o valor antes de confirmar.', 'total_divergente');
    if (b.modo === 'parcelado' && (n < 2 || Math.floor(Math.round(total * 100) / n) < 10000)) return recusa('Cada parcela precisa ser de pelo menos R$ 100.', 'parcela_minima');

    const ambiente: UmeAmbiente = Deno.env.get('UME_PRD_LIBERADO') === 'true' ? 'prd' : 'dev';
    const corpo = { borrowerId: String(cli.borrower_id), installmentsIds: parc.map((p) => String(p.installment_id)), monetaryDiscount: 0, firstPaymentDueDate: b.primeiroVencimento, numberOfPayments: n, interestRate: 0 };
    const base = await umeApi.simularRenegociacao(ambiente, corpo);
    const totalDebt = Number((base.data as Record<string, unknown> | null)?.totalDebt);
    if (!base.ok || !Number.isFinite(totalDebt) || total > totalDebt) {
      console.log('[portal-efetivar] simulação recusada', base.status, totalDebt, total, JSON.stringify(base.data).slice(0, 300));
      return fallback(NAO, 'ume_simulacao');
    }
    corpo.monetaryDiscount = r2(totalDebt - total);
    const fechado = await umeApi.fecharAcordo(ambiente, corpo);
    await db.from('ume_acordo_api_log').insert({ user_id: ADMIN_USER_ID, cpf: b.cpf, borrower_id: corpo.borrowerId, ambiente, acao: 'efetivar', parcelas: n, primeiro_vencimento: b.primeiroVencimento, desconto: corpo.monetaryDiscount, juros: 0, installment_ids: corpo.installmentsIds, sucesso: fechado.ok, resposta: { origem: 'portal', ...(fechado.data as object ?? {}) } as never });
    if (!fechado.ok) {
      console.log('[portal-efetivar] fechamento recusado', fechado.status, JSON.stringify(fechado.data).slice(0, 300));
      return fallback('Identificamos uma negociação anterior para o seu CPF que precisa ser liberada pela nossa equipe. Fale conosco no WhatsApp para formalizar esta proposta.', 'ume_fechamento');
    }

    // PIX/boleto da 1ª parcela do acordo recém-criado. A API nova não permite
    // mais pedir uma cobrança genérica só pelo cliente: exige acordo + pagamento.
    const renegotiationId = String((fechado.data as Record<string, unknown> | null)?.renegotiationId ?? '');
    const pagamento1 = pagamentoRenegociacao(fechado.data, 1);
    const paymentId = String(pagamento1?.paymentId ?? '');
    const bol = renegotiationId && paymentId
      ? await umeApi.gerarBoletoAcordo(ambiente, corpo.borrowerId, renegotiationId, [paymentId], b.primeiroVencimento)
      : { status: 422, ok: false, data: { title: 'RENEGOTIATION_PAYMENT_NOT_FOUND', message: 'A UME não devolveu os identificadores da 1ª parcela.' } };
    const d = (bol.data ?? {}) as Record<string, unknown>;
    if (!bol.ok) console.warn('[portal-efetivar] boleto recusado pela UME', bol.status, JSON.stringify(bol.data).slice(0, 300));
    const boletoBruto = bol.ok ? { valor: Number(d.invoiceTotalValue ?? d.amount ?? 0) || null, vencimento: String(d.invoiceDueDate ?? d.dueDate ?? b.primeiroVencimento), pixCode: String(d.pixCode ?? ''), invoiceUrl: String(d.invoiceUrl ?? ''), pixQrCodeUrl: String(d.pixQrCodeUrl ?? ''), barcode: String(d.barcode ?? '') } : null;
    const boleto = boletoBruto && (boletoBruto.pixCode || boletoBruto.invoiceUrl || boletoBruto.barcode) ? boletoBruto : null;
    if (bol.ok && !boleto) console.warn('[portal-efetivar] UME respondeu sem meio de pagamento');
    if (boleto) await db.from('ume_boleto_log').insert({ user_id: ADMIN_USER_ID, cpf: b.cpf, borrower_id: corpo.borrowerId, invoice_id: String(d.invoiceId ?? d.id ?? '') || null, valor: boleto.valor, vencimento: boleto.vencimento, invoice_url: boleto.invoiceUrl || null, origem: 'atendente', ambiente });

    // Lançamento no login do administrador
    const dias = Math.max(1, Math.floor((Date.parse(`${hoje}T00:00:00Z`) - Date.parse(`${parc[0].vencimento}T00:00:00Z`)) / 86400000));
    const pct = pctComissao(dias);
    const cents = Math.round(total * 100), each = Math.floor(cents / n);
    const valores = Array.from({ length: n }, (_, i) => (i === n - 1 ? cents - each * (n - 1) : each) / 100);
    const nome = String(cli.nome || consulta?.nome || 'CLIENTE').toUpperCase();
    const label = credorReal === 'ume' ? 'UME' : 'Odres Cred';
    let acordoId: string | null = null;
    const { data: acordo, error } = await db.from('acordos').insert({
      user_id: ADMIN_USER_ID, cliente_nome: nome, cliente_cpf: b.cpf, cliente_telefone: b.telefone,
      valor_total: total, parcelas: n, valor_parcela: valores[0], data_primeiro_pagamento: b.primeiroVencimento,
      dias_atraso: dias, percentual_comissao: pct, comissao_total: r2(valores.reduce((s, v) => s + v * pct / 100, 0)),
      observacoes: `Acordo fechado pelo cliente no portal (${label}) — ${ambiente.toUpperCase()}${boleto ? ' — PIX/boleto emitido' : ' — boleto pendente'}`,
      empresa: empresaDoPortal(credorReal), boleto_enviado: !!boleto, termo_formalizacao_status: 'pendente',
      ume_renegotiation_id: renegotiationId || null,
    }).select('id').single();
    if (error) console.error('[portal-efetivar] lançamento', error.message);
    else {
      acordoId = acordo.id;
      const { error: e2 } = await db.from('pagamentos').insert(valores.map((v, i) => ({
        acordo_id: acordo.id,
        numero_parcela: i + 1,
        data_prevista: addMonths(b.primeiroVencimento, i),
        valor_parcela: v,
        comissao_parcela: r2(v * pct / 100),
        status: 'pendente',
        ume_payment_id: String(pagamentoRenegociacao(fechado.data, i + 1)?.paymentId ?? '') || null,
      })));
      if (e2) console.error('[portal-efetivar] parcelas', e2.message);
    }

    const negoc = n === 1 ? `à vista ${money(total)}` : `${n}x de ${money(valores[0])} (total ${money(total)})`;
    const textoCliente = [
      `Olá, ${nome.split(' ')[0]}! Seu acordo com a ${label} foi registrado com sucesso pelo portal.`, '',
      `💰 Negociação: ${negoc}`, `📅 1º vencimento: ${br(b.primeiroVencimento)}`,
      ...(boleto?.pixCode ? ['', '*PIX copia e cola da 1ª parcela:*', boleto.pixCode] : []),
      ...(boleto?.invoiceUrl ? ['', `📄 Boleto: ${boleto.invoiceUrl}`] : []),
      ...(!boleto?.invoiceUrl && boleto?.barcode ? ['', '*Linha digitável do boleto:*', boleto.barcode] : []),
      ...(credorReal !== 'ume' ? ['', 'Pagando via PIX, o desbloqueio do telefone ocorre em até 2 horas.'] : []),
      '', 'Qualquer dúvida, é só responder esta mensagem.',
    ].join('\n');
    let conf: { ok: boolean; motivo: string } = { ok: false, motivo: 'nao_tentado' };
    // Após 17h (BRT) toda confirmação do portal (UME e Odres) sai pelo 0202, sem reserva Meta.
    const apos17 = ehDepoisDas17BRT();
    // À vista ou parcela acima de R$ 300,00: sempre e só pelo 0202 (UME e Odres).
    const exclusiva = confirmacaoExclusiva0202({ parcelas: n, valorParcela: valores[0] });
    const soPor0202 = apos17 || exclusiva || (credorReal !== 'ume' && ehFimDeSemanaBRT());
    if (apos17 || exclusiva || (credorReal !== 'ume' && usaOdres0202(b.cpf))) {
      const textos = credorReal !== 'ume'
        ? textoConfirmacaoOdres({ nome, parcelas: n, valorParcela: valores[0], total, vencimento: b.primeiroVencimento, pixCode: boleto?.pixCode, invoiceUrl: boleto?.invoiceUrl })
        : (boleto?.pixCode ? [textoCliente.replace(/\n\n\*PIX copia e cola da 1ª parcela:\*\n[^\n]*/, ''), String(boleto.pixCode).trim()] : [textoCliente]);
      conf = await enviarPeloOdres0202(db, b.telefone, textos).catch((e) => ({ ok: false, motivo: String(e) }));
      if (conf.ok && !boleto?.pixCode && boleto?.barcode && !boleto?.invoiceUrl) conf = await enviarPeloOdres0202(db, b.telefone, [`Linha digitável do boleto: ${boleto.barcode}`]).catch((e) => ({ ok: false, motivo: String(e) }));
      console.log('[portal-efetivar] confirmação 0202', conf);
    }
    if (!conf.ok && !soPor0202) conf = await enviarConfirmacaoPortal(db, b.telefone, { nome, parcelas: n, valorParcela: valores[0], vencimento: b.primeiroVencimento, credor: String(credorReal || label), cpf: b.cpf }).catch((e) => ({ ok: false, motivo: String(e) }));
    console.log('[portal-efetivar] confirmação cliente', conf);
    const cpfFmt = b.cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
    await notificarAdmin(db, {
      tipo: 'portal_acordo_emitido',
      chaveIdempotencia: `portal-acordo:${b.cpf}:${hoje}:${n}:${total}`,
      umaVezPorChave: true,
      mensagem: [
        '🔔 *Novo acordo fechado pelo portal!*', '',
        `👤 Cliente: ${nome}`, `📄 CPF: ${cpfFmt}`, `📱 Telefone: ${b.telefone}`, `🏦 Credor: ${label}`,
        `💰 Negociação: ${n === 1 ? `À vista ${money(total)}` : `${n}x de ${money(valores[0])}${valores[n - 1] !== valores[0] ? ` (última ${money(valores[n - 1])})` : ''} — total ${money(total)}`}`,
        `📌 Principal: ${money(r2(principal))}`, `📅 1º vencimento: ${br(b.primeiroVencimento)}`, `⏱️ Atraso: ${dias} dias (comissão ${pct}%)`,
        `${boleto ? '⚡ PIX/boleto da 1ª parcela emitido e exibido ao cliente.' : '⚠️ Acordo fechado, mas o boleto NÃO foi emitido — gerar manualmente.'}`,
        conf.ok ? (conf.motivo === 'odres_0202' ? '📲 Confirmação enviada pelo número 62 98181-0202.' : '📲 Confirmação enviada à Meta (se não for entregue, o sistema tenta outro número e avisa).') : `⚠️ Confirmação NÃO enviada ao cliente (${conf.motivo}) — enviar manualmente.`,
        acordoId ? '✅ Lançado no seu login em Meus Acordos.' : '⚠️ Falha ao lançar em Meus Acordos — lançar manualmente.',
      ].join('\n'),
    }).catch((e) => console.error('[portal-efetivar] aviso', String(e)));

    return json({ success: true, nome, credor: label, total, parcelas: valores, primeiroVencimento: b.primeiroVencimento, boleto });
  } catch (e) {
    console.error('[portal-efetivar] erro', String((e as Error)?.message || e));
    return fallback(NAO, 'erro');
  }
});
