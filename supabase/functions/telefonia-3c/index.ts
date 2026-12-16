import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';
import { requireCaller, asCaller } from '../_shared/auth-guard.ts';
import { CPF_BLOQUEADO, telefoneBrasil, pertenceAosTelefones, bloqueiaLigacao, agentesSeguros } from './regras.ts';
const schema = z.discriminatedUnion('acao', [
  z.object({ acao: z.literal('config') }),
  z.object({ acao: z.literal('salvar'), user_id: z.string().uuid(), agente_id: z.number().int().positive() }),
  z.object({ acao: z.literal('remover'), user_id: z.string().uuid() }),
  z.object({ acao: z.literal('ligar'), origem: z.enum(['inbox','cobmais']), contato_id: z.string().uuid().optional(), cpf: z.string().regex(/^\d{11}$/).optional(), telefone: z.string().min(10).max(30) }),
]);
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
async function provider(path: string, body?: unknown) {
  const key = Deno.env.get('UDC_C_PLUS_SOUZA_E_RIBEIRO_API_KEY');
  const api = Deno.env.get('LOVABLE_API_KEY');
  if (!key || !api) throw new Error('A conexão segura com a 3C Plus não está configurada.');
  const r = await fetch(`https://connector-gateway.lovable.dev/udc_c_plus_souza_e_ribeiro${path}`, {
    method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${api}`, 'X-Connection-Api-Key': key, 'Content-Type':'application/json', Accept: 'application/json', 'User-Agent': 'MeusAcordos/1.0' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await r.text();
  let out: any = {}; try { out = text ? JSON.parse(text) : {}; } catch { /* never expose non-JSON pages */ }
  if (!r.ok || (Number(out.status) >= 400)) {
    const status = r.ok ? Number(out.status) : r.status;
    console.error('3C Plus recusou requisição', status);
    // Only safe provider diagnostics, never whole user records, passwords or request headers.
    const detail = String(out.detail || out.title || 'A 3C Plus recusou a solicitação.').slice(0,500).replace(/3cs_[A-Za-z0-9]+/g, '[protegido]');
    throw new Error(`3C Plus (${status}): ${detail}`);
  }
  return out;
}
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const caller = await requireCaller(req, { user: 'any', corsHeaders });
  if (caller instanceof Response) return caller;
  if (caller.kind !== 'user') return json({ error: 'Somente operadores autenticados podem usar a telefonia.' },403);
  if (req.method !== 'POST') return json({ error:'Método não permitido.' },405);
  try {
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error:'Solicitação inválida.' },400);
    const b = parsed.data;
    const db = createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{ auth:{persistSession:false} });
    const own = asCaller(caller);
    const { data: adminRole, error: roleError } = await own.rpc('has_role',{_user_id:caller.userId,_role:'admin'});
    if (roleError) throw new Error('Não foi possível verificar sua permissão.');
    const admin = adminRole === true;
    if (b.acao === 'config') {
      const { data: vinculo, error } = await own.from('telefonia_3c_vinculos').select('user_id,agente_id,agente_nome,ramal').eq('user_id',caller.userId).maybeSingle();
      if (error) throw error;
      if (!admin) return json({ vinculo, admin:false });
      const [{data: usuarios,error:e1},{data:vinculos,error:e2},out] = await Promise.all([
        db.from('profiles').select('id,nome').eq('ativo',true).order('nome').limit(200),
        db.from('telefonia_3c_vinculos').select('user_id,agente_id,agente_nome,ramal').limit(200), provider('/users'),
      ]);
      if (e1 || e2) throw new Error('Não foi possível carregar os vínculos.');
      return json({admin:true,vinculo,usuarios,vinculos,agentes:agentesSeguros(out.data || [])});
    }
    if (b.acao === 'salvar' || b.acao === 'remover') {
      if (!admin) return json({error:'Somente administradores podem configurar ramais.'},403);
      if (b.acao === 'remover') {
        const {error} = await db.from('telefonia_3c_vinculos').delete().eq('user_id',b.user_id);
        if (error) throw error;
      } else {
        const {data:p,error:pe} = await db.from('profiles').select('id').eq('id',b.user_id).eq('ativo',true).maybeSingle();
        if (pe || !p) return json({error:'Funcionário não encontrado ou inativo.'},400);
        const agentes = agentesSeguros((await provider('/users')).data || []);
        const a = agentes.find(x=>x.id === b.agente_id);
        if (!a) return json({error:'Agente inativo ou sem ramal na 3C Plus.'},400);
        const {error} = await db.from('telefonia_3c_vinculos').upsert({user_id:b.user_id,agente_id:a.id,agente_nome:a.nome,ramal:a.ramal,atualizado_em:new Date().toISOString()});
        if (error) return json({error:error.code === '23505' ? 'Este agente ou ramal já pertence a outro funcionário.' : 'Não foi possível salvar o vínculo.'},409);
      }
      return json({success:true});
    }
    const tel = telefoneBrasil(b.telefone);
    let cpf = '';
    if (b.origem === 'inbox') {
      if (!b.contato_id) return json({error:'Conversa não informada.'},400);
      const {data:c,error} = await own.from('meta_whatsapp_contatos').select('id,telefone,cpf').eq('id',b.contato_id).maybeSingle();
      if (error || !c || !pertenceAosTelefones(tel,[c.telefone || ''])) return json({error:'Conversa ou telefone sem autorização.'},403);
      cpf = String(c.cpf || '').replace(/\D/g,'');
    } else {
      if (!b.cpf) return json({error:'CPF não informado.'},400);
      const {data:f,error} = await own.rpc('cobmais_ficha',{p_cpf:b.cpf});
      const ficha = f as any;
      if (error || !ficha?.cliente) return json({error:'Ficha sem autorização.'},403);
      // Telefones enriquecidos são pistas não confirmadas; não autorizam ligar pela ficha do CPF.
      const phones = [...(ficha.cliente.telefones || []),ficha.cliente.telefone].filter(Boolean);
      if (!pertenceAosTelefones(tel,phones)) return json({error:'O telefone não pertence a esta ficha.'},403);
      cpf = b.cpf;
    }
    const [{data:s,error:se},{data:proibido,error:pe},{data:extra,error:ee}] = await Promise.all([
      db.from('meta_destinatario_supressao').select('categoria').eq('telefone_sufixo',tel.slice(-8)).limit(20),
      db.from('ume_carteira_clientes').select('telefone,telefones').eq('cpf',CPF_BLOQUEADO).maybeSingle(),
      db.from('carteira_telefones_extra').select('telefone').eq('cpf',CPF_BLOQUEADO).limit(200),
    ]);
    if (se || pe || ee) throw new Error('Não foi possível verificar os bloqueios; nenhuma ligação foi solicitada.');
    const proibidos = [...(proibido?.telefones || []),proibido?.telefone,...(extra || []).map(x=>x.telefone)].filter(Boolean);
    if (cpf === CPF_BLOQUEADO || pertenceAosTelefones(tel,proibidos) || (s || []).some(x=>bloqueiaLigacao(x.categoria))) return json({error:'Contato bloqueado. A ligação não é permitida.'},403);
    const {data:v,error:ve} = await own.from('telefonia_3c_vinculos').select('agente_id,ramal').eq('user_id',caller.userId).maybeSingle();
    if (ve || !v) return json({error:'Seu administrador precisa vincular seu agente e ramal da 3C Plus.'},409);
    const agentes = agentesSeguros((await provider('/users')).data || []);
    if (!agentes.some(a=>a.id === v.agente_id && a.ramal === v.ramal)) return json({error:'Seu agente está inativo ou o ramal mudou. Peça ao administrador para revisar o vínculo.'},409);
    await provider('/click2call',{extension:v.ramal,phone:Number(tel)});
    return json({success:true,mensagem:'Solicitação aceita pela 3C Plus. Acompanhe a ligação no seu ramal; o aceite não confirma atendimento do cliente.'});
  } catch (e) {
    return json({error:e instanceof Error ? e.message : 'Não foi possível solicitar a ligação. Não tente novamente antes de conferir seu ramal.'},400);
  }
});
