// Campanha diária automática da carteira SFTP (UME + Odres Cred), seg–sáb às 08:00, 12:00 e 17:30 BRT.
// Agendamento próprio de manhã e complemento existente à tarde; parceiros mantêm seus horários.
// Seleção: clientes novos primeiro, depois maior score (atraso recente + valor), sem acordo ativo,
// sem blacklist/supressão e sem campanha recente (UME 7 dias, Odres 5). Duas campanhas em paralelo,
// uma por credor, com números separados: cada cliente recebe só o modelo Utility do seu credor.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.121.0/cors';
import { requireCaller } from '../_shared/auth-guard.ts';
import { authenticateCronRequest } from '../_shared/cron-auth.ts';
import { planoLoteTarde, saldoLoteTarde, combinarLoteTarde } from '../_shared/carteira-lote-tarde.ts';
import { textoCondicaoOdres, textoCondicaoUme, textoOferta, textoQuitacaoUme } from '../_shared/oferta-carteira.ts';
import { dividirNumeros } from '../_shared/carteira-divisao.ts';
import { semInstanciasSoLembrete } from '../_shared/instancias-so-lembrete.ts';
import { ODRES_TEMPLATE_NOVO, podeUsarNovoTemplateOdres } from '../_shared/odres-template.ts';
import { UME_TEMPLATE_NOVO, podeUsarNovoTemplateUme } from '../_shared/ume-template.ts';
import { aguardarHorario, limitesCarteira, selecionarPorLimite, QUITACAO_UME, quitacaoUmeNoDia, carteiraSuspensaNoDia } from './economia.ts';
import { telefoneConstaNaCarteira } from '../_shared/identidade-ume.ts';

const DONO = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
const INICIO = '2026-11-14';
const NOME = 'Carteira SFTP auto';
const TEMPLATES = { ume: 'acesse_o_portal_de_negociacao', odres_cred: 'odres_portal_de_negociacao' } as const;
// Troca somente a partir de 28/11 BRT, com cópias aprovadas como Utility.
const ODRES_NOVO = ODRES_TEMPLATE_NOVO;
const UME_NOVO = UME_TEMPLATE_NOVO;
const LIMITE = { ume: 1500, odres_cred: 6000 };
// Dias sem repetir por credor. Odres em 5 dias para preencher o lote (com 7 dias a base livre não chega a 4.000).
const FOCO_ENRIQUECIMENTO = false; // Seleção econômica pela carteira oficial, sem varrer a base enriquecida.
const PAUSA_FOCO_NOVO_MUNDO = ['2026-12-11', '2026-12-12'];
const DIAS_FADIGA = { ume: 7, odres_cred: 5 };

const json = (p: unknown, status = 200) =>
  new Response(JSON.stringify(p), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const higienizacaoDoBody = (body: any) => body?.higienizacao === true;
const agoraBRT = () => new Date(Date.now() - 3 * 3600_000);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const url = Deno.env.get('SUPABASE_URL')!;
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  // Agendamento gerenciado (lote das 15h) autentica à parte; o guard compartilhado segue validando admin e crons antigos.
  const gerenciado = authenticateCronRequest(req) === null;
  const caller = await requireCaller(gerenciado ? new Request(req.url, { headers: { Authorization: `Bearer ${key}` } }) : req,
    { user: 'admin', scheduler: true, corsHeaders });
  if (caller instanceof Response) return caller;
  const db = createClient(url, key);
  const body = await req.json().catch(() => ({}));
  const simular = body?.simular === true;
  const terceiro = body?.terceiro === true;
  // Complemento: completa o lote de hoje até o limite por credor (ex.: lote saiu menor).
  const complemento = body?.complemento === true || terceiro;
  // Lote extra sob demanda (admin): nova campanha de um credor no mesmo dia, respeitando fadiga e trava diária.
  const extraCredor = body?.extra === true && (body?.credor === 'ume' || body?.credor === 'odres_cred') ? body.credor as 'ume' | 'odres_cred' : null;
  const extraLimite = Math.min(5000, Math.max(1, Number(body?.limite) || 0));
  // Lote extra das 15h (16 a 31/12/2026): base enriquecida enquanto houver; depois, carteira UME + Odres.
  const tarde15 = body?.tarde15 === true;
  const complemento15 = tarde15 && body?.complemento15 === true;

  const brt = agoraBRT();
  const hoje = brt.toISOString().slice(0, 10);
  if (carteiraSuspensaNoDia(hoje))
    return json({ success: true, pulado: 'disparos suspensos pelo administrador em 24/12/2026; retomada em 25/12/2026', dia_brt: hoje });
  const prefixo = `${NOME} ${hoje}`;
  if (tarde15) return json({ success: true, pulado: 'lote extra das 15h desativado para economia' });
  if (!simular && !extraCredor && body?.higienizacao !== true && aguardarHorario(brt, complemento, terceiro))
    return json({ success: true, pulado: 'aguardando horário da carteira (08h/12h/17h30 BRT)' });
  const sufixo = extraCredor ? ` extra ${new Date().toISOString().slice(11, 16)}` : terceiro ? ' 1730' : complemento ? ' complemento' : '';
  if (!simular) {
    // Lote de higienização da tarde substitui o lote extra das 17h30 no mesmo dia.
    if (extraCredor) {
      const { data: hig } = await db.from('envio_meta_job').select('id').eq('user_id', DONO)
        .or(`nome_campanha.ilike.Higienização Limit ${hoje} tarde%,nome_campanha.ilike.Enriquecimento UME ${hoje} tarde%`).limit(1);
      if (hig?.length) return json({ success: true, pulado: 'substituído pelo lote de higienização da tarde', job_id: hig[0].id });
    }
    if (hoje < INICIO) return json({ success: true, pulado: `começa em ${INICIO}` });
    // 11 e 12/12/2026: dias 100% dedicados à campanha final da Novo Mundo (sem UME/Odres).
    if (PAUSA_FOCO_NOVO_MUNDO.includes(hoje)) return json({ success: true, pulado: 'foco Novo Mundo' });
    if (brt.getUTCDay() === 0) return json({ success: true, pulado: 'domingo' });
    if (!extraCredor && !tarde15 && body?.higienizacao !== true) {
      const { data: ja, error: erroLote } = await db.from('envio_meta_job').select('id').eq('user_id', DONO)
        .in('nome_campanha', [`${prefixo}${sufixo}`, `${prefixo}${sufixo} UME`, `${prefixo}${sufixo} Odres`]).limit(1);
      if (erroLote) return json({ success: false, error: erroLote.message }, 500);
      if (ja?.length) return json({ success: true, pulado: 'lote de hoje já criado', job_id: ja[0].id });
    }
  }

  // Complemento: desconta o que as campanhas de hoje já incluíram, por credor.
  const jaHoje = { ume: 0, odres_cred: 0 };
  // Tetos acumulados de 1/3, 2/3 e total; descontam reservas inclusive falhas.
  const fator = extraCredor || terceiro ? 1 : complemento ? 2 / 3 : 1 / 3;
  if (!higienizacaoDoBody(body)) {
    const { data: jh, error: erroReservas } = await db.from('envio_meta_job').select('credor,total').eq('user_id', DONO)
      .or(`nome_campanha.ilike.${prefixo}%,nome_campanha.ilike.Enriquecimento UME ${hoje}%`);
    if (erroReservas) return json({ success: false, error: erroReservas.message }, 500);
    for (const j of jh || []) {
      if (j.credor === 'ume') jaHoje.ume += Number(j.total || 0);
      if (j.credor === 'odres_cred') jaHoje.odres_cred += Number(j.total || 0);
    }
  }
  const quitacaoHoje = quitacaoUmeNoDia(hoje) && !extraCredor && !higienizacaoDoBody(body);
  const limites = limitesCarteira(complemento, jaHoje, terceiro, quitacaoHoje ? QUITACAO_UME.acumulado : undefined);

  // Resultado único em JSON: a consulta por linhas era cortada em 1.000 pela API (500 por credor).
  // Higienização (Limit): campanha única com os telefones novos de carteira_telefones_extra, agendada.
  const higienizacao = body?.higienizacao === true;
  const agendarPara = typeof body?.agendarPara === 'string' ? body.agendarPara : undefined;
  // Lote nomeado (ex.: 'tarde'): só os telefones carregados desde `desde`, um lote com esse nome por dia.
  const lote = typeof body?.lote === 'string' ? body.lote.replace(/[^\w-]/g, '').slice(0, 20) : '';
  const desde = typeof body?.desde === 'string' && !isNaN(Date.parse(body.desde)) ? body.desde : undefined;
  // Origem dos telefones: Limit (padrão) ou base enriquecida pela UME (onda 1: só o telefone principal de cada CPF).
  const origem: 'limit' | 'enriquecimento_ume' = body?.origem === 'enriquecimento_ume' ? 'enriquecimento_ume' : 'limit';
  const limiteHig = Math.min(10000, Math.max(1, Number(body?.limite) || 10000));
  const nomeHig = origem === 'enriquecimento_ume' ? 'Enriquecimento UME' : 'Higienização Limit';
  if (higienizacao && !simular) {
    const { data: ja } = lote
      ? await db.from('envio_meta_job').select('id').eq('user_id', DONO).ilike('nome_campanha', `${nomeHig} ${hoje} ${lote}%`).limit(1)
      : await db.from('envio_meta_job').select('id').eq('user_id', DONO).ilike('nome_campanha', `${nomeHig}%`)
        .gte('created_at', new Date(Date.now() - 7 * 86400000).toISOString()).limit(1);
    if (ja?.length) return json({ success: true, pulado: 'campanha de higienização já criada', job_id: ja[0].id });
  }
  // Foco na base enriquecida pela UME: os lotes diários (08h e 12h30) usam só essa base, dentro do mesmo limite; ao esgotar, volta à carteira.
  let candFoco: unknown[] | null = null;
  if (FOCO_ENRIQUECIMENTO && !higienizacao && !extraCredor && !tarde15) {
    const lim = Math.max(0, Math.round((LIMITE.ume + LIMITE.odres_cred) * fator) - jaHoje.ume - jaHoje.odres_cred);
    const r = lim ? await candidatosEnriquecimento(db, lim) : [];
    if (r.length) candFoco = r;
  }
  let candTarde: unknown[] | null = null;
  let nomeTarde = '';
  if (tarde15) {
    const plano = planoLoteTarde(hoje, Number(body?.limite));
    if (!plano.ativo) return json({ success: true, pulado: plano.motivo });
    const { data: ja, error: erroTarde } = await db.from('envio_meta_job').select('id,total,status').eq('user_id', DONO)
      .or(`nome_campanha.ilike.Enriquecimento UME ${hoje} 15h%,nome_campanha.ilike.${prefixo} extra 15h%`);
    if (erroTarde) return json({ success: false, error: erroTarde.message }, 500);
    if (!simular && ja?.length && !complemento15) return json({ success: true, pulado: 'lote das 15h já criado', job_id: ja[0].id });
    // Never complement a still-running job: its recipients remain reserved even if not sent yet.
    if (ja?.some((j) => !['concluido', 'cancelado'].includes(j.status))) return json({ success: true, pulado: 'lote das 15h ainda em execução' });
    const reservados = (ja || []).reduce((n, j) => n + Number(j.total || 0), 0);
    const restante = saldoLoteTarde(plano.limite, reservados, 0).restante;
    if (!restante) return json({ success: true, pulado: 'limite do lote das 15h já reservado', reservados });
    const enr = combinarLoteTarde(await candidatosEnriquecimento(db, restante) as Array<{ cpf: string; telefone: string }>, [], restante);
    const saldo = saldoLoteTarde(plano.limite, reservados, enr.length);
    let carteira: Array<{ cpf: string; telefone: string }> = [];
    if (saldo.carteira.ume + saldo.carteira.odres_cred > 0) {
      const { data, error: e } = await db.rpc('carteira_sftp_candidatos_json', {
        p_dias_ume: DIAS_FADIGA.ume, p_dias_odres: DIAS_FADIGA.odres_cred,
        p_limite_ume: saldo.carteira.ume, p_limite_odres: saldo.carteira.odres_cred,
      });
      if (e) return json({ success: false, error: e.message }, 500);
      carteira = Array.isArray(data) ? data : [];
    }
    candTarde = combinarLoteTarde(enr, carteira, restante);
    nomeTarde = `${prefixo} extra 15h${reservados ? ` complemento ${reservados}` : ''}`;
  }
  const { data: cand, error } = candTarde ? { data: candTarde, error: null } : candFoco ? { data: candFoco, error: null } : higienizacao ? { data: origem === 'enriquecimento_ume' ? await candidatosEnriquecimento(db, limiteHig) : await candidatosHigienizacao(db, desde), error: null } : await db.rpc('carteira_sftp_candidatos_json', {
    p_dias_ume: DIAS_FADIGA.ume, p_dias_odres: DIAS_FADIGA.odres_cred,
    p_limite_ume: extraCredor ? (extraCredor === 'ume' ? extraLimite : 0) : limites.ume,
    p_limite_odres: extraCredor ? (extraCredor === 'odres_cred' ? extraLimite : 0) : limites.odres_cred,
  });
  if (error) return json({ success: false, error: error.message }, 500);
  let listaBruta = (Array.isArray(cand) ? cand : []) as Array<{ cpf: string; nome: string; telefone: string; credor: 'ume' | 'odres_cred'; avista: number; atraso: number; novo: boolean; score: number }>;
  // Lote de quitação: a UME do dia sai só com saldos até o teto; se a consulta falhar, mantém a seleção normal.
  let quitacaoAtiva = false;
  if (quitacaoHoje && !candTarde && !candFoco) {
    const { data: q, error: erroQ } = await db.rpc('carteira_ume_quitacao_candidatos_json', {
      p_teto: QUITACAO_UME.teto, p_dias: DIAS_FADIGA.ume, p_limite: limites.ume,
    });
    if (erroQ || !Array.isArray(q)) console.error('[carteira-sftp-auto] quitação UME indisponível', erroQ?.message);
    else {
      quitacaoAtiva = true;
      listaBruta = [...(q as typeof listaBruta).filter((c) => c.credor === 'ume' && Number(c.avista) <= QUITACAO_UME.teto), ...listaBruta.filter((c) => c.credor !== 'ume')];
    }
  }
  const lista = higienizacao ? listaBruta : selecionarPorLimite(listaBruta, limites);
  const mes = brt.getUTCMonth() + 1;
  const clientes = lista.map((c) => {
    const p = String(c.nome || 'cliente').trim().split(/\s+/)[0] || 'cliente';
    const nome = p[0].toUpperCase() + p.slice(1).toLowerCase();
    return { telefone: c.telefone, nome, cpf: c.cpf, credor: c.credor, saldo: Number(c.avista),
      atraso: String(c.atraso ?? ''), vars: { '1': nome, '2': textoOferta(c.credor, Number(c.avista), mes, hoje) } };
  });
  const resumo = {
    ume: lista.filter((c) => c.credor === 'ume').length,
    odres_cred: lista.filter((c) => c.credor === 'odres_cred').length,
    novos: lista.filter((c) => c.novo).length,
    quitacao_ume: quitacaoAtiva,
  };
  if (simular) return json({ success: true, simulado: true, resumo, campanha: nomeTarde || undefined, amostra: clientes.slice(0, 5).map((c) => ({ ...c, telefone: `***${c.telefone.slice(-4)}`, cpf: undefined })) });
  if (!clientes.length) return json({ success: true, clientes: 0, resumo });

  // Números GREEN ou de qualidade desconhecida do pool com os dois modelos Utility aprovados (nunca o modelo do outro credor).
  const { data: inst } = await db.from('meta_whatsapp_instances').select('id')
    .eq('user_id', DONO).eq('ativo', true).eq('saude_status', 'CONNECTED').or('saude_quality.in.(GREEN,UNKNOWN),saude_quality.is.null')
    .eq('estado_pool', 'ativo').eq('instancia_teste_aquecimento', false);
  const ids = semInstanciasSoLembrete((inst || []).map((i: any) => i.id));
  const { data: tpls } = await db.from('meta_whatsapp_templates').select('id,instancia_id,nome_template')
    .in('instancia_id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000'])
    .in('nome_template', [...Object.values(TEMPLATES), ODRES_NOVO, UME_NOVO]).eq('status', 'approved').ilike('categoria', 'utility');
  const por: Record<string, Record<string, string>> = { ume: {}, odres_cred: {} };
  const odresNovo: Record<string, string> = {};
  const umeNovo: Record<string, string> = {};
  for (const t of tpls || []) {
    if (t.nome_template === TEMPLATES.ume) por.ume[t.instancia_id] = t.id;
    if (t.nome_template === TEMPLATES.odres_cred) por.odres_cred[t.instancia_id] = t.id;
    if (t.nome_template === ODRES_NOVO) odresNovo[t.instancia_id] = t.id;
    if (t.nome_template === UME_NOVO) umeNovo[t.instancia_id] = t.id;
  }
  // Com pelo menos 3 números aptos, a campanha da Odres usa só o modelo novo (texto da condição próprio);
  // até lá continua no modelo antigo, para nunca falhar por falta de aprovação.
  const usarOdresNovo = podeUsarNovoTemplateOdres(hoje, Object.keys(odresNovo).filter((i) => por.ume[i]).length);
  if (usarOdresNovo) {
    por.odres_cred = Object.fromEntries(Object.entries(odresNovo).filter(([i]) => por.ume[i]));
    for (const c of clientes) if (c.credor === 'odres_cred') c.vars['2'] = textoCondicaoOdres(c.saldo, hoje);
  }
  // UME: mesma trava; troca só com 3+ números que tenham o modelo novo e o da Odres em uso.
  const usarUmeNovo = podeUsarNovoTemplateUme(Object.keys(umeNovo).filter((i) => por.odres_cred[i]).length);
  if (usarUmeNovo) {
    por.ume = Object.fromEntries(Object.entries(umeNovo).filter(([i]) => por.odres_cred[i]));
    for (const c of clientes) if (c.credor === 'ume') c.vars['2'] = quitacaoAtiva ? textoQuitacaoUme(c.saldo, hoje) : textoCondicaoUme(c.saldo, hoje);
  }
  const tplNome = (cr: 'ume' | 'odres_cred') => cr === 'odres_cred'
    ? (usarOdresNovo ? ODRES_NOVO : TEMPLATES.odres_cred)
    : (usarUmeNovo ? UME_NOVO : TEMPLATES.ume);
  const instIds = Object.keys(por.ume).filter((id) => por.odres_cred[id]);
  if (!instIds.length) return json({ success: false, error: 'nenhum número GREEN/desconhecido com os dois modelos Utility', resumo }, 400);

  // Mesma caixa do Inbox usada na última campanha manual da carteira.
  const { data: ult } = await db.from('envio_meta_job').select('folder_id').eq('user_id', DONO)
    .in('template_nome', [...Object.values(TEMPLATES), ODRES_NOVO, UME_NOVO]).not('nome_campanha', 'ilike', `${NOME}%`)
    .order('created_at', { ascending: false }).limit(1);

  // Uma campanha por credor, cada uma com seus próprios números (sem repetir número entre elas):
  // correm em paralelo, dobrando a vazão sem dois envios disputarem o mesmo número.
  const divisao = dividirNumeros(instIds, resumo.ume, resumo.odres_cred);
  const resultados: Record<string, unknown> = {};
  let ok = true;
  for (const cr of ['ume', 'odres_cred'] as const) {
    const cli = clientes.filter((c) => c.credor === cr);
    const nums = divisao[cr];
    if (!cli.length || !nums.length) continue;
    const byInst = Object.fromEntries(nums.map((id) => [id, por[cr][id]]));
    const resp = await fetch(`${url}/functions/v1/envio-meta-massa-iniciar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        asUserId: DONO, template: { id: byInst[nums[0]], nome_template: tplNome(cr) },
        instanciaIds: nums, templateIdByInstance: byInst,
        templateVariantes: [{ credor: cr, nome_template: tplNome(cr), template_id: byInst[nums[0]], template_id_by_instance: byInst }],
        clientes: cli, minSec: 2, maxSec: 4, diasAntirrepeticao: Math.min(DIAS_FADIGA.ume, DIAS_FADIGA.odres_cred),
        nomeCampanha: nomeTarde ? `${nomeTarde} ${cr === 'ume' ? 'UME' : 'Odres'}` : higienizacao ? `${nomeHig} ${hoje}${lote ? ` ${lote}` : ''} ${cr === 'ume' ? 'UME' : 'Odres'}` : `${prefixo}${sufixo} ${cr === 'ume' ? 'UME' : 'Odres'}`,
        folderId: ult?.[0]?.folder_id ?? null, credor: cr, agendarPara,
      }),
    });
    const out = await resp.json().catch(() => ({}));
    ok = ok && resp.ok && out?.success !== false;
    resultados[cr] = { template: tplNome(cr), numeros: nums.length, clientes: cli.length, job_id: out?.job_id, erro: out?.error };
  }
  console.log('[carteira-sftp-auto]', JSON.stringify({ resumo, numeros: instIds.length, resultados }));
  return json({ success: ok, clientes: clientes.length, resumo, numeros: instIds.length, resultados }, ok ? 200 : 500);
});

// Telefones da higienização sem acordo ativo nem supressão; saldo/atraso pela carteira SFTP.
// deno-lint-ignore no-explicit-any
async function candidatosHigienizacao(db: any, desde?: string) {
  const corte = new Date(Math.max(Date.now() - 30 * 86400000, desde ? Date.parse(desde) : 0)).toISOString();
  const extras: Array<{ cpf: string; telefone: string }> = [];
  for (let de = 0; ; de += 1000) {
    const { data } = await db.from('carteira_telefones_extra').select('cpf, telefone').eq('origem', 'limit').order('cpf').order('telefone')
      .gte('criado_em', corte).range(de, de + 999);
    extras.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  const cpfs = [...new Set(extras.map((e) => e.cpf))];
  const cli: Record<string, { nome: string; carteira: string; telefone?: string; telefones?: string[] }> = {};
  const par: Record<string, { soma: number; venc: string }> = {};
  const ativos = new Set<string>();
  for (let i = 0; i < cpfs.length; i += 200) {
    const lote = cpfs.slice(i, i + 200);
    const { data: c } = await db.from('ume_carteira_clientes').select('cpf, nome, carteira, telefone, telefones').in('cpf', lote);
    for (const r of c || []) cli[r.cpf] = r;
    for (let de = 0; ; de += 1000) {
      const { data: p } = await db.from('ume_carteira_parcelas').select('cpf, valor, vencimento').in('cpf', lote).order('installment_id').range(de, de + 999);
      for (const r of p || []) {
        const x = par[r.cpf] ||= { soma: 0, venc: r.vencimento };
        x.soma += Number(r.valor || 0); if (r.vencimento < x.venc) x.venc = r.vencimento;
      }
      if (!p || p.length < 1000) break;
    }
    const { data: a } = await db.from('acordos').select('cliente_cpf').eq('status', 'ativo').in('cliente_cpf', lote);
    for (const r of a || []) ativos.add(String(r.cliente_cpf).replace(/\D/g, ''));
  }
  const sufixos = extras.map((e) => e.telefone.slice(-8));
  const sup = new Set<string>();
  for (let i = 0; i < sufixos.length; i += 300) {
    const { data } = await db.from('meta_destinatario_supressao').select('telefone_sufixo').in('telefone_sufixo', sufixos.slice(i, i + 300));
    for (const r of data || []) sup.add(r.telefone_sufixo);
  }
  const hoje = Date.now();
  return extras.filter((e) => cli[e.cpf] && telefoneConstaNaCarteira(e.telefone, cli[e.cpf]) && par[e.cpf]?.soma > 0 && !ativos.has(e.cpf) && !sup.has(e.telefone.slice(-8)))
    .map((e) => ({ cpf: e.cpf, nome: cli[e.cpf].nome, telefone: e.telefone,
      credor: cli[e.cpf].carteira === '201845262' ? 'ume' : 'odres_cred', avista: Math.round(par[e.cpf].soma * 100) / 100,
      atraso: Math.floor((hoje - Date.parse(par[e.cpf].venc)) / 86400000), novo: false, score: 0 }));
}

// Base enriquecida pela UME, onda 1: o telefone principal de cada CPF (secundários ficam para a onda 2),
// nunca repetindo telefone já acionado numa campanha "Enriquecimento UME"; prioriza Score Alto e atraso recente.
// deno-lint-ignore no-explicit-any
async function candidatosEnriquecimento(db: any, limite: number) {
  const { data: arq } = await db.storage.from('config-privada').download('enriquecimento-ume/rank2.txt');
  const secundarios = new Set(arq ? (await arq.text()).split('\n').filter(Boolean) : []);
  if (!secundarios.size) throw new Error('lista de telefones secundários indisponível');
  const extras: Array<{ cpf: string; telefone: string }> = [];
  for (let de = 0; ; de += 1000) {
    const { data } = await db.from('carteira_telefones_extra').select('cpf, telefone').eq('origem', 'enriquecimento_ume')
      .order('cpf').order('telefone').range(de, de + 999);
    extras.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  // Telefones (e CPFs) já acionados nesta base.
  const jaSuf = new Set<string>();
  const jaCpf = new Set<string>();
  const { data: jobs } = await db.from('envio_meta_job').select('id').eq('user_id', DONO).or('nome_campanha.ilike.Enriquecimento UME%,and(nome_campanha.ilike.Carteira SFTP auto%,created_at.gte.2026-12-11T00:00:00Z)');
  for (const j of jobs || []) {
    for (let de = 0; ; de += 1000) {
      const { data } = await db.from('envio_meta_job_item').select('telefone, cpf').eq('job_id', j.id).order('id').range(de, de + 999);
      for (const r of data || []) { jaSuf.add(String(r.telefone || '').replace(/\D/g, '').slice(-8)); if (r.cpf) jaCpf.add(String(r.cpf).replace(/\D/g, '')); }
      if (!data || data.length < 1000) break;
    }
  }
  const cpfsPorSufixo = new Map<string, Set<string>>();
  for (const e of extras) {
    const suf = e.telefone.slice(-8);
    const cpfsDoTelefone = cpfsPorSufixo.get(suf) || new Set<string>();
    cpfsDoTelefone.add(e.cpf);
    cpfsPorSufixo.set(suf, cpfsDoTelefone);
  }
  const livres = extras.filter((e) => (cpfsPorSufixo.get(e.telefone.slice(-8))?.size || 0) === 1
    && !secundarios.has(e.cpf + e.telefone.slice(-8)) && !jaCpf.has(e.cpf) && !jaSuf.has(e.telefone.slice(-8)));
  // Pula já aqui quem a economia Meta cortaria no envio (4+ disparos sem resposta ou sem entrega),
  // para o limite pedido ser preenchido com contatos que realmente saem.
  const esgotados = new Set<string>();
  const sufLivres = [...new Set(livres.map((e) => e.telefone.slice(-8)))];
  const partes: string[][] = [];
  for (let i = 0; i < sufLivres.length; i += 5000) partes.push(sufLivres.slice(i, i + 5000));
  const cortes = await Promise.all(partes.map((p) => db.rpc('economia_meta_filtrar', { p_sufixos: p })));
  for (const { data, error } of cortes) {
    if (error) { console.error('[carteira-sftp-auto] economia falhou (segue sem pular)', error.message); continue; }
    for (const x of [...(data?.respiro || []), ...(data?.inativos || [])] as string[]) esgotados.add(x);
  }
  const escolhidos = livres.filter((e) => !esgotados.has(e.telefone.slice(-8)));
  console.log('[carteira-sftp-auto] enriquecimento', JSON.stringify({ livres: livres.length, esgotados: esgotados.size, restantes: escolhidos.length }));
  // Um telefone por CPF; Score Alto primeiro.
  const porCpf = new Map<string, string>();
  for (const e of escolhidos) if (!porCpf.has(e.cpf)) porCpf.set(e.cpf, e.telefone);
  const score: Record<string, number> = {};
  for (let de = 0; ; de += 1000) {
    const { data } = await db.from('ume_score_propensao').select('cpf, score').order('cpf').range(de, de + 999);
    for (const r of data || []) score[r.cpf] = Number(r.score || 0);
    if (!data || data.length < 1000) break;
  }
  const cpfs = [...porCpf.keys()].sort((a, b) => (score[b] || 0) - (score[a] || 0));
  const saida: Array<Record<string, unknown>> = [];
  const hoje = Date.now();
  for (let i = 0; i < cpfs.length && saida.length < limite; i += 200) {
    const lote = cpfs.slice(i, i + 200);
    const [{ data: c }, { data: a }] = await Promise.all([
      db.from('ume_carteira_clientes').select('cpf, nome, carteira, telefone, telefones').in('cpf', lote),
      db.from('acordos').select('cliente_cpf').eq('status', 'ativo').in('cliente_cpf', lote),
    ]);
    const cli: Record<string, { nome: string; carteira: string; telefone?: string; telefones?: string[] }> = {};
    for (const r of c || []) cli[r.cpf] = r;
    const ativos = new Set((a || []).map((r: any) => String(r.cliente_cpf).replace(/\D/g, '')));
    const par: Record<string, { soma: number; venc: string }> = {};
    for (let de = 0; ; de += 1000) {
      const { data: p } = await db.from('ume_carteira_parcelas').select('cpf, valor, vencimento').in('cpf', lote).order('installment_id').range(de, de + 999);
      for (const r of p || []) {
        const x = par[r.cpf] ||= { soma: 0, venc: r.vencimento };
        x.soma += Number(r.valor || 0); if (r.vencimento < x.venc) x.venc = r.vencimento;
      }
      if (!p || p.length < 1000) break;
    }
    const sufs = lote.map((cpf) => porCpf.get(cpf)!.slice(-8));
    const { data: sp } = await db.from('meta_destinatario_supressao').select('telefone_sufixo').in('telefone_sufixo', sufs);
    const sup = new Set((sp || []).map((r: any) => r.telefone_sufixo));
    for (const cpf of lote) {
      const tel = porCpf.get(cpf)!;
      if (!cli[cpf] || !(par[cpf]?.soma > 0) || ativos.has(cpf) || sup.has(tel.slice(-8))) continue;
      // Enriquecimento é apenas uma pista: sem o mesmo telefone na carteira atual,
      // não se pode expor dívida nem vincular o CPF à pessoa que atende o WhatsApp.
      if (!telefoneConstaNaCarteira(tel, cli[cpf])) continue;
      if (!/^55[1-9][0-9]9[0-9]{8}$/.test(tel)) continue;
      saida.push({ cpf, nome: cli[cpf].nome, telefone: tel, credor: cli[cpf].carteira === '201845262' ? 'ume' : 'odres_cred',
        avista: Math.round(par[cpf].soma * 100) / 100, atraso: Math.floor((hoje - Date.parse(par[cpf].venc)) / 86400000),
        novo: false, score: score[cpf] || 0 });
      if (saida.length >= limite) break;
    }
  }
  return saida;
}
