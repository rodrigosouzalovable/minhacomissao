// Campanha de encerramento da Novo Mundo (desconto à vista válido até 14/12/2026).
// Admin dispara um lote por vez; o lote vem pronto (texto da proposta por cliente) de
// config-privada/novo-mundo-final/loteN.json e sai em 3 campanhas paralelas com números separados,
// pelo modelo Utility informacoes_sobre_seu_debito. Clientes com acordo ativo ficam de fora.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { requireCaller } from '../_shared/auth-guard.ts';
import { semInstanciasSoLembrete } from '../_shared/instancias-so-lembrete.ts';

const DONO = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
const TEMPLATE = 'informacoes_sobre_seu_debito';
const PARTES = 3;
const json = (p: unknown, status = 200) =>
  new Response(JSON.stringify(p), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const Body = z.object({
  lote: z.number().int().min(1).max(4),
  agendarPara: z.string().datetime().optional(),
  simular: z.boolean().optional(),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const caller = await requireCaller(req, { user: 'admin', corsHeaders });
  if (caller instanceof Response) return caller;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ success: false, error: parsed.error.flatten().fieldErrors }, 400);
  const { lote, agendarPara, simular } = parsed.data;
  const url = Deno.env.get('SUPABASE_URL')!;
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const db = createClient(url, key);

  const nomeBase = `Novo Mundo final 14-12 L${lote}`;
  const { data: ja } = await db.from('envio_meta_job').select('id').eq('user_id', DONO).ilike('nome_campanha', `${nomeBase}%`).limit(1);
  if (ja?.length && !simular) return json({ success: true, pulado: 'lote já criado', job_id: ja[0].id });

  const { data: arq, error: eArq } = await db.storage.from('config-privada').download(`novo-mundo-final/lote${lote}.json`);
  if (eArq || !arq) return json({ success: false, error: 'arquivo do lote não encontrado' }, 404);
  let clientes = JSON.parse(await arq.text()) as Array<{ cpf: string; telefone: string; [k: string]: unknown }>;

  // Fora: quem tem acordo ativo (não oferecer desconto a quem já paga um acordo).
  const fmt = (d: string) => `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  const ativos = new Set<string>();
  const cpfs = [...new Set(clientes.map((c) => c.cpf))];
  for (let i = 0; i < cpfs.length; i += 300) {
    const l = cpfs.slice(i, i + 300);
    const { data } = await db.from('acordos').select('cliente_cpf').eq('status', 'ativo').in('cliente_cpf', [...l, ...l.map(fmt)]);
    for (const r of data || []) ativos.add(String(r.cliente_cpf).replace(/\D/g, '').padStart(11, '0'));
  }
  const antes = clientes.length;
  clientes = clientes.filter((c) => !ativos.has(c.cpf));

  const { data: inst } = await db.from('meta_whatsapp_instances').select('id')
    .eq('user_id', DONO).eq('ativo', true).eq('saude_status', 'CONNECTED').or('saude_quality.in.(GREEN,UNKNOWN),saude_quality.is.null')
    .eq('estado_pool', 'ativo').eq('instancia_teste_aquecimento', false);
  const ids = semInstanciasSoLembrete((inst || []).map((i: any) => i.id));
  const { data: tpls } = await db.from('meta_whatsapp_templates').select('id,instancia_id,body_text')
    .in('instancia_id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000'])
    .eq('nome_template', TEMPLATE).eq('status', 'approved').ilike('categoria', 'utility');
  const porInst: Record<string, string> = {};
  for (const t of tpls || []) if (String(t.body_text || '').includes('{{2}}')) porInst[t.instancia_id] = t.id;
  const nums = Object.keys(porInst).sort(() => Math.random() - 0.5);
  const resumo = { arquivo: antes, acordo_ativo: antes - clientes.length, enviar: clientes.length, numeros: nums.length };
  if (simular) return json({ success: true, simulado: true, resumo, amostra: clientes[0]?.vars });
  if (nums.length < PARTES) return json({ success: false, error: 'poucos números com o modelo aprovado', resumo }, 400);

  const resultados: unknown[] = [];
  for (let p = 0; p < PARTES; p++) {
    const n = nums.filter((_, i) => i % PARTES === p);
    const cli = clientes.filter((_, i) => i % PARTES === p);
    const byInst = Object.fromEntries(n.map((id) => [id, porInst[id]]));
    const resp = await fetch(`${url}/functions/v1/envio-meta-massa-iniciar`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        asUserId: DONO, template: { id: byInst[n[0]], nome_template: TEMPLATE },
        instanciaIds: n, templateIdByInstance: byInst,
        templateVariantes: [{ credor: 'novo_mundo', nome_template: TEMPLATE, template_id: byInst[n[0]], template_id_by_instance: byInst }],
        clientes: cli, minSec: 2, maxSec: 4, diasAntirrepeticao: 5,
        nomeCampanha: `${nomeBase} ${String.fromCharCode(65 + p)}`, folderId: null, credor: 'novo_mundo', agendarPara,
      }),
    });
    const out = await resp.json().catch(() => ({}));
    resultados.push({ parte: p + 1, numeros: n.length, clientes: cli.length, ok: resp.ok && out?.success !== false, job_id: out?.job_id, agendado_para: out?.agendado_para, ignorados_repetidos: out?.ignorados_repetidos, economia: (out?.economia_respiro ?? 0) + (out?.economia_inativos ?? 0), erro: out?.error });
  }
  console.log('[novo-mundo-campanha-final]', JSON.stringify({ lote, resumo, resultados }));
  return json({ success: true, resumo, resultados });
});
