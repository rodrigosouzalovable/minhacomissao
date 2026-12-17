// Atendente: localiza a próxima parcela em aberto (preferindo a atrasada) do acordo
// ativo UME/Odres do CPF e gera o PIX/boleto atualizado pela API oficial da UME.
// Não envia nada: o atendente aprova o envio na tela.
import { requireCaller, callerCanAccessUmeCpf, asCaller } from '../_shared/auth-guard.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://esm.sh/zod@3.23.8';
import { type UmeAmbiente } from '../_shared/ume-api.ts';
import { traduzirErroUme } from '../_shared/ume-erros.ts';
import { consultarUme } from '../_shared/ume-desconto.ts';
import { gerarBoletoCpf, vencimentoParaCobranca } from '../_shared/ume-cobranca.ts';
import { loginIndividualObrigatorio, sessaoUme, MSG_LOGIN_UME } from '../_shared/ume-sessao.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const Body = z.object({ cpf: z.string().min(11).max(14), vencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), conversaId: z.string().uuid().nullish() });

import { contaUmeDoUsuario, alvoUme, usaContaUnica } from '../_shared/ume-conta.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  const caller = await requireCaller(req, { user: 'any' });
  if (caller instanceof Response) return caller;
  try {
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
    const cpf = parsed.data.cpf.replace(/\D/g, '');
    if (cpf.length !== 11) return json({ error: 'CPF inválido' }, 400);
    if (!(await callerCanAccessUmeCpf(caller, cpf))) return json({ success: false, message: 'Sem permissão para este cliente' }, 403);

    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const rls = asCaller(caller);
    const fmtCpf = `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
    const { data: acordos } = await rls.from('acordos').select('id, cliente_nome, criado_em, ume_renegotiation_id')
      .in('cliente_cpf', [cpf, fmtCpf]).eq('status', 'ativo').order('criado_em', { ascending: false }).limit(1);
    const acordo = acordos?.[0];
    const hoje = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
    const escolhido = parsed.data.vencimento;
    if (escolhido && escolhido < hoje) return json({ success: false, message: 'A data de vencimento não pode ser anterior a hoje.' });
    const ambiente: UmeAmbiente = Deno.env.get('UME_PRD_LIBERADO') === 'true' ? 'prd' : 'dev';
    const conta = await contaUmeDoUsuario(db, caller.userId);
    const unica = usaContaUnica(conta);
    const sessao = caller.userId && !unica ? await sessaoUme(db, caller.userId, ambiente) : null;
    if (!sessao && !unica && await loginIndividualObrigatorio(db)) return json({ success: false, error: 'login_ume', message: MSG_LOGIN_UME });
    const alvo = alvoUme(ambiente, conta, sessao?.token);
    const { data: cliSftp } = await db.from('ume_carteira_clientes').select('borrower_id, nome, carteira').eq('cpf', cpf).maybeSingle();
    let cli: { borrower_id: string; nome: string | null; carteira: string | null } | null = cliSftp?.borrower_id ? cliSftp as any : null;
    let online = false;
    if (!cli) {
      // Fora do SFTP: localiza o cliente direto na consulta online da UME.
      const c = await consultarUme(db, cpf, { perfil: 'essencial', aguardarCache: false }).catch(() => null);
      if (!c?.encontrado || !c.borrowerId) return json({ success: false, message: 'Cliente não localizado na UME para este CPF.' });
      cli = { borrower_id: c.borrowerId, nome: c.nome || null, carteira: null };
      online = true;
    }

    const registrar = (b: { invoiceId: string; valor: number | null; vencimento: string; invoiceUrl: string }) => db.from('ume_boleto_log').insert({ user_id: caller.userId, cpf, borrower_id: String(cli!.borrower_id), invoice_id: b.invoiceId || null, valor: b.valor, vencimento: b.vencimento, invoice_url: b.invoiceUrl || null, origem: 'atendente', ambiente, ume_username: sessao?.username ?? null });

    // As duas contas usam a API v2 e escolhem explicitamente entre parcela de
    // acordo e parcela original. Nenhuma tenta a rota antiga ou troca de assessoria.
    let parcelaOriginalNova: any = null;
    let totalOriginalNovo = 1;
    if (!acordo && !online) {
      let q = db.from('ume_carteira_parcelas').select('installment_id, contrato, vencimento, valor').eq('cpf', cpf);
      if (cli!.carteira) q = q.eq('carteira', cli!.carteira);
      const { data } = await q.order('vencimento').limit(500);
      parcelaOriginalNova = data?.[0] ?? null;
      totalOriginalNovo = (data ?? []).filter((x: any) => x.contrato === parcelaOriginalNova?.contrato).length || 1;
    }
    const listaIds = parcelaOriginalNova?.installment_id ? [String(parcelaOriginalNova.installment_id)] : undefined;
    let parcelaNova: any = null;
    let totalNovas = 0;
    if (acordo) {
      const { data: ps } = await rls.from('pagamentos').select('numero_parcela, valor_parcela, data_prevista')
        .eq('acordo_id', acordo.id).neq('status', 'pago').order('numero_parcela', { ascending: true });
      if (!ps?.length) return json({ success: false, message: 'Todas as parcelas deste acordo constam como pagas.' });
      parcelaNova = ps[0];
      totalNovas = ps.length;
    }
    const dataParcelaNova = parcelaNova?.data_prevista ?? parcelaOriginalNova?.vencimento;
    const vencimentoNova = vencimentoParaCobranca(escolhido, dataParcelaNova, hoje);
    const r = await gerarBoletoCpf(db, alvo, {
      cpf,
      borrowerId: String(cli!.borrower_id),
      vencimento: vencimentoNova,
      acordoId: acordo?.id,
      numeroParcela: parcelaNova ? Number(parcelaNova.numero_parcela) : undefined,
      installmentIds: listaIds,
    });
    if (!r.ok) {
      const d = r.data as any;
      const msg = String(d?.detail || d?.message || d?.title || `ume_http_${r.status}`);
      return json({ success: false, message: traduzirErroUme(msg, 'a atualização da parcela', r.status) });
    }
    const d = r.data as any;
    const boleto = {
      invoiceId: String(d.invoiceId ?? d.id ?? ''), valor: Number(d.invoiceTotalValue ?? d.amount ?? 0) || null,
      vencimento: String(d.invoiceDueDate ?? d.dueDate ?? vencimentoNova).slice(0, 10), pixCode: String(d.pixCode ?? ''),
      invoiceUrl: String(d.invoiceUrl ?? ''), pixQrCodeUrl: String(d.pixQrCodeUrl ?? ''), barcode: String(d.barcode ?? ''), ambiente,
    };
    if (!boleto.pixCode && !boleto.invoiceUrl && !boleto.barcode) return json({ success: false, message: 'A UME não devolveu PIX nem boleto.' });
    await registrar(boleto);
    return json({
      divergente: !!escolhido && boleto.vencimento !== escolhido,
      success: true,
      origem: acordo ? 'acordo' : 'compra_original',
      contrato: parcelaOriginalNova?.contrato ?? null,
      boleto,
      atrasada: dataParcelaNova ? String(dataParcelaNova) < hoje : true,
      nome: acordo?.cliente_nome ?? cli!.nome ?? '',
      parcela: parcelaNova
        ? { numero: Number(parcelaNova.numero_parcela), total: totalNovas, valorOriginal: Number(parcelaNova.valor_parcela), vencimentoOriginal: String(parcelaNova.data_prevista) }
        : { numero: 1, total: totalOriginalNovo, valorOriginal: parcelaOriginalNova ? Number(parcelaOriginalNova.valor) : null, vencimentoOriginal: parcelaOriginalNova?.vencimento ?? null },
    });
  } catch (e) {
    console.error('[ume-parcela-atraso]', String((e as Error)?.message || e));
    if (String((e as Error)?.message) === 'ume_login_expirado') return json({ success: false, error: 'login_ume', message: 'Sua sessão da UME expirou. ' + MSG_LOGIN_UME });
    return json({ success: false, message: 'Não foi possível atualizar a parcela agora.' });
  }
});
