// Acordo parcelado UME pela API oficial (/renegotiations), usando os installmentIds
// gravados pelos arquivos diários do SFTP. Efetivar exige simulação prévia e confirmação explícita.
import { requireCaller, callerCanAccessUmeCpf } from '../_shared/auth-guard.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://esm.sh/zod@3.23.8';
import { umeApi, type UmeAmbiente } from '../_shared/ume-api.ts';
import { consultarUme } from '../_shared/ume-desconto.ts';
import { traduzirErroUme } from '../_shared/ume-erros.ts';
import { loginIndividualObrigatorio, sessaoUme, operadorDoToken, MSG_LOGIN_UME } from '../_shared/ume-sessao.ts';
import { verificarIdentidadeCobranca } from '../_shared/identidade-ume.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const cpfZ = z.string().transform((v) => v.replace(/\D/g, '').padStart(11, '0')).refine((v) => v.length === 11, 'CPF inválido');
const Body = z.discriminatedUnion('acao', [
  z.object({ acao: z.literal('carregar'), cpf: cpfZ, conversaId: z.string().uuid().nullish(), forcar: z.boolean().optional() }),
  z.object({
    acao: z.enum(['simular', 'efetivar']),
    cpf: cpfZ,
    numeroParcelas: z.number().int().min(1).max(24),
    primeiroVencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    desconto: z.number().min(0),
    juros: z.number().min(0).max(8).default(0),
    totalAlvo: z.number().positive().optional(),
    confirmar: z.boolean().optional(),
    forcar: z.boolean().optional(),
    conversaId: z.string().uuid().nullish(),
  }),
]);

const round2 = (v: number) => Math.round(v * 100) / 100;

import { contaUmeDoUsuario, alvoUme, usaContaUnica } from '../_shared/ume-conta.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  const __caller = await requireCaller(req, { user: 'any' });
  if (__caller instanceof Response) return __caller;
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  try {
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!jwt) return json({ error: 'não autenticado' }, 401);
    const { data: u } = await db.auth.getUser(jwt);
    if (!u?.user) return json({ error: 'não autenticado' }, 401);

    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
    const b = parsed.data;
    if (!(await callerCanAccessUmeCpf(__caller, b.cpf))) return json({ error: 'Sem permissão para este cliente' }, 403);
    if (b.conversaId) {
      const { data: contato, error } = await db.from('meta_whatsapp_contatos')
        .select('id, instancia_id, telefone, cpf, cpf_confirmado_em').eq('id', b.conversaId).maybeSingle();
      if (error || !contato) return json({ success: false, error: 'identidade_nao_confirmada', message: 'Conversa não encontrada para confirmar a identidade.' }, 403);
      const identidade = await verificarIdentidadeCobranca(db, { cpf: b.cpf, telefone: contato.telefone, contato });
      if (!identidade.ok) return json({ success: false, error: 'identidade_nao_confirmada', message: 'O CPF não está confirmado para o telefone desta conversa. Revise o cadastro antes de consultar ou gerar cobrança.' }, 409);
    }

    const { data: cli } = await db.from('ume_carteira_clientes').select('borrower_id, nome, carteira, data_lote').eq('cpf', b.cpf).maybeSingle();
    if (!cli?.borrower_id) {
      // Fora do arquivo do dia: busca o cadastro online da UME (cache 12h) para permitir boleto e lançamento.
      if (b.acao === 'carregar') {
        const c = await consultarUme(db, b.cpf, { perfil: 'essencial', horasCache: b.forcar === true ? 0 : 12 }).catch(() => null);
        if (c?.encontrado && c.borrowerId) {
          // Carteira real: último arquivo SFTP em que o CPF apareceu; senão, último acordo lançado.
          let carteira = 'online';
          const { data: hist } = await db.from('ume_carteira_parcelas').select('carteira').eq('cpf', b.cpf).order('data_lote', { ascending: false }).limit(1).maybeSingle();
          if (hist?.carteira) carteira = hist.carteira;
          else {
            const { data: ac } = await db.from('acordos').select('empresa').eq('cpf', b.cpf).in('empresa', ['odres_cred', 'mundo_da_moda', 'ume_novo_mundo']).order('criado_em', { ascending: false }).limit(1).maybeSingle();
            if (ac?.empresa === 'odres_cred') carteira = 'odres';
            else if (ac?.empresa) carteira = 'ume';
          }
          return json({ success: true, online: true, cliente: { borrowerId: c.borrowerId, nome: c.nome || null, carteira, dataLote: c.consultadoEm.slice(0, 10), diasAtraso: c.diasAtraso }, parcelas: [], totalAberto: Number(c.valorSemJuros ?? 0) });
        }
      }
      const hojeLog = new Date().toISOString().slice(0, 10);
      await db.from('ume_acordo_api_log').insert({
        user_id: u.user.id, cpf: b.cpf, borrower_id: '', ambiente: 'prd', acao: b.acao, parcelas: 0,
        primeiro_vencimento: hojeLog, desconto: 0, juros: 0, installment_ids: [], sucesso: false,
        resposta: { motivo: 'fora_da_carteira' } as never,
      }).then(() => {}, () => {});
      return json({ success: false, error: 'cpf_fora_da_carteira', message: b.acao === 'carregar'
        ? 'CPF não localizado na UME (nem no arquivo do dia nem na consulta online).'
        : 'Este CPF não veio no arquivo de parcelas de hoje, então a simulação pela API não é possível. Efetive no backoffice UME e use "Acordo já efetivado no backoffice" para gerar o boleto e lançar.' });
    }
    const { data: parc } = await db.from('ume_carteira_parcelas')
      .select('installment_id, contrato, vencimento, valor')
      .eq('cpf', b.cpf).eq('carteira', cli.carteira).order('vencimento').limit(500);
    const parcelas = parc ?? [];
    const totalAberto = round2(parcelas.reduce((s, p) => s + Number(p.valor ?? 0), 0));

    if (b.acao === 'carregar') {
      return json({ success: true, cliente: { borrowerId: String(cli.borrower_id), nome: cli.nome, carteira: cli.carteira, dataLote: cli.data_lote }, parcelas, totalAberto });
    }

    if (!parcelas.length) return json({ success: false, error: 'sem_parcelas', message: 'Nenhuma parcela em aberto deste CPF no último arquivo.' });
    if (!b.totalAlvo && b.desconto > totalAberto) return json({ success: false, error: 'desconto_maior_que_divida', message: 'O desconto é maior que o total em aberto.' });
    const hoje = new Date().toISOString().slice(0, 10);
    if (b.primeiroVencimento < hoje) return json({ success: false, error: 'vencimento_passado', message: 'O 1º vencimento não pode ser no passado.' });
    if (b.acao === 'efetivar' && b.confirmar !== true) return json({ error: 'confirmação obrigatória' }, 400);

    const ambiente: UmeAmbiente = Deno.env.get('UME_PRD_LIBERADO') === 'true' ? 'prd' : 'dev';
    const conta = await contaUmeDoUsuario(db, u.user.id);
    // Acordo real sai no nome do atendente: exige o login UME dele.
    let operador: { nome: string; operatorId?: string } | undefined;
    let tokenAtendente: string | null = null;
    if (b.acao === 'efetivar' && !usaContaUnica(conta)) {
      const sessao = await sessaoUme(db, u.user.id, ambiente);
      if (sessao) {
        operador = operadorDoToken(sessao.token, sessao.username);
        tokenAtendente = sessao.token;
      } else if (await loginIndividualObrigatorio(db)) {
        return json({ success: false, error: 'login_ume', message: MSG_LOGIN_UME.replace('enviar', 'efetivar o acordo no seu nome') });
      }
    }
    const ids = parcelas.map((p) => String(p.installment_id));
    const corpo = {
      operador,
      borrowerId: String(cli.borrower_id),
      installmentsIds: ids,
      monetaryDiscount: round2(b.desconto),
      firstPaymentDueDate: b.primeiroVencimento,
      numberOfPayments: b.numeroParcelas,
      interestRate: b.juros,
    };
    // Total combinado com o cliente: a UME atualiza a dívida com encargos de atraso,
    // então lemos o totalDebt atualizado e enviamos a diferença como desconto, sem juros.
    if (b.totalAlvo && b.totalAlvo > 0) {
      const base = await umeApi.simularRenegociacao(alvoUme(ambiente, conta), { ...corpo, operador: undefined, monetaryDiscount: 0, interestRate: 0 });
      const totalDebt = Number((base.data as Record<string, unknown> | null)?.totalDebt);
      if (!base.ok || !Number.isFinite(totalDebt)) {
        const d = base.data as Record<string, unknown> | null;
        console.error('[ume-acordo-api] base falhou', { status: base.status, cpf_fim: b.cpf.slice(-4) });
        await db.from('ume_acordo_api_log').insert({
          user_id: u.user.id, cpf: b.cpf, borrower_id: corpo.borrowerId, conversa_id: b.conversaId ?? null,
          ambiente, acao: b.acao, parcelas: b.numeroParcelas, primeiro_vencimento: b.primeiroVencimento,
          desconto: 0, juros: 0, installment_ids: ids, sucesso: false,
          resposta: { etapa: 'divida_atualizada', status: base.status, data: base.data } as never,
        }).then(() => {}, () => {});
        return json({ success: false, error: 'ume_base', message: traduzirErroUme(d?.message || d?.error || `erro ${base.status}`, 'o acordo', base.status), detalhe: base.data });
      }
      if (b.totalAlvo > totalDebt) {
        return json({ success: false, error: 'total_acima_divida', message: `O total combinado é maior que a dívida atualizada na UME (${totalDebt.toFixed(2)}).` });
      }
      corpo.monetaryDiscount = round2(totalDebt - b.totalAlvo);
      corpo.interestRate = 0;
    }
    const r = b.acao === 'simular'
      ? await umeApi.simularRenegociacao(alvoUme(ambiente, conta), corpo)
      : conta === 'padrao'
        ? await umeApi.fecharAcordo(alvoUme(ambiente, conta), { ...corpo, operador: undefined })
        : tokenAtendente
          ? await umeApi.fecharAcordoComoAtendente(ambiente, tokenAtendente, corpo)
          : await umeApi.fecharAcordo(alvoUme(ambiente, conta), { ...corpo, operador: undefined });
    if (b.acao === 'efetivar' && conta !== 'padrao' && tokenAtendente && (r.status === 401 || r.status === 403)) {
      return json({ success: false, error: 'login_ume', message: 'A UME recusou seu login. Entre de novo no quadro "Login UME" para o acordo sair no seu nome.' });
    }
    if (r.data && typeof r.data === 'object') (r.data as Record<string, unknown>).lancadoPor = { umeLogin: operador?.nome, operatorId: operador?.operatorId ?? null };
    console.log('[ume-acordo-api]', { acao: b.acao, ambiente, status: r.status, parcelas: ids.length, operador: operador?.operatorId ?? null });

    await db.from('ume_acordo_api_log').insert({
      user_id: u.user.id, cpf: b.cpf, borrower_id: corpo.borrowerId, conversa_id: b.conversaId ?? null,
      ambiente, acao: b.acao, parcelas: b.numeroParcelas, primeiro_vencimento: b.primeiroVencimento,
      desconto: corpo.monetaryDiscount, juros: corpo.interestRate, installment_ids: ids, sucesso: r.ok, resposta: r.data as never,
    });

    if (!r.ok) {
      const d = r.data as Record<string, unknown> | null;
      return json({ success: false, error: String(d?.message || d?.error || `ume_http_${r.status}`), message: traduzirErroUme(d?.message || d?.error || `erro ${r.status}`, 'o acordo', r.status), detalhe: r.data });
    }
    return json({ success: true, ambiente, totalAberto, resultado: r.data });
  } catch (e) {
    const msg = String((e as Error)?.message || e);
    console.error('[ume-acordo-api] erro', msg);
    return json({ success: false, error: msg, message: 'Falha ao falar com a UME. Tente novamente.' });
  }
});
