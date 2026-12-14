// Rotina de recuperação de acordos com parcela vencida (UME + Novo Mundo + Odres Cred).
// Seg–sáb 09:30 BRT. Autorizada só pelo token do agendamento 'recuperacao-quebrados-0930'.
// Também resgata acordos QUEBRADOS (1ª parcela vencida há 11–60 dias), 1 envio a cada 15 dias por número.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { carregarParcelasPagas, parcelaJaPaga } from "../_shared/parcela-ja-paga.ts";
import { CREDOR_PREVENTIVO, datasAlvoPreventivo, montarClientesPreventivo } from "../_shared/lembrete-preventivo.ts";
import { REPESCAGEM_NOME, REPESCAGEM_TEMPLATE, datasRepescagem, montarClientesRepescagem } from "../_shared/repescagem-primeira-parcela.ts";
import { CREDOR_POR_EMPRESA, EMPRESAS_COBRANCA_ATIVA, ROTULO_CREDOR } from "../_shared/credor-acordo.ts";
import { NOVO_MUNDO_3144_INSTANCE_ID } from "../_shared/novo-mundo-3144.ts";
const principalPrimeiro = (ids: string[]) => ids.includes(NOVO_MUNDO_3144_INSTANCE_ID) ? [NOVO_MUNDO_3144_INSTANCE_ID, ...ids.filter((i) => i !== NOVO_MUNDO_3144_INSTANCE_ID)] : ids;

const DONO = "ee649720-b8ce-47a2-859e-100a3a9ae6bb";
const TEMPLATE = "abertura_para_reagendamento_de_pagamento";
const EMPRESAS_RECUPERACAO: string[] = [...EMPRESAS_COBRANCA_ATIVA];
const nomeCredor = (empresa: string) => ROTULO_CREDOR[CREDOR_POR_EMPRESA[empresa]] ?? empresa;
const PREV_TEMPLATE = "novo_lembrete_envio_boleto_variavel";
const PREV_NOME = "Lembrete preventivo auto";
const PREV_TEMPLATE_POR_CREDOR: Record<string, string> = {
  UME: "segunda_via_pix_portal_ume",
  "ODRES CRED": "segunda_via_pix_portal_odres",
};

const json = (p: unknown, status = 200) =>
  new Response(JSON.stringify(p), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const isoBRT = (d = 0) => new Date(Date.now() - 3 * 3600_000 + d * 86400_000).toISOString().slice(0, 10);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return json({ success: false, error: "Configuração interna indisponível" }, 500);
  const db = createClient(url, key);
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const { data: ok } = await db.rpc("recuperacao_quebrados_autorizada", { p_token: token });
  if (ok !== true) return json({ success: false, error: "Acesso interno obrigatório" }, 403);

  const body = await req.json().catch(() => ({}));
  // Colchão: cobre todas as parcelas vencidas do mês corrente (mínimo o valor pedido).
  const diaMes = new Date(Date.now() - 3 * 3600_000).getUTCDate();
  const dias = Math.min(31, Math.max(1, Number(body?.dias ?? 7), diaMes));
  if (new Date(Date.now() - 3 * 3600_000).getUTCDay() === 0) return json({ success: true, pulado: "domingo" });

  const hoje = isoBRT(0), inicio = isoBRT(-dias);
  const rows: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("pagamentos")
      .select("data_prevista,valor_parcela,acordos!inner(cliente_nome,cliente_telefone,cliente_cpf,empresa,status)")
      .eq("status", "pendente").gte("data_prevista", inicio).lt("data_prevista", hoje)
      .eq("acordos.status", "ativo").in("acordos.empresa", EMPRESAS_RECUPERACAO)
      .order("data_prevista", { ascending: false }).range(from, from + 999);
    if (error) return json({ success: false, error: error.message }, 500);
    rows.push(...(data || []));
    if (!data || data.length < 1000) break;
  }

  // Últimos 3 dias já acionados por esta rotina ficam de fora.
  // A repescagem da 1ª parcela também conta, para o cliente não receber os dois modelos em sequência.
  const { data: jobs } = await db.from("envio_meta_job").select("id")
    .eq("user_id", DONO).or(`nome_campanha.ilike."Recuperação quebrados%",nome_campanha.ilike."${REPESCAGEM_NOME}%"`)
    .gte("created_at", new Date(Date.now() - 3 * 86400_000).toISOString());
  const recentes = new Set<string>();
  const jobIds = (jobs || []).map((j: any) => j.id);
  for (let i = 0; i < jobIds.length; i += 50) {
    for (let from = 0; ; from += 1000) {
      const { data } = await db.from("envio_meta_job_item").select("telefone")
        .in("job_id", jobIds.slice(i, i + 50)).range(from, from + 999);
      for (const it of data || []) recentes.add(String(it.telefone || "").replace(/\D/g, "").slice(-8));
      if (!data || data.length < 1000) break;
    }
  }

  const mesAtual = hoje.slice(0, 7);

  // ===== Repescagem da 1ª parcela (D+1 a D+3): campanha própria, 1 por dia por número =====
  let repescagem: any = null;
  const sufRepescagem = new Set<string>();
  try {
    repescagem = await lancarRepescagem(db, url, key, hoje, mesAtual);
    for (const s of repescagem?.sufixos || []) sufRepescagem.add(s);
  } catch (e) { repescagem = { success: false, error: e instanceof Error ? e.message : String(e) }; }
  console.log("[repescagem-1a-parcela]", JSON.stringify({ ...repescagem, sufixos: undefined }));
  for (const s of sufRepescagem) recentes.add(s);

  const pagas = await carregarParcelasPagas(db, rows.map((r: any) => r.acordos?.cliente_cpf));
  let puladosPagos = 0;
  const porSuf = new Map<string, any>();
  for (const r of rows) {
    const a = r.acordos;
    if (parcelaJaPaga(pagas, a?.cliente_cpf, a?.empresa, r.data_prevista, mesAtual)) { puladosPagos++; continue; }
    let tel = String(a?.cliente_telefone || "").replace(/\D/g, "");
    if (tel.length < 10 || tel.length > 13) continue;
    if (!tel.startsWith("55")) tel = `55${tel}`;
    if (tel.length < 12) continue;
    const suf = tel.slice(-8);
    if (recentes.has(suf)) continue;
    const atual = porSuf.get(suf);
    if (atual) { atual.saldo += Number(r.valor_parcela || 0); continue; }
    const p = String(a?.cliente_nome || "cliente").trim().split(/\s+/)[0] || "cliente";
    const nome = p[0].toUpperCase() + p.slice(1).toLowerCase();
    const [y, m, d] = r.data_prevista.split("-");
    const credor = nomeCredor(a.empresa);
    porSuf.set(suf, { telefone: tel, nome, cpf: a.cliente_cpf || undefined, saldo: Number(r.valor_parcela || 0),
      vars: { name: nome, nome, "1": nome, "2": credor, "3": `${d}/${m}/${y}` } });
  }
  // ===== Acordos já QUEBRADOS (1ª parcela vencida entre 11 e 60 dias) =====
  // Cadência: no máximo 1 mensagem a cada 15 dias por número; pula quem já tem acordo ativo.
  const { data: jobs15 } = await db.from("envio_meta_job").select("id")
    .eq("user_id", DONO).ilike("nome_campanha", "Recuperação quebrados%")
    .gte("created_at", new Date(Date.now() - 15 * 86400_000).toISOString());
  const recentes15 = new Set<string>(recentes);
  const ids15 = (jobs15 || []).map((j: any) => j.id).filter((id: string) => !jobIds.includes(id));
  for (let i = 0; i < ids15.length; i += 50) {
    for (let from = 0; ; from += 1000) {
      const { data } = await db.from("envio_meta_job_item").select("telefone")
        .in("job_id", ids15.slice(i, i + 50)).range(from, from + 999);
      for (const it of data || []) recentes15.add(String(it.telefone || "").replace(/\D/g, "").slice(-8));
      if (!data || data.length < 1000) break;
    }
  }
  const quebrados: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("acordos")
      .select("cliente_nome,cliente_telefone,cliente_cpf,empresa,data_primeiro_pagamento,valor_parcela")
      .eq("status", "quebrado").in("empresa", EMPRESAS_RECUPERACAO)
      .gte("data_primeiro_pagamento", isoBRT(-60)).lte("data_primeiro_pagamento", isoBRT(-11))
      .range(from, from + 999);
    if (error) break;
    quebrados.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  const cpfsQ = [...new Set(quebrados.map((q) => String(q.cliente_cpf || "").replace(/\D/g, "")).filter(Boolean))];
  const cpfsAtivos = new Set<string>();
  for (let i = 0; i < cpfsQ.length; i += 200) {
    const { data } = await db.from("acordos").select("cliente_cpf").eq("status", "ativo")
      .in("cliente_cpf", cpfsQ.slice(i, i + 200));
    for (const a of data || []) cpfsAtivos.add(String(a.cliente_cpf || "").replace(/\D/g, ""));
  }
  // Acordos ainda "ativos" com parcela pendente vencida há 11–60 dias (na prática, quebrados).
  const ativosAtrasados: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("pagamentos")
      .select("data_prevista,valor_parcela,acordos!inner(cliente_nome,cliente_telefone,cliente_cpf,empresa,status)")
      .eq("status", "pendente").gte("data_prevista", isoBRT(-60)).lte("data_prevista", isoBRT(-11))
      .eq("acordos.status", "ativo").in("acordos.empresa", EMPRESAS_RECUPERACAO)
      .order("data_prevista", { ascending: true }).range(from, from + 999);
    if (error) break;
    for (const r of data || []) ativosAtrasados.push({ ...r.acordos, data_primeiro_pagamento: r.data_prevista,
      valor_parcela: r.valor_parcela, _ativo: true });
    if (!data || data.length < 1000) break;
  }
  let qtdQuebrados = 0;
  pagas.push(...await carregarParcelasPagas(db, [...ativosAtrasados, ...quebrados].map((a: any) => a.cliente_cpf)));
  for (const a of [...ativosAtrasados, ...quebrados]) {
    if (!a._ativo && cpfsAtivos.has(String(a.cliente_cpf || "").replace(/\D/g, ""))) continue;
    if (parcelaJaPaga(pagas, a.cliente_cpf, a.empresa, String(a.data_primeiro_pagamento).slice(0, 10), mesAtual)) { puladosPagos++; continue; }
    let tel = String(a.cliente_telefone || "").replace(/\D/g, "");
    if (tel.length < 10 || tel.length > 13) continue;
    if (!tel.startsWith("55")) tel = `55${tel}`;
    if (tel.length < 12) continue;
    const suf = tel.slice(-8);
    if (recentes15.has(suf) || porSuf.has(suf)) continue;
    const p = String(a.cliente_nome || "cliente").trim().split(/\s+/)[0] || "cliente";
    const nome = p[0].toUpperCase() + p.slice(1).toLowerCase();
    const [y, m, d] = String(a.data_primeiro_pagamento).slice(0, 10).split("-");
    const credor = nomeCredor(a.empresa);
    porSuf.set(suf, { telefone: tel, nome, cpf: a.cliente_cpf || undefined, saldo: Number(a.valor_parcela || 0),
      vars: { name: nome, nome, "1": nome, "2": credor, "3": `${d}/${m}/${y}` } });
    qtdQuebrados++;
  }
  console.log(`[recuperacao-quebrados] vencidos=${porSuf.size - qtdQuebrados} quebrados=${qtdQuebrados} pulados_parcela_ja_paga=${puladosPagos}`);

  // ===== Lembrete preventivo D-1 (mesmo agendamento, campanha separada) =====
  let preventivo: unknown = null;
  try { preventivo = await lancarPreventivo(db, url, key, hoje, new Set([...porSuf.keys(), ...sufRepescagem])); }
  catch (e) { preventivo = { success: false, error: e instanceof Error ? e.message : String(e) }; }
  console.log("[lembrete-preventivo]", JSON.stringify(preventivo));

  const clientes = [...porSuf.values()];
  const rep = repescagem ? { ...repescagem, sufixos: undefined } : null;
  if (!clientes.length) return json({ success: true, clientes: 0, preventivo, repescagem: rep });

  const { data: inst } = await db.from("meta_whatsapp_instances").select("id")
    .eq("user_id", DONO).eq("ativo", true).eq("saude_status", "CONNECTED").eq("saude_quality", "GREEN")
    .eq("estado_pool", "ativo").eq("instancia_teste_aquecimento", false);
  const ids = (inst || []).map((i: any) => i.id);
  const { data: tpls } = await db.from("meta_whatsapp_templates").select("id,instancia_id")
    .in("instancia_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"])
    .eq("nome_template", TEMPLATE).eq("status", "approved").ilike("categoria", "utility");
  const byInst: Record<string, string> = {};
  for (const t of tpls || []) byInst[t.instancia_id] = t.id;
  const instIds = principalPrimeiro(Object.keys(byInst));
  if (!instIds.length) return json({ success: false, error: "nenhum número GREEN com o modelo" }, 400);

  const resp = await fetch(`${url}/functions/v1/envio-meta-massa-iniciar`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      asUserId: DONO, template: { id: byInst[instIds[0]], nome_template: TEMPLATE },
      instanciaIds: instIds, templateIdByInstance: byInst, clientes, minSec: 3, maxSec: 8,
      nomeCampanha: `Recuperação quebrados auto ${hoje}`, validarNoEnvio: false,
    }),
  });
  const out = await resp.json().catch(() => ({}));
  return json({ success: resp.ok, clientes: clientes.length, quebrados: qtdQuebrados, numeros: instIds.length, resultado: out, preventivo, repescagem: rep }, resp.ok ? 200 : 500);
});

// 1ª parcela pendente de acordos ativos vencida há 1–3 dias. Botões do modelo: o IAGO emite o PIX
// (SIM) ou pergunta a nova data (ALTERAR DATA). Devolve os sufixos acionados para as outras etapas pularem.
async function lancarRepescagem(db: any, url: string, key: string, hoje: string, mesAtual: string) {
  const datas = datasRepescagem(hoje);
  if (!datas.length) return { success: true, clientes: 0, sufixos: [] };
  const rows: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("pagamentos")
      .select("numero_parcela,data_prevista,valor_parcela,acordos!inner(cliente_nome,cliente_telefone,cliente_cpf,empresa,status)")
      .eq("status", "pendente").eq("numero_parcela", 1).in("data_prevista", datas)
      .eq("acordos.status", "ativo").in("acordos.empresa", EMPRESAS_RECUPERACAO)
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const r of data || []) rows.push({ ...r.acordos, numero_parcela: r.numero_parcela, data_prevista: r.data_prevista, valor_parcela: r.valor_parcela });
    if (!data || data.length < 1000) break;
  }
  // Só um envio por dia por número, mesmo se a rotina rodar de novo.
  const excluir = new Set<string>();
  const { data: jobsHoje } = await db.from("envio_meta_job").select("id")
    .eq("user_id", DONO).ilike("nome_campanha", `${REPESCAGEM_NOME}%`)
    .gte("created_at", new Date(Date.now() - 20 * 3600_000).toISOString());
  for (const j of jobsHoje || []) {
    for (let from = 0; ; from += 1000) {
      const { data } = await db.from("envio_meta_job_item").select("telefone").eq("job_id", j.id).range(from, from + 999);
      for (const it of data || []) excluir.add(String(it.telefone || "").replace(/\D/g, "").slice(-8));
      if (!data || data.length < 1000) break;
    }
  }
  const pagas = await carregarParcelasPagas(db, rows.map((r: any) => r.cliente_cpf));
  const semPagos = rows.filter((r: any) => !parcelaJaPaga(pagas, r.cliente_cpf, r.empresa, r.data_prevista, mesAtual));
  const clientes = montarClientesRepescagem(semPagos, hoje, excluir);
  const sufixos = [...excluir, ...clientes.map((c) => c.telefone.slice(-8))];
  const base = { pendentes: rows.length, pulados_parcela_ja_paga: rows.length - semPagos.length, sufixos };
  if (!clientes.length) return { success: true, clientes: 0, ...base };

  const { data: inst } = await db.from("meta_whatsapp_instances").select("id")
    .eq("user_id", DONO).eq("ativo", true).eq("saude_status", "CONNECTED").eq("saude_quality", "GREEN")
    .eq("estado_pool", "ativo").eq("instancia_teste_aquecimento", false);
  const ids = (inst || []).map((i: any) => i.id);
  const { data: tpls } = await db.from("meta_whatsapp_templates").select("id,instancia_id")
    .in("instancia_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"])
    .eq("nome_template", REPESCAGEM_TEMPLATE).eq("status", "approved").ilike("categoria", "utility");
  const byInst: Record<string, string> = {};
  for (const t of tpls || []) byInst[t.instancia_id] = t.id;
  const instIds = principalPrimeiro(Object.keys(byInst));
  if (!instIds.length) return { success: false, clientes: clientes.length, error: "nenhum número GREEN com o modelo Utility", ...base, sufixos: [] };

  const resp = await fetch(`${url}/functions/v1/envio-meta-massa-iniciar`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      asUserId: DONO, template: { id: byInst[instIds[0]], nome_template: REPESCAGEM_TEMPLATE },
      instanciaIds: instIds, templateIdByInstance: byInst, clientes, minSec: 5, maxSec: 10,
      nomeCampanha: `${REPESCAGEM_NOME} ${hoje}`, validarNoEnvio: false,
    }),
  });
  const out = await resp.json().catch(() => ({}));
  return { success: resp.ok && out?.success !== false, clientes: clientes.length, numeros: instIds.length, job_id: out?.job_id, erro: out?.error, ...base };
}

// Parcelas pendentes de acordos ativos que vencem amanhã (sábado: domingo e segunda).
async function lancarPreventivo(db: any, url: string, key: string, hoje: string, jaAcionados: Set<string>) {
  const datas = datasAlvoPreventivo(hoje);
  if (!datas.length) return { success: true, clientes: 0 };
  const rows: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("pagamentos")
      .select("data_prevista,valor_parcela,acordos!inner(cliente_nome,cliente_telefone,cliente_cpf,empresa,status)")
      .eq("status", "pendente").in("data_prevista", datas)
      .eq("acordos.status", "ativo").in("acordos.empresa", Object.keys(CREDOR_PREVENTIVO))
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const r of data || []) rows.push({ ...r.acordos, data_prevista: r.data_prevista, valor_parcela: r.valor_parcela });
    if (!data || data.length < 1000) break;
  }
  // Evita repetir no mesmo dia caso a rotina seja chamada de novo.
  const excluir = new Set(jaAcionados);
  const { data: jobsHoje } = await db.from("envio_meta_job").select("id")
    .eq("user_id", DONO).ilike("nome_campanha", `${PREV_NOME}%`)
    .gte("created_at", new Date(Date.now() - 20 * 3600_000).toISOString());
  for (const j of jobsHoje || []) {
    for (let from = 0; ; from += 1000) {
      const { data } = await db.from("envio_meta_job_item").select("telefone").eq("job_id", j.id).range(from, from + 999);
      for (const it of data || []) excluir.add(String(it.telefone || "").replace(/\D/g, "").slice(-8));
      if (!data || data.length < 1000) break;
    }
  }
  const pagasPrev = await carregarParcelasPagas(db, rows.map((r: any) => r.cliente_cpf));
  const semPagos = rows.filter((r: any) => !parcelaJaPaga(pagasPrev, r.cliente_cpf, r.empresa, r.data_prevista, hoje.slice(0, 7)));
  console.log(`[lembrete-preventivo] pulados_parcela_ja_paga=${rows.length - semPagos.length}`);
  const clientes = montarClientesPreventivo(semPagos, hoje, excluir);
  if (!clientes.length) return { success: true, clientes: 0 };

  const { data: inst } = await db.from("meta_whatsapp_instances").select("id")
    .eq("user_id", DONO).eq("ativo", true).eq("saude_status", "CONNECTED").eq("saude_quality", "GREEN")
    .eq("estado_pool", "ativo").eq("instancia_teste_aquecimento", false);
  const ids = (inst || []).map((i: any) => i.id);
  // Cada credor recebe o modelo do seu próprio portal (UME e Odres); Novo Mundo segue no modelo antigo.
  const grupos: Record<string, any[]> = {};
  for (const c of clientes) {
    const tpl = PREV_TEMPLATE_POR_CREDOR[c.vars["2"]] || PREV_TEMPLATE;
    (grupos[tpl] ||= []).push(c);
  }
  const resultados: any[] = [];
  for (const [tplNome, lista] of Object.entries(grupos)) {
    const { data: tpls } = await db.from("meta_whatsapp_templates").select("id,instancia_id")
      .in("instancia_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"])
      .eq("nome_template", tplNome).eq("status", "approved").ilike("categoria", "utility");
    const byInst: Record<string, string> = {};
    for (const t of tpls || []) byInst[t.instancia_id] = t.id;
    const instIds = principalPrimeiro(Object.keys(byInst));
    if (!instIds.length) { resultados.push({ template: tplNome, clientes: lista.length, error: "nenhum número GREEN com o modelo Utility" }); continue; }
    const resp = await fetch(`${url}/functions/v1/envio-meta-massa-iniciar`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        asUserId: DONO, template: { id: byInst[instIds[0]], nome_template: tplNome },
        instanciaIds: instIds, templateIdByInstance: byInst, clientes: lista, minSec: 5, maxSec: 10,
        nomeCampanha: `${PREV_NOME} ${tplNome} ${hoje}`, validarNoEnvio: false,
      }),
    });
    const out = await resp.json().catch(() => ({}));
    resultados.push({ template: tplNome, ok: resp.ok, clientes: lista.length, numeros: instIds.length, job_id: out?.job_id, erro: out?.error });
  }
  return { success: resultados.every((r) => r.ok), clientes: clientes.length, resultados };
}
