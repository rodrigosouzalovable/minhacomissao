// Sincroniza o Relatório de Acionamentos com os dados do Inbox Meta Oficial
// e envia resumo no WhatsApp (parcial de hora em hora + consolidado do dia).
import { requireCaller } from '../_shared/auth-guard.ts';
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.88.0";
import { notificarNumeros } from "../_shared/notificar-numeros.ts";
import { resumoCpcaAmaral, type MarcacaoAcordo } from './amaral-cpca.ts';
import { qualificacaoNoDia } from './qualificacao-dia.ts';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DESTINATARIOS = ["62991672674"];

// Equipe do parceiro Thiago Nogueira (Amaral): relatório próprio, separado do admin.
const PARCEIRO_USER_ID = "a3e72fe9-5522-42ce-a0ce-fc1113a45f20";
const PARCEIRO_UAZAPI_ID = "1a4f42c9-10c9-41e8-9e21-d03dcb44f7a5";
const PARCEIRO_DESTINOS = ["556281645150", "556199425512", "556282914041"];

const HORAS = [
  "8h-9h", "9h-10h", "10h-11h", "11h-12h", "12h-13h", "13h-14h",
  "14h-15h", "15h-16h", "16h-17h", "17h-18h", "18h-19h",
];
const HORA_INICIO = 8; // 08h BRT
const horaLabel = (h: number) => `${h}h-${h + 1}h`;

const suf8 = (t: unknown) => String(t ?? "").replace(/\D/g, "").slice(-8);
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pct = (num: number, den: number) => (den > 0 ? `${((num / den) * 100).toFixed(1).replace(".", ",")}%` : "0%");

function brtParts(d: Date) {
  const s = d.toLocaleString("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  });
  // formato: 2026-08-05, 14:32
  const [dia, hm] = s.split(", ");
  const [hh, mm] = hm.split(":");
  return { dia, hora: Number(hh), minuto: Number(mm) };
}

// Lê todas as linhas paginando (a API corta o resultado em 1000 linhas por consulta)
async function fetchAll(
  build: () => any,
  ordem: string,
  passo = 1000,
  maxPaginas = 200,
): Promise<any[]> {
  const out: any[] = [];
  for (let p = 0; p < maxPaginas; p++) {
    const from = p * passo;
    const { data, error } = await build()
      .order(ordem, { ascending: true })
      .range(from, from + passo - 1);
    if (error) throw error;
    const lote = data || [];
    out.push(...lote);
    if (lote.length < passo) break;
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const __caller = await requireCaller(req, { scheduler: true, user: 'any' });
  if (__caller instanceof Response) return __caller;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    let body: any = {};
    try { body = await req.json(); } catch (_) { /* sem body */ }

    const agora = brtParts(new Date());

    // Envio de teste para um destino (grupo) específico
    if (body.action === "testar_destino") {
      if (!__caller.isAdmin) {
        return new Response(JSON.stringify({ error: "Apenas administradores podem testar destinos" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const jid = String(body.jid || "").trim();
      if (!jid) {
        return new Response(JSON.stringify({ error: "jid obrigatório" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const r = await notificarNumeros(supabase, {
        tipo: "relatorio_destino_teste",
        mensagem: `✅ Teste do relatório de acionamentos — ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`,
        destinatarios: [jid],
        instanciaPorDestino: body.instancia_id ? { [jid]: String(body.instancia_id) } : undefined,
      });
      return new Response(JSON.stringify(r), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const dia: string = body.dia || agora.dia;
    let notificar: boolean = body.notificar !== false;
    // Only the scheduler, internal calls or administrators send report messages.
    if (__caller.kind === "user" && !__caller.isAdmin) notificar = false;
    let consolidado: boolean = body.consolidado === true;

    // Reenvio manual (somente admin): força consolidado e ignora a trava diária
    const reenviar: boolean = body.reenviar === true;
    if (reenviar) {
      const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: u } = await supabase.auth.getUser(token);
      const uid = u?.user?.id;
      const { data: ehAdmin } = uid
        ? await supabase.rpc("has_role", { _user_id: uid, _role: "admin" })
        : { data: false };
      if (!ehAdmin) {
        return new Response(JSON.stringify({ error: "Apenas administradores podem reenviar o relatório" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      notificar = true;
      consolidado = true;
    }


    // Janela do dia em BRT
    const inicioDia = `${dia}T00:00:00-03:00`;
    const fimDia = `${dia}T23:59:59-03:00`;

    // === Mensagens do Inbox Meta no dia (paginado) ===
    const msgs = await fetchAll(
      () => supabase
        .from("meta_whatsapp_mensagens")
        .select("telefone, direcao, timestamp_msg, instancia_id")
        .gte("timestamp_msg", inicioDia)
        .lte("timestamp_msg", fimDia),
      "timestamp_msg",
    );

    // Instâncias Meta do parceiro (próprias + vinculadas) — nunca entram no relatório do admin
    const instParceiro = new Set<string>();
    {
      const [{ data: own }, { data: vinc }] = await Promise.all([
        supabase.from("meta_whatsapp_instances").select("id").eq("user_id", PARCEIRO_USER_ID),
        supabase.from("meta_instance_parceiros").select("instancia_id").eq("user_id", PARCEIRO_USER_ID),
      ]);
      (own || []).forEach((r: any) => instParceiro.add(r.id));
      (vinc || []).forEach((r: any) => instParceiro.add(r.instancia_id));
    }
    const msgsParceiro = (msgs || []).filter((m: any) => instParceiro.has(m.instancia_id));
    const msgsAdmin = (msgs || []).filter((m: any) => !instParceiro.has(m.instancia_id));

    // === Acordos criados no dia (paginado) ===
    const acordos = await fetchAll(
      () => supabase
        .from("acordos")
        .select("cliente_telefone, valor_total, criado_em")
        .gte("criado_em", inicioDia)
        .lte("criado_em", fimDia),
      "criado_em",
    );

    // === Acumulado do mês (dia 1 até o fim do dia do relatório) ===
    const acordosMes = await fetchAll(
      () => supabase
        .from("acordos")
        .select("valor_total, criado_em")
        .gte("criado_em", `${dia.slice(0, 7)}-01T00:00:00-03:00`)
        .lte("criado_em", fimDia),
      "criado_em",
    );
    const valorAcumuladoMes = (acordosMes || []).reduce((s: number, a: any) => s + Number(a.valor_total || 0), 0);

    const acordoSufixos = new Set(
      (acordos || []).map((a: any) => suf8(a.cliente_telefone)).filter((s: string) => s.length === 8),
    );

    // Acordos por faixa de hora — CPC-A = todo acordo lançado no sistema
    const acordosPorHora = new Map<string, number>();
    for (const h of HORAS) acordosPorHora.set(h, 0);
    for (const a of (acordos || []) as any[]) {
      const p = brtParts(new Date(a.criado_em));
      const label = horaLabel(p.hora);
      if (!acordosPorHora.has(label)) continue;
      acordosPorHora.set(label, (acordosPorHora.get(label) || 0) + 1);
    }

    // === Consultas do portal de negociação no dia (CPC por portal) ===
    const consultas = await fetchAll(
      () => supabase
        .from("consulta_cpf_notificacoes")
        .select("cpf, telefones_suffix, created_at")
        .gte("created_at", inicioDia)
        .lte("created_at", fimDia),
      "created_at",
    );

    // Buckets por hora: envios contam por volume; respostas por telefone único
    type Bucket = { envios: number; entrada: Set<string> };
    const buckets = new Map<string, Bucket>();
    for (const h of HORAS) buckets.set(h, { envios: 0, entrada: new Set() });

    for (const m of msgsAdmin as any[]) {
      const s = suf8(m.telefone);
      if (!s) continue;
      const p = brtParts(new Date(m.timestamp_msg));
      const label = horaLabel(p.hora);
      const b = buckets.get(label);
      if (!b) continue; // fora da faixa 08h-19h
      if (String(m.direcao) === "saida") b.envios++;
      else b.entrada.add(s);
    }

    // Portal: chave = sufixo do telefone quando existir, senão o CPF normalizado
    const portalBuckets = new Map<string, Set<string>>();
    for (const h of HORAS) portalBuckets.set(h, new Set());
    for (const c of (consultas || []) as any[]) {
      const p = brtParts(new Date(c.created_at));
      const set = portalBuckets.get(horaLabel(p.hora));
      if (!set) continue;
      const sufixos: string[] = Array.isArray(c.telefones_suffix)
        ? c.telefones_suffix.map((t: unknown) => suf8(t)).filter((s: string) => s.length === 8)
        : [];
      if (sufixos.length) sufixos.forEach((s) => set.add(s));
      else {
        const cpf = String(c.cpf ?? "").replace(/\D/g, "");
        if (cpf) set.add(`cpf:${cpf}`);
      }
    }

    // === Ligações da 3C Plus (cache local) ===
    const ligacoes = await fetchAll(
      () => supabase
        .from("tresc_ligacoes")
        .select("call_id, hora, telefone_sufixo, atendida")
        .eq("data", dia),
      "call_id",
    );

    // Toda ligação falada no discador conta como CPC (cliente localizado)
    type LigBucket = { total: number; alo: number; cpc: Set<string> };
    const ligBuckets = new Map<string, LigBucket>();
    for (const h of HORAS) ligBuckets.set(h, { total: 0, alo: 0, cpc: new Set() });
    for (const l of (ligacoes || []) as any[]) {
      const b = ligBuckets.get(String(l.hora));
      if (!b) continue;
      b.total++;
      if (!l.atendida) continue;
      b.alo++;
      const s = suf8(l.telefone_sufixo);
      if (s) b.cpc.add(s);
    }


    // WhatsApp/tentativas = volume de disparos. CPC = pessoa única por dia. CPC-A = acordos lançados.
    const jaContado = new Set<string>();
    const linhas: Array<{
      hora: string; whatsapp: number; ligacoes: number; alo: number; tentativas: number;
      cpc: number; cpca: number; cpcWhats: number; cpcLig: number; cpcPortal: number;
    }> = [];

    for (const h of HORAS) {
      const b = buckets.get(h)!;
      const lb = ligBuckets.get(h)!;
      const pb = portalBuckets.get(h)!;
      let cpcWhats = 0, cpcLig = 0, cpcPortal = 0;
      const whatsapp = b.envios;

      // CPC por WhatsApp (resposta do cliente)
      for (const s of b.entrada) {
        if (jaContado.has(s)) continue;
        jaContado.add(s);
        cpcWhats++;
      }
      // CPC por ligação falada no discador
      for (const s of lb.cpc) {
        if (jaContado.has(s)) continue;
        jaContado.add(s);
        cpcLig++;
      }
      // CPC por consulta no portal de negociação
      for (const s of pb) {
        if (jaContado.has(s)) continue;
        jaContado.add(s);
        cpcPortal++;
      }

      linhas.push({
        hora: h,
        whatsapp,
        ligacoes: lb.total,
        alo: lb.alo,
        tentativas: whatsapp + lb.total,
        cpc: cpcWhats + cpcLig + cpcPortal,
        cpca: acordosPorHora.get(h) || 0,
        cpcWhats,
        cpcLig,
        cpcPortal,
      });
    }


    // === Linhas já existentes (respeita edições manuais) ===
    const { data: existentes } = await supabase
      .from("relatorio_acionamentos")
      .select("hora, tentativas, whatsapp, alo, cpc, cpca, acordos_valor, whatsapp_manual, cpc_manual, cpca_manual, tentativas_manual, alo_manual")
      .eq("data", dia);
    const exMap = new Map<string, any>();
    (existentes || []).forEach((r: any) => exMap.set(r.hora, r));

    const upserts = linhas.map((l) => {
      const ex = exMap.get(l.hora) || {};
      return {
        data: dia,
        hora: l.hora,
        whatsapp_auto: l.whatsapp,
        ligacoes_auto: l.ligacoes,
        alo_auto: l.alo,
        cpc_auto: l.cpc,
        cpca_auto: l.cpca,
        cpc_whatsapp_auto: l.cpcWhats,
        cpc_ligacao_auto: l.cpcLig,
        cpc_portal_auto: l.cpcPortal,
        tentativas_auto: l.tentativas,
        whatsapp: ex.whatsapp_manual ? ex.whatsapp ?? 0 : l.whatsapp,
        alo: ex.alo_manual ? ex.alo ?? 0 : l.alo,
        cpc: ex.cpc_manual ? ex.cpc ?? 0 : l.cpc,
        cpca: ex.cpca_manual ? ex.cpca ?? 0 : l.cpca,
        tentativas: ex.tentativas_manual ? ex.tentativas ?? 0 : l.tentativas,
        sync_em: new Date().toISOString(),
      };
    });

    const { error: upErr } = await supabase
      .from("relatorio_acionamentos")
      .upsert(upserts, { onConflict: "data,hora" });
    if (upErr) throw upErr;


    // Totais (usa valores finais gravados + valor de acordos já existente na tabela)
    const { data: finais } = await supabase
      .from("relatorio_acionamentos")
      .select("hora, tentativas, whatsapp, alo, cpc, cpca, acordos_valor")
      .eq("data", dia);

    const tot = { tentativas: 0, whatsapp: 0, alo: 0, cpc: 0, cpca: 0, valor: 0 };
    (finais || []).forEach((r: any) => {
      tot.tentativas += r.tentativas || 0;
      tot.whatsapp += r.whatsapp || 0;
      tot.alo += r.alo || 0;
      tot.cpc += r.cpc || 0;
      tot.cpca += r.cpca || 0;
      tot.valor += Number(r.acordos_valor || 0);
    });

    const totalAcordos = (acordos || []).length;
    const valorAcordos = (acordos || []).reduce((s: number, a: any) => s + Number(a.valor_total || 0), 0);
    const totLigacoes = linhas.reduce((s, l) => s + l.ligacoes, 0);
    const cpcWhats = linhas.reduce((s, l) => s + l.cpcWhats, 0);
    const cpcLig = linhas.reduce((s, l) => s + l.cpcLig, 0);
    const cpcPortal = linhas.reduce((s, l) => s + l.cpcPortal, 0);


    // Alerta de coleta 3C parada (webhook e sync sem dados recentes)
    let alerta3c: string | null = null;
    {
      const { data: cfg3c } = await supabase
        .from("tresc_config")
        .select("ativo, ultimo_webhook_em, ultimo_sync")
        .maybeSingle();
      if (cfg3c?.ativo && dia === agora.dia) {
        const ts = [cfg3c.ultimo_webhook_em, cfg3c.ultimo_sync]
          .filter(Boolean)
          .map((v: any) => new Date(v).getTime());
        const ultimo = ts.length ? Math.max(...ts) : 0;
        const horas = ultimo ? (Date.now() - ultimo) / 3600000 : 999;
        if (agora.hora >= HORA_INICIO && agora.hora <= 19 && horas >= 2) {
          const quando = ultimo
            ? new Date(ultimo).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
            : "nunca";
          alerta3c = `⚠️ _Coleta 3C sem dados desde ${quando}_`;
        }
      }
    }

    // === Qualificações lançadas no dia ===
    const linhasQualif: string[] = [];
    const linhasQualifParceiro: string[] = [];
    const contagemParceiro = new Map<string, number>();
    const acordosParceiro: MarcacaoAcordo[] = [];
    try {
      const { data: quals } = await supabase
        .from("meta_qualificacoes")
        .select("id, nome, ordem, parent_id")
        .order("ordem", { ascending: true });
      const qualRows = await fetchAll(
        () => supabase
          .from("meta_contato_qualificacao")
          .select("qualificacao_id, contato_id, created_at, updated_at")
          .or(`and(created_at.gte.${inicioDia},created_at.lte.${fimDia}),and(updated_at.gte.${inicioDia},updated_at.lte.${fimDia})`),
        "created_at",
      );
      // Separa por dono da instância do contato
      const contatoIds = [...new Set((qualRows || []).map((r: any) => r.contato_id).filter(Boolean))];
      const contatoParceiro = new Set<string>();
      const contatoAdmin = new Set<string>();
      for (let i = 0; i < contatoIds.length; i += 200) {
        const { data: cs } = await supabase.from("meta_whatsapp_contatos")
          .select("id, instancia_id, meta_whatsapp_instances(user_id)").in("id", contatoIds.slice(i, i + 200));
        (cs || []).forEach((c: any) => {
          if (instParceiro.has(c.instancia_id)) contatoParceiro.add(c.id);
          else if (c.meta_whatsapp_instances?.user_id === "ee649720-b8ce-47a2-859e-100a3a9ae6bb") contatoAdmin.add(c.id);
        });
      }
      const contagem = new Map<string, number>();
      for (const r of (qualRows || []) as any[]) {
        if (!contatoParceiro.has(r.contato_id) && !contatoAdmin.has(r.contato_id)) continue;
        if (!qualificacaoNoDia(r, contatoParceiro.has(r.contato_id), inicioDia, fimDia)) continue;
        const mapa = contatoParceiro.has(r.contato_id) ? contagemParceiro : contagem;
        mapa.set(r.qualificacao_id, (mapa.get(r.qualificacao_id) || 0) + 1);
        if (contatoParceiro.has(r.contato_id) && r.qualificacao_id === 'cc1df1df-38b3-4be8-a020-b74ba2271388') {
          acordosParceiro.push({ contato_id: r.contato_id, created_at: r.created_at });
        }
      }
      const todas = ((quals || []) as any[]);
      const primarias = todas.filter((q) => !q.parent_id);
      const montar = (cont: Map<string, number>, destino: string[]) => {
        const totalQualif = primarias.reduce((s, q) => s + (cont.get(q.id) || 0), 0);
        if (primarias.length === 0) return;
        destino.push("");
        destino.push(`*🏷️ Qualificações do dia:* ${totalQualif}`);
        for (const q of primarias) {
          destino.push(`  • ${q.nome}: ${cont.get(q.id) || 0}`);
          for (const m of todas.filter((x) => x.parent_id === q.id)) {
            const n = cont.get(m.id) || 0;
            if (n > 0) destino.push(`      - ${m.nome}: ${n}`);
          }
        }
      };
      montar(contagem, linhasQualif);
      montar(contagemParceiro, linhasQualifParceiro);
    } catch (e) { throw new Error(`Não foi possível calcular qualificações/CPC-A: ${e instanceof Error ? e.message : String(e)}`); }

    let enviado: any = { skipped: true };
    let enviadoParceiro: any = { skipped: true };
    if (notificar) {
      const [a, m, d] = dia.split("-");
      const dataFmt = `${d}/${m}/${a}`;
      const titulo = consolidado
        ? `📊 *RELATÓRIO CONSOLIDADO — ${dataFmt}*`
        : `📊 *PARCIAL ${dataFmt} — ${String(agora.hora).padStart(2, "0")}h*`;

      // Ratificação de ocorrências em CPC (por origem, maior → menor)
      const ocorrencias = [
        { nome: "WhatsApp", volume: cpcWhats },
        { nome: "Portal de negociação", volume: cpcPortal },
        { nome: "Ligação (3C)", volume: cpcLig },
      ].sort((x, y) => y.volume - x.volume);

      const linhasMsg = consolidado
        ? [
            titulo,
            "",
            `📣 Volume Total Acionado: *${tot.tentativas}*  (100%)`,
            `   ↳ WhatsApp (Meta): ${tot.whatsapp} • Ligações (3C): ${totLigacoes} (Alô: ${tot.alo})`,
            "",
            `🗣️ CPC: *${tot.cpc}*  (${pct(tot.cpc, tot.tentativas)} do acionado)`,
            `🤝 CPC-A: *${tot.cpca}*  (${pct(tot.cpca, tot.cpc)} do CPC)`,
            "",
            "*📋 Ratificação de ocorrências em CPC:*",
            ...ocorrencias.map((o, i) => `  ${i + 1}. ${o.nome} — ${o.volume}`),
            "",
            `📄 Acordos lançados: *${totalAcordos}*`,
            `💵 Valor em acordos: *${brl(valorAcordos || tot.valor)}*`,
            `📆 Acumulado do mês: *${brl(valorAcumuladoMes)}*`,
            ...linhasQualif,
            ...(alerta3c ? ["", alerta3c] : []),
            "",
            "*Por hora (acion. / CPC / CPC-A):*",
            ...(finais || [])
              .slice()
              .sort((x: any, y: any) => HORAS.indexOf(x.hora) - HORAS.indexOf(y.hora))
              .filter((r: any) => (r.tentativas || 0) + (r.cpc || 0) > 0)
              .map((r: any) => `• ${r.hora}: ${r.tentativas || 0} / ${r.cpc || 0} / ${r.cpca || 0}`),
          ]
        : [
            titulo,
            "",
            `📣 Acionamentos: *${tot.tentativas}*`,
            `💬 WhatsApp (Meta): *${tot.whatsapp}*`,
            `📞 Ligações (3C): *${totLigacoes}*  | Alô: *${tot.alo}* (${pct(tot.alo, totLigacoes)})`,
            `🗣️ Interações/CPC: *${tot.cpc}*  (${pct(tot.cpc, tot.tentativas)})`,
            `   ↳ WhatsApp: ${cpcWhats} • Ligação: ${cpcLig} • Portal: ${cpcPortal}`,
            `🤝 CPC-A: *${tot.cpca}*  (${pct(tot.cpca, tot.cpc)})`,
            `📄 Acordos lançados: *${totalAcordos}*`,
            `💵 Valor em acordos: *${brl(valorAcordos || tot.valor)}*`,
            `📆 Acumulado do mês: *${brl(valorAcumuladoMes)}*`,
            ...linhasQualif,
            ...(alerta3c ? ["", alerta3c] : []),
            "",
            "*Por hora (acion. / CPC / CPC-A):*",
            ...(finais || [])
              .slice()
              .sort((x: any, y: any) => HORAS.indexOf(x.hora) - HORAS.indexOf(y.hora))
              .filter((r: any) => (r.tentativas || 0) + (r.cpc || 0) > 0)
              .map((r: any) => `• ${r.hora}: ${r.tentativas || 0} / ${r.cpc || 0} / ${r.cpca || 0}`),
          ];

      const chaveBase = consolidado
        ? `relat-acion-consol-${dia}`
        : `relat-acion-${dia}-${String(agora.hora).padStart(2, "0")}h`;
      const chave = reenviar ? `${chaveBase}:reenvio-${Date.now()}` : chaveBase;

      // Destinos extras configurados (grupos de WhatsApp)
      const { data: destinos } = await supabase
        .from("relatorio_destinos")
        .select("id, jid, instancia_id")
        .eq("ativo", true);
      const grupos = (destinos || [])
        .map((d: any) => String(d.jid || "").trim())
        .filter((j: string) => j.length > 0);

      // A instância "fixada" no destino é apenas preferência e só vale se ainda existir e estiver ativa.
      const idsFixados = (destinos || [])
        .map((d: any) => d.instancia_id)
        .filter((v: any) => !!v);
      let idsValidos = new Set<string>();
      if (idsFixados.length) {
        const { data: instAtivas } = await supabase
          .from("user_whatsapp_instances")
          .select("id")
          .in("id", idsFixados)
          .eq("ativo", true);
        idsValidos = new Set((instAtivas || []).map((i: any) => i.id));
      }
      const instanciaPorDestino: Record<string, string> = {};
      for (const d of (destinos || []) as any[]) {
        const j = String(d.jid || "").trim();
        if (j && d.instancia_id && idsValidos.has(d.instancia_id)) instanciaPorDestino[j] = d.instancia_id;
      }

      enviado = await notificarNumeros(supabase, {
        tipo: consolidado ? "relatorio_acionamentos_dia" : "relatorio_acionamentos_hora",
        mensagem: linhasMsg.join("\n"),
        destinatarios: [...DESTINATARIOS, ...grupos],
        instanciaPorDestino,
        chaveIdempotencia: chave,
      });

      // Auto-cura: grava no destino a instância que realmente conseguiu enviar
      const usadas = (enviado as any)?.instanciaUsadaPorDestino || {};
      for (const d of (destinos || []) as any[]) {
        const j = String(d.jid || "").trim();
        const usada = usadas[j];
        if (j && usada && usada !== d.instancia_id) {
          await supabase.from("relatorio_destinos").update({ instancia_id: usada }).eq("id", d.id);
        }
      }

      // Avisa quando o relatório não saiu para ninguém (falha silenciosa por dias)
      if (!(enviado as any)?.skipped && ((enviado as any)?.enviados ?? 0) === 0) {
        const motivo = ((enviado as any)?.erros || []).slice(0, 3).join(" | ").slice(0, 400) || "motivo desconhecido";
        try {
          await notificarNumeros(supabase, {
            tipo: "relatorio_acionamentos_falha",
            mensagem: `⚠️ *Relatório de acionamentos não foi enviado*\n${titulo}\n\nMotivo: ${motivo}\n\nVerifique as instâncias no painel (conexão/banimento).`,
            destinatarios: DESTINATARIOS,
            chaveIdempotencia: `${chave}:falha`,
          });
        } catch (_) { /* aviso é best-effort */ }
      }

      // ===== Relatório da equipe do parceiro (somente pela instância UAZAPI dele) =====
      try {
        enviadoParceiro = await enviarRelatorioParceiro(supabase, {
          titulo: `${titulo} • EQUIPE AMARAL`, msgs: msgsParceiro, linhasQualif: linhasQualifParceiro,
          acordos: acordosParceiro,
          chave: reenviar ? `relat-amaral-${chaveBase}:reenvio-${Date.now()}` : `relat-amaral-${chaveBase}`,
        });
        if ((enviadoParceiro as any)?.enviados === 0 && !(enviadoParceiro as any)?.skipped) {
          await notificarNumeros(supabase, {
            tipo: "relatorio_acionamentos_falha",
            mensagem: `⚠️ *Relatório da EQUIPE AMARAL não foi enviado*\n${titulo}\n\nMotivo: ${((enviadoParceiro as any).erros || []).join(" | ").slice(0, 300)}\n\nVerifique o número AMARAL 62 8246-4937.`,
            destinatarios: DESTINATARIOS,
            chaveIdempotencia: `relat-amaral-${chave}:falha`,
          });
        }
      } catch (e) { console.error("relatório parceiro falhou", e); }


    }


    return new Response(JSON.stringify({ ok: true, dia, totais: tot, totalAcordos, valorAcordos, notificacao: enviado, notificacao_parceiro: enviadoParceiro }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("relatorio-acionamentos-sync erro:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});


// Relatório isolado: WhatsApp, CPC, CPC-A por marcação e qualificações, sem valores financeiros.
async function enviarRelatorioParceiro(
  supabase: any,
  p: { titulo: string; msgs: any[]; linhasQualif: string[]; chave: string; acordos: MarcacaoAcordo[] },
): Promise<{ enviados: number; erros: string[]; skipped?: string }> {
  const { data: ja } = await supabase.from("admin_notificacoes_log")
    .select("id").eq("chave_idempotencia", p.chave).limit(1);
  if ((ja || []).length) return { enviados: 0, erros: [], skipped: "já enviado" };

  const porHora = new Map<string, { envios: number; entrada: Set<string> }>();
  for (const h of HORAS) porHora.set(h, { envios: 0, entrada: new Set() });
  for (const m of p.msgs) {
    const s = suf8(m.telefone);
    if (!s) continue;
    const b = porHora.get(horaLabel(brtParts(new Date(m.timestamp_msg)).hora));
    if (!b) continue;
    if (String(m.direcao) === "saida") b.envios++; else b.entrada.add(s);
  }
  const vistos = new Set<string>();
  const cpca = resumoCpcaAmaral(p.acordos);
  let totEnv = 0, totCpc = 0;
  const linhasHora: string[] = [];
  const faixas = [...new Set([...HORAS, ...Object.keys(cpca.porHora)])].sort((a, b) => parseInt(a) - parseInt(b));
  for (const h of faixas) {
    const b = porHora.get(h) ?? { envios: 0, entrada: new Set<string>() };
    let cpc = 0;
    for (const s of b.entrada) { if (!vistos.has(s)) { vistos.add(s); cpc++; } }
    totEnv += b.envios; totCpc += cpc;
    const acordos = cpca.porHora[h] ?? 0;
    if (b.envios + cpc + acordos > 0) linhasHora.push(`• ${h}: ${b.envios} / ${cpc} / ${acordos}`);
  }
  const texto = [
    p.titulo, "",
    `📣 Acionamentos: *${totEnv}*`,
    `💬 WhatsApp (Meta): *${totEnv}*`,
    `🗣️ Interações/CPC: *${totCpc}*  (${pct(totCpc, totEnv)})`,
    `   ↳ WhatsApp: ${totCpc}`,
    `🤝 CPC-A: *${cpca.total}*  (${pct(cpca.total, totCpc)} do CPC)`,
    ...p.linhasQualif,
    "", "*Por hora (acion. / CPC / CPC-A):*", ...linhasHora,
  ].join("\n");

  const { data: inst } = await supabase.from("user_whatsapp_instances")
    .select("server_url, instance_token, ativo").eq("id", PARCEIRO_UAZAPI_ID).maybeSingle();
  if (!inst?.ativo || !inst?.instance_token) return { enviados: 0, erros: ["instância AMARAL inativa"] };
  const url = `${String(inst.server_url).replace(/\/+$/, "")}/send/text`;
  const erros: string[] = [];
  let enviados = 0;
  for (const numero of PARCEIRO_DESTINOS) {
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", token: inst.instance_token },
        body: JSON.stringify({ number: numero, text: texto }),
        signal: AbortSignal.timeout(15000),
      });
      const t = await r.text();
      if (r.ok && !/"error"/i.test(t)) enviados++; else erros.push(`${numero.slice(-4)}: ${r.status} ${t.slice(0, 120)}`);
    } catch (e) { erros.push(`${numero.slice(-4)}: ${String(e).slice(0, 120)}`); }
    await new Promise((res) => setTimeout(res, 1500 + Math.random() * 2500));
  }
  if (enviados > 0) {
    await supabase.from("admin_notificacoes_log").insert({
      chave_idempotencia: p.chave, tipo: "relatorio_acionamentos_parceiro",
      mensagem: texto.slice(0, 4000), status: "enviado",
    }).then(() => {}, () => {});
  }
  return { enviados, erros };
}
