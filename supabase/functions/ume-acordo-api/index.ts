// Acordo parcelado UME pela API oficial (/renegotiations), usando os installmentIds
// gravados pelos arquivos diários do SFTP. Efetivar exige simulação prévia e confirmação explícita.
import { requireCaller, callerCanAccessUmeCpf, asCaller, type Caller } from '../_shared/auth-guard.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://esm.sh/zod@3.23.8';
import { umeApi, type UmeAmbiente } from '../_shared/ume-api.ts';
import { consultarUme } from '../_shared/ume-desconto.ts';
import { traduzirErroUme } from '../_shared/ume-erros.ts';
import { loginIndividualObrigatorio, sessaoUme, operadorDoToken, MSG_LOGIN_UME } from '../_shared/ume-sessao.ts';
import { erroComprovacaoRegistroUme, erroRegraComercialUme, totalAcordoOficialUme } from '../_shared/ume-acordo-regras.ts';
import { tetoManualUme } from '../_shared/ume-limite-manual.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const cpfZ = z.string().transform((v) => v.replace(/\D/g, '').padStart(11, '0')).refine((v) => v.length === 11, 'CPF inválido');
const RegistroLocal = z.object({
  nome: z.string().trim().min(3).max(160),
  telefone: z.string().transform((v) => v.replace(/\D/g, '')).refine((v) => v.length >= 10 && v.length <= 13, 'Telefone inválido'),
  diasAtraso: z.number().int().min(1).max(9999),
  empresa: z.enum(['mundo_da_moda', 'odres_cred']),
  operadorId: z.string().uuid().nullish(),
});
const Body = z.discriminatedUnion('acao', [
  z.object({ acao: z.literal('carregar'), cpf: cpfZ, conversaId: z.string().uuid().nullish(), forcar: z.boolean().optional() }),
  z.object({
    acao: z.enum(['simular', 'efetivar']),
    cpf: cpfZ,
    numeroParcelas: z.number().int().min(1).max(18),
    primeiroVencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    desconto: z.number().min(0),
    juros: z.number().min(0).max(8).default(0),
    totalAlvo: z.number().positive(),
    confirmar: z.boolean().optional(),
    forcar: z.boolean().optional(),
    conversaId: z.string().uuid().nullish(),
    registro: RegistroLocal.optional(),
  }),
  z.object({
    acao: z.literal('registrar'),
    cpf: cpfZ,
    nome: z.string().trim().min(3).max(160),
    telefone: z.string().transform((v) => v.replace(/\D/g, '')).refine((v) => v.length >= 10 && v.length <= 13, 'Telefone inválido'),
    total: z.number().positive(),
    parcelas: z.number().int().min(1).max(18),
    primeiroVencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    diasAtraso: z.number().int().min(1).max(9999),
    empresa: z.enum(['mundo_da_moda', 'odres_cred']),
    operadorId: z.string().uuid().nullish(),
    renegotiationId: z.string().trim().min(1).max(200),
    payments: z.array(z.object({
      number: z.number().int().min(1).max(18), paymentId: z.string().trim().min(1).max(200),
      value: z.number().positive().optional(), dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    })).min(1).max(18),
    conversaId: z.string().uuid().nullish(),
    origem: z.enum(['calculadora', 'inbox']).default('calculadora'),
  }),
]);

const round2 = (v: number) => Math.round(v * 100) / 100;

async function validarRegrasComerciais(
  db: any,
  caller: Caller,
  cpf: string,
  parcelas: number,
  total: number,
): Promise<Response | null> {
  if (caller.kind !== 'user') return json({ success: false, error: 'usuario_obrigatorio', message: 'Entre com seu usuário para lançar um acordo.' }, 403);
  const { data: config, error: erroTeto } = await asCaller(caller).rpc('obter_teto_ume_equipe');
  const tetoEquipe = Number((config as Record<string, unknown> | null)?.max_parcelas);
  if (erroTeto || !Number.isInteger(tetoEquipe) || tetoEquipe < 1 || tetoEquipe > 18) {
    return json({ success: false, error: 'teto_indisponivel', message: 'Não foi possível confirmar o limite de parcelas da sua equipe.' }, 403);
  }
  const teto = tetoManualUme(caller.userId, tetoEquipe);
  if (parcelas > teto) return json({ success: false, error: 'teto_equipe', message: `Você pode lançar no máximo ${teto} parcelas.` }, 200);
  const consulta = await consultarUme(db, cpf, { perfil: 'essencial', horasCache: 12, aguardarCache: true }).catch(() => null);
  const principal = Number(consulta?.valorSemJuros);
  const erro = erroRegraComercialUme(principal, parcelas, total);
  if (erro) return json({ success: false, error: 'regra_comercial', message: erro });
  return null;
}

import { contaUmeDoUsuario, alvoUme, usaContaUnica } from '../_shared/ume-conta.ts';

async function efetivacaoPendente(db: any, caller: Caller, cpf: string) {
  if (caller.kind !== 'user') return null;
  const conta = await contaUmeDoUsuario(db, caller.userId);
  const { data: logs, error: erroLogs } = await db.from('ume_acordo_api_log')
    .select('resposta, parcelas, primeiro_vencimento')
    .eq('user_id', caller.userId).eq('cpf', cpf).eq('acao', 'efetivar').eq('sucesso', true)
    .order('criado_em', { ascending: false }).limit(10);
  if (erroLogs) throw new Error('Não foi possível verificar uma efetivação anterior; nenhuma nova efetivação foi autorizada.');
  for (const log of logs ?? []) {
    const resultado = log.resposta as Record<string, unknown> | null;
    const solicitado = resultado?.solicitado as Record<string, unknown> | undefined;
    const renegotiationId = String(resultado?.renegotiationId ?? '');
    if (!renegotiationId || solicitado?.conta !== conta) continue;
    const total = totalAcordoOficialUme(resultado);
    if (total == null) continue;
    const { data: local, error: erroLocal } = await db.from('acordos').select('id, termo_formalizacao_status')
      .eq('ume_renegotiation_id', renegotiationId).limit(1).maybeSingle();
    if (erroLocal) throw new Error('Não foi possível verificar o registro local; nenhuma nova efetivação foi autorizada.');
    return {
      resultado, total, parcelas: Number(log.parcelas), primeiroVencimento: String(log.primeiro_vencimento).slice(0, 10),
      acordoLocalId: local?.id ?? null, termoStatus: local?.termo_formalizacao_status ?? null,
      registro: solicitado?.registro ?? null,
    };
  }
  return null;
}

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

    if (b.acao === 'registrar') {
      if (__caller.kind !== 'user') return json({ success: false, error: 'usuario_obrigatorio' }, 403);
      const { data: comprovacao } = await db.from('ume_acordo_api_log').select('id, resposta, parcelas, primeiro_vencimento')
        .eq('user_id', __caller.userId).eq('cpf', b.cpf).eq('acao', 'efetivar').eq('sucesso', true)
        .filter('resposta->>renegotiationId', 'eq', b.renegotiationId).order('criado_em', { ascending: false }).limit(1).maybeSingle();
      if (!comprovacao?.id) return json({ success: false, error: 'efetivacao_nao_comprovada', message: 'Não localizei uma efetivação oficial sua com este identificador. Nenhum acordo local foi criado.' }, 403);
      const divergencia = erroComprovacaoRegistroUme(comprovacao, b);
      if (divergencia === 'termos_divergentes') {
        return json({ success: false, error: divergencia, message: 'Total, parcelas ou vencimento não conferem com a efetivação oficial. Nenhum acordo local foi criado.' }, 403);
      }
      if (divergencia === 'parcelas_divergentes') {
        return json({ success: false, error: divergencia, message: 'Os identificadores, valores ou datas das parcelas não conferem com a efetivação oficial. Nenhum acordo local foi criado.' }, 403);
      }
      if (!__caller.isAdmin) {
        const { data: atraso, error: erroAtraso } = await asCaller(__caller).rpc('novo_acordo_dados_sftp', { p_cpf: b.cpf });
        const oficial = Number((atraso as Record<string, unknown> | null)?.dias_atraso);
        if (erroAtraso || (atraso as any)?.encontrado !== true || !Number.isInteger(oficial) || oficial !== b.diasAtraso) {
          return json({ success: false, error: 'atraso_divergente', message: 'Os dias de atraso não conferem com a carteira. Atualize a consulta ou solicite ao administrador.' }, 403);
        }
      }
      const { data: registrado, error: erroRegistro } = await db.rpc('registrar_acordo_ume_api', { p_dados: {
        cpf: b.cpf, nome: b.nome, telefone: b.telefone, total: b.total, parcelas: b.parcelas,
        primeiroVencimento: b.primeiroVencimento, diasAtraso: b.diasAtraso, empresa: b.empresa,
        operadorId: b.operadorId ?? null, renegotiationId: b.renegotiationId, payments: b.payments,
        conversaId: b.conversaId ?? null, origem: b.origem, solicitanteId: __caller.userId,
      } });
      if (erroRegistro) return json({ success: false, error: 'registro_local_falhou', message: erroRegistro.message });
      return json({ success: true, ...(registrado as Record<string, unknown>) });
    }

    const pendente = b.acao === 'carregar' ? await efetivacaoPendente(db, __caller, b.cpf) : null;
    if (b.acao !== 'carregar') {
      if (b.acao === 'efetivar' && !b.registro) return json({ success: false, error: 'dados_locais_obrigatorios', message: 'Confirme os dados do cliente antes de efetivar.' }, 400);
      const recusa = await validarRegrasComerciais(db, __caller, b.cpf, b.numeroParcelas, b.totalAlvo);
      if (recusa) return recusa;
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
          return json({ success: true, online: true, cliente: { borrowerId: c.borrowerId, nome: c.nome || null, carteira, dataLote: c.consultadoEm.slice(0, 10), diasAtraso: c.diasAtraso }, parcelas: [], totalAberto: Number(c.valorSemJuros ?? 0), pendente });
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
      return json({ success: true, cliente: { borrowerId: String(cli.borrower_id), nome: cli.nome, carteira: cli.carteira, dataLote: cli.data_lote }, parcelas, totalAberto, pendente });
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
    if (b.acao === 'efetivar' && !usaContaUnica(conta)) {
      const sessao = await sessaoUme(db, u.user.id, ambiente);
      if (sessao) {
        operador = operadorDoToken(sessao.token, sessao.username);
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
      : await umeApi.fecharAcordo(alvoUme(ambiente, conta), { ...corpo, operador: undefined });
    if (r.data && typeof r.data === 'object') (r.data as Record<string, unknown>).lancadoPor = { umeLogin: operador?.nome, operatorId: operador?.operatorId ?? null };
    console.log('[ume-acordo-api]', { acao: b.acao, ambiente, status: r.status, parcelas: ids.length, operador: operador?.operatorId ?? null });

    await db.from('ume_acordo_api_log').insert({
      user_id: u.user.id, cpf: b.cpf, borrower_id: corpo.borrowerId, conversa_id: b.conversaId ?? null,
      ambiente, acao: b.acao, parcelas: b.numeroParcelas, primeiro_vencimento: b.primeiroVencimento,
      desconto: corpo.monetaryDiscount, juros: corpo.interestRate, installment_ids: ids, sucesso: r.ok,
      resposta: { ...(r.data as Record<string, unknown> ?? {}), solicitado: { totalAlvo: b.totalAlvo, numeroParcelas: b.numeroParcelas, primeiroVencimento: b.primeiroVencimento, conta, registro: b.registro } } as never,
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
