import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { requireCaller, asCaller } from '../_shared/auth-guard.ts';
import { OWNER, permiteAcaoPreparacao, campanhasSeguras } from './regras.ts';
const schema = z.discriminatedUnion('acao', [
  z.object({acao:z.literal('config')}),
  z.object({acao:z.literal('carteira'),depois:z.string().regex(/^(\d{11})?$/).default('')}),
  z.object({acao:z.literal('salvar'),campanha_id:z.number().int().positive()}),
  z.object({acao:z.enum(['iniciar','enviar'])}),
]);
const json = (data: unknown,status=200) => new Response(JSON.stringify(data),{status,headers:{...corsHeaders,'Content-Type':'application/json'}});
async function campanhas() {
  const key=Deno.env.get('UDC_C_PLUS_SOUZA_E_RIBEIRO_API_KEY'), api=Deno.env.get('LOVABLE_API_KEY');
  if(!key || !api) throw new Error('A conexão com a 3C Plus não está disponível.');
  const response=await fetch('https://connector-gateway.lovable.dev/udc_c_plus_souza_e_ribeiro/campaigns',{
    headers:{Authorization:`Bearer ${api}`,'X-Connection-Api-Key':key,Accept:'application/json'},signal:AbortSignal.timeout(15000)});
  const payload=await response.json().catch(()=>null);
  if(!response.ok || !payload || Number(payload.status)>=400) {
    console.error('Discador 3C Plus: consulta de campanhas recusada',response.status);
    // Never expose account records, credentials or a non-JSON provider page.
    throw new Error(`Não foi possível consultar campanhas na 3C Plus (HTTP ${response.status}).`);
  }
  return campanhasSeguras(payload.data);
}
Deno.serve(async req=>{
  if(req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
  const caller=await requireCaller(req,{user:'any',corsHeaders});
  if(caller instanceof Response) return caller;
  if(caller.kind!=='user') return json({error:'Somente funcionários autenticados podem acessar o Discador.'},403);
  if(req.method!=='POST') return json({error:'Método não permitido.'},405);
  try {
    const parsed=schema.safeParse(await req.json().catch(()=>null));
    if(!parsed.success) return json({error:'Solicitação inválida.'},400);
    const own=asCaller(caller);
    const {data:permitido,error:accessError}=await own.rpc('discador_3c_pode_acessar');
    if(accessError || permitido!==true) return json({error:'Sem permissão para o Discador da operação própria.'},403);
    const body=parsed.data;
    if(!permiteAcaoPreparacao(body.acao)) return json({error:'Discagem e envio de listas estão desativados. A ativação depende de aprovação e validação da integração.',ativo:false},409);
    if(body.acao==='carteira') {
      const {data,error}=await own.rpc('discador_3c_carteira',{p_depois:body.depois,p_limite:50});
      if(error) throw new Error('Não foi possível consultar a prévia da carteira.');
      return json(data);
    }
    if(body.acao==='salvar') {
      const {data:admin,error:roleError}=await own.rpc('has_role',{_user_id:caller.userId,_role:'admin'});
      if(roleError || !admin || caller.userId!==OWNER) return json({error:'Somente o administrador proprietário pode escolher a campanha.'},403);
      const campaign=(await campanhas()).find(c=>c.id===body.campanha_id);
      if(!campaign) return json({error:'Campanha não encontrada na sua conta 3C Plus.'},400);
      // Only this path can persist a destination, after caller and provider validation.
      const server=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
      const {error}=await server.from('discador_3c_config').upsert({owner_id:OWNER,campanha_id:campaign.id,campanha_nome:campaign.nome,ativo:false,atualizado_em:new Date().toISOString()});
      if(error) throw new Error('Não foi possível salvar a campanha.');
      return json({success:true,ativo:false});
    }
    const [{data:config,error:e1},{data:vinculo,error:e2}]=await Promise.all([
      own.from('discador_3c_config').select('campanha_id,campanha_nome,ativo').eq('owner_id',OWNER).maybeSingle(),
      own.from('telefonia_3c_vinculos').select('agente_nome,ramal').eq('user_id',caller.userId).maybeSingle(),
    ]);
    if(e1 || e2) throw new Error('Não foi possível carregar a configuração do Discador.');
    return json({config,vinculo,ativo:false,campanhas:caller.userId===OWNER?await campanhas():[]});
  } catch(e) {
    return json({error:e instanceof Error?e.message:'Não foi possível preparar o Discador.'},400);
  }
});
