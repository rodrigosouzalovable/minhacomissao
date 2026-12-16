import { requireCaller, callerCanAccessUmeCpf } from '../_shared/auth-guard.ts';
import { loginIndividualObrigatorio, sessaoUme, operadorDoToken, MSG_LOGIN_UME } from '../_shared/ume-sessao.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://esm.sh/zod@3.23.8';
import { umeApi, type UmeAmbiente } from '../_shared/ume-api.ts';
import { consultarUme, soDigitos } from '../_shared/ume-desconto.ts';
import { borrowerIdSftp } from '../_shared/ume-carteira.ts';
import { traduzirErroUme } from '../_shared/ume-erros.ts';
import { gerarBoletoCpf } from '../_shared/ume-cobranca.ts';
import { contaUmeDoUsuario, alvoUme, usaContaUnica } from '../_shared/ume-conta.ts';
import { verificarIdentidadeCobranca } from '../_shared/identidade-ume.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const idUme = z.string().regex(/^\d{1,19}$/);
const Body = z.object({
  acao: z.literal('gerar'),
  cpf: z.string().min(11).max(14),
  vencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  origem: z.enum(['atendente', 'iago']).default('atendente'),
  renegotiationId: idUme.optional(),
  paymentId: idUme.optional(),
  conversaId: z.string().uuid().nullish(),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  const __caller = await requireCaller(req, { user: 'any' });
  if (__caller instanceof Response) return __caller;
  const service = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  try {
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!jwt) return json({ error: 'não autenticado' }, 401);
    const { data: u } = await service.auth.getUser(jwt);
    if (!u?.user) return json({ error: 'não autenticado' }, 401);

    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
    const { cpf: cpfBruto, vencimento, origem, renegotiationId, paymentId, conversaId } = parsed.data;
    const cpf = soDigitos(cpfBruto);
    if (cpf.length !== 11) return json({ error: 'CPF inválido' }, 400);
    if (!(await callerCanAccessUmeCpf(__caller, cpf))) return json({ error: 'Sem permissão para este cliente' }, 403);
    if (conversaId) {
      const { data: contato, error } = await service.from('meta_whatsapp_contatos')
        .select('id, instancia_id, telefone, cpf, cpf_confirmado_em').eq('id', conversaId).maybeSingle();
      if (error || !contato) return json({ success: false, error: 'identidade_nao_confirmada', message: 'Conversa não encontrada para confirmar a identidade.' }, 403);
      const identidade = await verificarIdentidadeCobranca(service, { cpf, telefone: contato.telefone, contato });
      if (!identidade.ok) return json({ success: false, error: 'identidade_nao_confirmada', message: 'O CPF não está confirmado para o telefone desta conversa. Nenhum PIX ou boleto foi gerado.' }, 409);
    }

    const hoje = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
    if (vencimento < hoje) {
      const [a, m, d] = vencimento.split('-');
      return json({ success: false, error: 'vencimento_passado', message: `O 1º vencimento (${d}/${m}/${a}) já passou. Escolha hoje ou uma data futura e tente de novo.` }, 200);
    }

    const idSftp = await borrowerIdSftp(service, cpf);
    const consulta = idSftp ?? await consultarUme(service, cpf, { perfil: 'essencial', aguardarCache: false });
    if (!consulta.encontrado || !consulta.borrowerId) {
      return json({ success: false, error: 'cpf_nao_encontrado', message: 'CPF não localizado na base da UME.' });
    }

    const ambiente: UmeAmbiente = Deno.env.get('UME_PRD_LIBERADO') === 'true' ? 'prd' : 'dev';
    const conta = await contaUmeDoUsuario(service, u.user.id);
    const unica = usaContaUnica(conta);
    const sessao = origem === 'atendente' && !unica ? await sessaoUme(service, u.user.id, ambiente) : null;
    if (origem === 'atendente' && !unica && !sessao && await loginIndividualObrigatorio(service)) return json({ success: false, error: 'login_ume', message: MSG_LOGIN_UME });

    // Quando a tela informa os IDs recém-devolvidos pela efetivação, exige que eles
    // pertençam a um efetivamento autorizado e registrado para este mesmo CPF.
    if (conta === 'padrao' && (renegotiationId || paymentId)) {
      if (!renegotiationId || !paymentId) return json({ success: false, message: 'Identificadores da parcela incompletos.' }, 400);
      const { data: logs } = await service.from('ume_acordo_api_log').select('resposta')
        .eq('cpf', cpf).eq('acao', 'efetivar').eq('sucesso', true)
        .order('criado_em', { ascending: false }).limit(20);
      const autorizado = (logs ?? []).some((l) => {
        const r = l.resposta as any;
        return String(r?.renegotiationId ?? '') === renegotiationId
          && Array.isArray(r?.payments)
          && r.payments.some((p: any) => String(p?.paymentId ?? '') === paymentId);
      });
      if (!autorizado) return json({ success: false, message: 'A parcela informada não pertence ao último acordo autorizado deste CPF.' }, 403);
    }

    const alvo = alvoUme(ambiente, conta, sessao?.token);
    const t0 = Date.now();
    const r = await gerarBoletoCpf(service, alvo, {
      cpf,
      borrowerId: consulta.borrowerId,
      vencimento,
      renegotiationId,
      paymentIds: paymentId ? [paymentId] : undefined,
    });
    console.log('[ume-boleto]', { ambiente, ms: Date.now() - t0, status: r.status });

    if (!r.ok) {
      const d = r.data as any;
      const msg = String(d?.detail || d?.message || d?.error || d?.title || `ume_http_${r.status}`);
      return json({ success: false, error: msg, message: traduzirErroUme(msg, 'a geração do boleto', r.status) });
    }

    let d = r.data as Record<string, unknown>;
    // Somente a conta legada do parceiro ainda pode precisar da reemissão antiga.
    if (conta !== 'padrao' && sessao && String(d?.invoiceDueDate ?? vencimento).slice(0, 10) !== vencimento) {
      const ids = new Set<string>();
      for (const k of ['installmentIds', 'installmentsIds']) if (Array.isArray((d as any)?.[k])) (d as any)[k].forEach((x: unknown) => ids.add(String(x)));
      if (Array.isArray((d as any)?.installments)) (d as any).installments.forEach((x: any) => { if (x?.id != null) ids.add(String(x.id)); });
      if (ids.size) {
        const r2 = await umeApi.gerarBoletos(alvo, consulta.borrowerId, [...ids], vencimento, operadorDoToken(sessao.token, sessao.username));
        const d2 = r2.data as Record<string, unknown>;
        if (r2.ok && (d2?.pixCode || d2?.invoiceUrl)) d = d2;
      }
    }
    const boleto = {
      invoiceId: String(d.invoiceId ?? d.id ?? ''),
      valor: Number(d.invoiceTotalValue ?? d.amount ?? 0) || null,
      vencimento: String(d.invoiceDueDate ?? d.dueDate ?? vencimento).slice(0, 10),
      pixCode: String(d.pixCode ?? ''),
      invoiceUrl: String(d.invoiceUrl ?? ''),
      pixQrCodeUrl: String(d.pixQrCodeUrl ?? ''),
      barcode: String(d.barcode ?? ''),
      ambiente,
    };
    if (!boleto.pixCode && !boleto.invoiceUrl && !boleto.barcode) {
      return json({ success: false, error: 'pagamento_ausente', message: 'A UME não devolveu PIX nem boleto. Nenhuma cobrança foi enviada ao cliente.' });
    }

    await service.from('ume_boleto_log').insert({
      user_id: u.user.id,
      cpf,
      borrower_id: consulta.borrowerId,
      invoice_id: boleto.invoiceId || null,
      valor: boleto.valor,
      vencimento: boleto.vencimento,
      invoice_url: boleto.invoiceUrl || null,
      origem,
      ambiente,
      ume_username: sessao?.username ?? null,
    });

    return json({ success: true, boleto, nomeCliente: consulta.nome });
  } catch (e) {
    const msg = String((e as Error)?.message || e);
    console.error('[ume-boleto] erro', msg);
    if (msg === 'ume_login_expirado') return json({ success: false, error: 'login_ume', message: 'Sua sessão da UME expirou. ' + MSG_LOGIN_UME });
    return json({ success: false, error: msg }, 200);
  }
});
