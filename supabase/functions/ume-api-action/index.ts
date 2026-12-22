import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://esm.sh/zod@3.23.8';
import { obterTokenUme, umeApi, type UmeAmbiente } from '../_shared/ume-api.ts';
import { requireCaller, asCaller } from '../_shared/auth-guard.ts';
import { contaUmeDoUsuario, alvoUme } from '../_shared/ume-conta.ts';
import { encontrarAcordoOficial } from '../_shared/ume-vinculo.ts';
import { respostaErroCobrancaUme } from '../_shared/ume-erros.ts';
import { podeGerirUltimo, ultimoAcordo, confirmarQuebra } from './ultimo-acordo.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const idParcela = z.union([z.string().min(1).max(30), z.number().int()]);
const reneg = z.object({
  borrowerId: z.string().min(1).max(100),
  installmentsIds: z.array(idParcela).max(200),
  monetaryDiscount: z.number().min(0),
  firstPaymentDueDate: data,
  numberOfPayments: z.number().int().min(1).max(60),
  interestRate: z.number().min(0),
});
const Body = z.discriminatedUnion('acao', [
  z.object({ acao: z.literal('consultar_ultimo'), cpf: z.string().regex(/^\d{11}$/), empresa: z.enum(['mundo_da_moda', 'odres_cred']) }),
  z.object({ acao: z.literal('quebrar_ultimo'), cpf: z.string().regex(/^\d{11}$/), empresa: z.enum(['mundo_da_moda', 'odres_cred']), renegotiationId: z.string().regex(/^\d{1,19}$/), confirmar: z.literal(true) }),
  z.object({ acao: z.literal('buscar_vinculo'), acordoId: z.string().uuid(), confirmar: z.boolean().default(false), renegotiationId: z.string().regex(/^\d{1,19}$/).optional() }),
  z.object({ acao: z.literal('quebrar_oficial'), acordoId: z.string().uuid(), confirmar: z.literal(true) }),
  z.object({ acao: z.literal('testar_conexao'), conta: z.enum(['padrao', 'amaral']).default('padrao') }),
  z.object({ acao: z.literal('simular_boletos'), borrowerId: z.string().min(1).max(100), idsOrdem: z.array(z.union([z.string(), z.number()])).min(1).max(50), data }),
  z.object({ acao: z.literal('gerar_boletos'), borrowerId: z.string().min(1).max(100), installmentsIds: z.array(idParcela).min(1).max(200), dueDate: data }),
  z.object({ acao: z.literal('simular_renegociacao'), ...reneg.shape }),
  z.object({ acao: z.literal('fechar_acordo'), confirmar: z.literal(true), ...reneg.shape }),
]);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  const caller = await requireCaller(req, { user: 'admin', corsHeaders });
  if (caller instanceof Response) return caller;
  if (caller.kind !== 'user' || !caller.isAdmin) return json({ error: 'apenas administradores autenticados' }, 403);
  const service = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  try {
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!jwt) return json({ error: 'não autenticado' }, 401);
    const { data: u } = await service.auth.getUser(jwt);
    if (!u?.user) return json({ error: 'não autenticado' }, 401);
    const { data: isAdmin } = await service.rpc('has_role', { _user_id: u.user.id, _role: 'admin' });
    if (isAdmin !== true) return json({ error: 'apenas administradores' }, 403);

    const raw = await req.json().catch(() => ({}));
    // Fase de homologação: somente DEV. Produção só quando liberada explicitamente.
    const ambiente: UmeAmbiente = raw?.ambiente === 'prd' && Deno.env.get('UME_PRD_LIBERADO') === 'true' ? 'prd' : 'dev';
    const parsed = Body.safeParse(raw);
    if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
    const b = parsed.data;

    if (b.acao === 'consultar_ultimo' || b.acao === 'quebrar_ultimo') {
      if (!podeGerirUltimo(caller.userId, caller.isAdmin)) return json({ success: false, message: 'Disponível somente para o proprietário administrador.' }, 403);
      if (Deno.env.get('UME_PRD_LIBERADO') !== 'true') return json({ success: false, message: 'Produção UME não liberada. Nenhum acordo foi alterado.' });
      const conta = await contaUmeDoUsuario(service, caller.userId);
      if (conta !== 'padrao') return json({ success: false, message: 'Esta operação não utiliza contas de parceiros.' }, 403);
      const { data: clientes, error: erroCliente } = await service.from('ume_carteira_clientes').select('borrower_id')
        .eq('cpf', b.cpf).eq('carteira', b.empresa === 'odres_cred' ? '217490215' : '201845262').order('data_lote', { ascending: false }).limit(2);
      const customerId = String(clientes?.[0]?.borrower_id ?? '');
      if (erroCliente || !/^\d+$/.test(customerId) || clientes?.some(c => String(c.borrower_id) !== customerId)) return json({ success: false, message: 'Não foi possível comprovar o CPF e o credor na carteira. Nenhum acordo foi alterado.' });
      const alvo = alvoUme('prd', conta);
      const consulta = await umeApi.consultarAcordos(alvo, customerId);
      if (!consulta.ok) return json(respostaErroCobrancaUme(consulta, 'a consulta de acordos'));
      const oficiais = (consulta.data as any)?.renegotiations;
      if (!Array.isArray(oficiais)) return json({ success: false, message: 'A UME não devolveu uma lista válida de acordos.' });
      const oficial = ultimoAcordo(oficiais, customerId);
      const resumo = (r: any) => r ? { renegotiationId: String(r.renegotiationId), status: r.status, createdAt: r.createdAt ?? null,
        totalAmount: r.totalAmount ?? null, payments: Array.isArray(r.payments) ? r.payments.map((p: any) => ({ number: p.number, amount: p.amount, dueDate: p.dueDate, status: p.status, isDownPayment: p.isDownPayment === true })) : [] } : null;
      if (b.acao === 'consultar_ultimo') return json({ success: true, acordo: resumo(oficial) });
      if (!oficial || String(oficial.renegotiationId) !== b.renegotiationId) return json({ success: false, message: 'O último acordo mudou. Atualize e confira novamente antes de confirmar.' });
      const { data: locais, error: erroLocal } = await asCaller(caller).from('acordos').select('id,user_id,cliente_cpf,empresa')
        .eq('ume_renegotiation_id', b.renegotiationId).eq('empresa', b.empresa).limit(2);
      const cpfLocal = String(locais?.[0]?.cliente_cpf ?? '').replace(/\D/g, '');
      if (erroLocal || (locais?.length ?? 0) > 1 || (locais?.length && (cpfLocal !== b.cpf || await contaUmeDoUsuario(service, locais[0].user_id) !== conta))) return json({ success: false, message: 'O vínculo local está divergente. Confira na ficha antes de quebrar.' });
      // Persist the decision before any financial POST; no unlogged cancellation.
      const { data: log, error: erroLog } = await service.from('ume_acordo_api_log').insert({ user_id: caller.userId, cpf: b.cpf, borrower_id: customerId,
        ambiente: 'prd', acao: 'quebrar_ultimo', parcelas: oficial.payments?.length ?? 0, primeiro_vencimento: new Date().toISOString().slice(0, 10),
        desconto: 0, juros: 0, installment_ids: [], sucesso: false, resposta: { solicitado: { renegotiationId: b.renegotiationId, empresa: b.empresa, conta }, statusAnterior: oficial.status } }).select('id').single();
      if (erroLog || !log) return json({ success: false, message: 'Não foi possível registrar a confirmação. Nenhuma quebra foi enviada.' });
      const resposta = await confirmarQuebra(oficial, b.renegotiationId, () => umeApi.quebrarAcordo(alvo, customerId, b.renegotiationId));
      const { error: erroAudit } = await service.from('ume_acordo_api_log').update({ sucesso: true, resposta: { ...resposta, empresa: b.empresa, conta } }).eq('id', log.id);
      let mensagem = 'A UME confirmou a quebra. Pagamentos e histórico foram preservados.';
      if (locais?.length) {
        const { error } = await service.rpc('ume_aplicar_resposta_oficial', { p_acordo_id: locais[0].id, p_admin: caller.userId, p_customer_id: customerId, p_resposta: resposta, p_quebrar: true });
        if (error) mensagem = 'A UME confirmou a quebra, mas o registro local não foi atualizado. Confira o vínculo na ficha; não repita a quebra.';
      } else mensagem += ' Nenhum registro local vinculado foi alterado.';
      if (erroAudit) mensagem += ' A confirmação foi registrada antes da solicitação, mas seu resultado precisa ser conferido na ficha.';
      return json({ success: true, acordo: resumo(resposta), message: mensagem });
    }

    if (b.acao === 'buscar_vinculo' || b.acao === 'quebrar_oficial') {
      if (Deno.env.get('UME_PRD_LIBERADO') !== 'true') return json({ success: false, message: 'Produção UME não liberada. Nenhum acordo foi alterado.' });
      const { data: acordo, error: erroAcordo } = await asCaller(caller).from('acordos')
        .select('id,user_id,cliente_cpf,empresa,status,parcelas,valor_total,ume_renegotiation_id').eq('id', b.acordoId).maybeSingle();
      if (erroAcordo || !acordo || !['mundo_da_moda', 'odres_cred'].includes(acordo.empresa)) return json({ success: false, message: 'Acordo UME/Odres não encontrado.' }, 404);
      const cpf = String(acordo.cliente_cpf ?? '').replace(/\D/g, '');
      const { data: clientes, error: erroCliente } = await service.from('ume_carteira_clientes').select('borrower_id')
        .eq('cpf', cpf).eq('carteira', acordo.empresa === 'odres_cred' ? '217490215' : '201845262').order('data_lote', { ascending: false }).limit(2);
      const customerId = String(clientes?.[0]?.borrower_id ?? '');
      if (erroCliente || !/^\d+$/.test(customerId) || clientes?.some(c => String(c.borrower_id) !== customerId)) return json({ success: false, message: 'Não foi possível comprovar o cliente e o credor na carteira.' });
      const conta = await contaUmeDoUsuario(service, acordo.user_id);
      const alvo = alvoUme('prd', conta);
      const consulta = await umeApi.consultarAcordos(alvo, customerId);
      if (!consulta.ok) return json(respostaErroCobrancaUme(consulta, 'a consulta de acordos'));
      const oficiais = (consulta.data as any)?.renegotiations;
      if (!Array.isArray(oficiais)) return json({ success: false, message: 'A UME não devolveu uma lista válida de acordos.' });
      if (b.acao === 'quebrar_oficial') {
        const rid = String(acordo.ume_renegotiation_id ?? '');
        const oficial = oficiais.find(r => String(r.renegotiationId) === rid);
        if (!/^\d{1,19}$/.test(rid) || !oficial || !['DUE', 'DEFAULTED'].includes(oficial.status)) return json({ success: false, message: 'Vincule e confira o acordo oficial antes da quebra. Acordos pagos não podem ser quebrados.' });
        // A second explicit click after an uncertain result first reads the status;
        // already defaulted agreements are never submitted again.
        const r = oficial.status === 'DEFAULTED' ? { ok: true, status: 200, data: oficial } : await umeApi.quebrarAcordo(alvo, customerId, rid);
        if (!r.ok) return json(respostaErroCobrancaUme(r, 'a quebra do acordo'));
        if ((r.data as any)?.status !== 'DEFAULTED' || String((r.data as any)?.renegotiationId) !== rid) return json({ success: false, message: 'A UME não confirmou a quebra deste acordo. O registro local foi preservado.' });
        const { data, error } = await service.rpc('ume_aplicar_resposta_oficial', { p_acordo_id: acordo.id, p_admin: caller.userId, p_customer_id: customerId, p_resposta: r.data, p_quebrar: true });
        if (error) return json({ success: false, message: 'A UME confirmou a quebra, mas o registro local não foi atualizado. Clique novamente para conferir e concluir sem repetir a quebra.' });
        return json({ success: true, ...data });
      }
      const { data: pagamentos, error: erroPag } = await asCaller(caller).from('pagamentos')
        .select('numero_parcela,valor_parcela,data_prevista,ume_payment_id').eq('acordo_id', acordo.id);
      if (erroPag) return json({ success: false, message: 'Não foi possível conferir as parcelas locais.' });
      const oficial = encontrarAcordoOficial(acordo, pagamentos ?? [], oficiais, customerId);
      if (!oficial) return json({ success: false, message: 'Não há correspondência única entre o acordo local e a UME. Valores, vencimentos e todas as parcelas precisam conferir. Nenhum dado foi alterado.' });
      if (b.confirmar) {
        if (b.renegotiationId !== String(oficial.renegotiationId)) return json({ success: false, message: 'A consulta mudou. Confira o vínculo novamente antes de confirmar.' });
        const { data, error } = await service.rpc('ume_aplicar_resposta_oficial', { p_acordo_id: acordo.id, p_admin: caller.userId, p_customer_id: customerId, p_resposta: oficial, p_quebrar: false });
        if (error) return json({ success: false, message: error.message });
        return json({ success: true, ...data });
      }
      return json({ success: true, confirmado: false, renegotiationId: String(oficial.renegotiationId), parcelas: pagamentos.length, total: acordo.valor_total });
    }

    const t0 = Date.now();
    let r: unknown;
    switch (b.acao) {
      case 'testar_conexao': await obterTokenUme(ambiente, true, b.conta); r = { status: 200, ok: true, data: { autenticado: true, conta: b.conta } }; break;
      case 'simular_boletos': r = await umeApi.simularBoletos(ambiente, b.borrowerId, b.idsOrdem, b.data); break;
      case 'gerar_boletos': r = await umeApi.gerarBoletos(ambiente, b.borrowerId, b.installmentsIds, b.dueDate); break;
      case 'simular_renegociacao': { const { acao: _a, ...p } = b; r = await umeApi.simularRenegociacao(ambiente, p); break; }
      case 'fechar_acordo': { const { acao: _a, confirmar: _c, ...p } = b; r = await umeApi.fecharAcordo(ambiente, p); break; }
    }
    console.log('[ume-api-action]', { acao: b.acao, ambiente, ms: Date.now() - t0, status: (r as any)?.status });
    return json({ success: (r as any)?.ok === true, ambiente, ...(r as object) });
  } catch (e) {
    const msg = String((e as Error)?.message || e);
    console.error('[ume-api-action] erro', msg);
    return json({ success: false, error: msg }, 200);
  }
});
