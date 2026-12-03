// Teste LIMPA NOME: pega até `limite` (padrão 1.000) telefones ainda não enviados de limpa_nome_leads
// e cria uma campanha Utility "confirmar_recebimento_de_mensagem" na caixa LIMPA NOME ({{1}} = 👋).
// Disparo pelo admin ou pelo agendador; 1 campanha por dia BRT; nunca domingo.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { requireCaller } from '../_shared/auth-guard.ts';
import { semInstanciasSoLembrete } from '../_shared/instancias-so-lembrete.ts';
import { FOLDER_LIMPA_NOME_INBOX } from '../_shared/vendas-limpa-nome.ts';

const DONO = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
const TEMPLATE = 'confirmar_recebimento_de_mensagem';
const json = (p: unknown, s = 200) => new Response(JSON.stringify(p), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const caller = await requireCaller(req, { user: 'admin', scheduler: true, corsHeaders });
  if (caller instanceof Response) return caller;
  const url = Deno.env.get('SUPABASE_URL')!;
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const db = createClient(url, key);
  const body = await req.json().catch(() => ({}));
  const limite = Math.min(1000, Math.max(1, Number(body?.limite) || 1000));

  const brt = new Date(Date.now() - 3 * 3600_000);
  if (brt.getUTCDay() === 0) return json({ success: true, pulado: 'domingo' });
  const nomeCampanha = `LIMPA NOME ${brt.toISOString().slice(0, 10)}`;
  const { data: ja } = await db.from('envio_meta_job').select('id').eq('user_id', DONO).eq('nome_campanha', nomeCampanha).limit(1);
  if (ja?.length && body?.forcar !== true) return json({ success: true, pulado: 'campanha do dia já criada', job_id: ja[0].id });

  const { data: leads } = await db.from('limpa_nome_leads').select('id,telefone').is('enviado_em', null)
    .order('created_at').order('id').limit(limite);
  if (body?.simular === true) return json({ success: true, simulado: true, prontos: leads?.length || 0 });
  if (!leads?.length) return json({ success: false, error: 'base de teste vazia ou toda enviada' }, 400);

  const { data: inst } = await db.from('meta_whatsapp_instances').select('id')
    .eq('user_id', DONO).eq('ativo', true).eq('saude_status', 'CONNECTED').eq('saude_quality', 'GREEN')
    .eq('estado_pool', 'ativo').eq('instancia_teste_aquecimento', false);
  const ids = semInstanciasSoLembrete((inst || []).map((i: any) => i.id));
  const { data: tpls } = await db.from('meta_whatsapp_templates').select('id,instancia_id')
    .in('instancia_id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000'])
    .eq('nome_template', TEMPLATE).eq('status', 'approved').ilike('categoria', 'utility');
  const byInst: Record<string, string> = {};
  for (const t of tpls || []) byInst[t.instancia_id] = t.id;
  const nums = Object.keys(byInst).sort(() => Math.random() - 0.5).slice(0, 20);
  if (!nums.length) return json({ success: false, error: 'nenhum número GREEN com o modelo aprovado' }, 400);

  const clientes = leads.map((l) => ({ telefone: l.telefone, nome: '👋', vars: { '1': '👋' } }));
  const resp = await fetch(`${url}/functions/v1/envio-meta-massa-iniciar`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      asUserId: DONO, template: { id: byInst[nums[0]], nome_template: TEMPLATE }, instanciaIds: nums,
      templateIdByInstance: Object.fromEntries(nums.map((n) => [n, byInst[n]])), clientes,
      minSec: 5, maxSec: 10, diasAntirrepeticao: 30, nomeCampanha, folderId: FOLDER_LIMPA_NOME_INBOX, validar_no_envio: false,
    }),
  });
  const out = await resp.json().catch(() => ({}));
  if (!resp.ok || out?.success === false) return json({ success: false, error: out?.error || `HTTP ${resp.status}` }, 500);
  await db.from('limpa_nome_leads').update({ enviado_em: new Date().toISOString(), job_id: out.job_id }).in('id', leads.map((l) => l.id));
  console.log('[limpa-nome-campanha]', JSON.stringify({ clientes: clientes.length, job: out.job_id, numeros: nums.length }));
  return json({ success: true, job_id: out.job_id, clientes: clientes.length, numeros: nums.length });
});
