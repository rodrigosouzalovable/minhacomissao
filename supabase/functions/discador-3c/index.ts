import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { requireCaller, asCaller } from '../_shared/auth-guard.ts';
import { OWNER, campanhasSeguras } from './regras.ts';
import { provider } from './provider.ts';
import { listasSeguras } from './mailing.ts';
import { enviarLote } from './enviar.ts';
const schema = z.discriminatedUnion('acao', [
  z.object({acao:z.literal('config')}),
  z.object({acao:z.literal('carteira'),depois:z.string().regex(/^(\d{11})?$/).default('')}),
  z.object({acao:z.literal('salvar'),campanha_id:z.number().int().positive(),lista_id:z.number().int().positive().optional()}),
  z.object({acao:z.literal('listas'),campanha_id:z.number().int().positive()}),
  z.object({acao:z.literal('enviar'),confirmar_ligacoes:z.literal(true)}),
  z.object({acao:z.literal('progresso')}),
  z.object({acao:z.literal('eventos')}),
  z.object({acao:z.literal('iniciar')}),
]);
const json = (data: unknown,status=200) => new Response(JSON.stringify(data),{status,headers:{...corsHeaders,'Content-Type':'application/json'}});
async function campanhas() {
  const payload=await provider('/campaigns');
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
    if(body.acao==='iniciar') return json({error:'O login automático do agente ainda não foi validado. Conecte seu ramal à campanha na 3C Plus.',ativo:false},409);
    if(['salvar','listas','enviar','progresso','eventos'].includes(body.acao)) {
      const {data:admin,error}=await own.rpc('has_role',{_user_id:caller.userId,_role:'admin'});
      if(error||!admin||caller.userId!==OWNER) return json({error:'Somente o administrador proprietário pode gerenciar o envio da carteira.'},403);
    }
    const server=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
    if(body.acao==='eventos') {
      const out=await provider('/webhook_events');
      if(!Array.isArray(out.data)) throw new Error('Não foi possível confirmar os eventos cadastrados na 3C Plus.');
      const base=new URL(Deno.env.get('SUPABASE_URL')!);
      const hooks=out.data.filter((h:any)=>{try{const u=new URL(h.url);return u.origin===base.origin&&u.pathname==='/functions/v1/tresc-webhook';}catch{return false;}});
      const {data:cfg,error}=await server.from('tresc_config').select('ultimo_webhook_em,ultimo_webhook_tipo').limit(1).maybeSingle();
      if(error) throw new Error('Não foi possível consultar o último evento.');
      return json({cadastrado:hooks.some((h:any)=>h.active===true&&Array.isArray(h.events)&&h.events.includes('call-was-connected')),ultimo:cfg?.ultimo_webhook_em??null});
    }
    if(body.acao==='listas') {
      if(!(await campanhas()).some(c=>c.id===body.campanha_id)) return json({error:'Campanha não encontrada.'},400);
      return json({listas:listasSeguras((await provider(`/campaigns/mailing-lists?campaign=${body.campanha_id}`)).data,body.campanha_id)});
    }
    if(body.acao==='enviar') return json(await enviarLote(own,server));
    if(body.acao==='progresso') {
      const {data,error}=await own.from('discador_3c_importacoes').select('id,campanha_id,lista_id,estado,importados,filtrados,examinados,atualizado_em').order('atualizado_em',{ascending:false}).limit(5);
      if(error) throw new Error('Não foi possível consultar o progresso.');
      return json({importacoes:data});
    }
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
      if(body.lista_id && !listasSeguras((await provider(`/campaigns/mailing-lists?campaign=${campaign.id}`)).data,campaign.id).some(l=>l.id===body.lista_id)) return json({error:'Lista não encontrada nesta campanha.'},400);
      // Only this path can persist a destination, after caller and provider validation.
      const {data:ocupado,error:ocupadoErro}=await server.from('discador_3c_importacoes').select('id').eq('estado','enviando').limit(1);
      if(ocupadoErro||ocupado?.length) return json({error:'Aguarde a conferência do lote em andamento antes de trocar a campanha.'},409);
      const {error}=await server.from('discador_3c_config').upsert({owner_id:OWNER,campanha_id:campaign.id,campanha_nome:campaign.nome,lista_id:body.lista_id??null,ativo:false,atualizado_em:new Date().toISOString()});
      if(error) throw new Error('Não foi possível salvar a campanha.');
      return json({success:true,ativo:false});
    }
    const [{data:config,error:e1},{data:vinculo,error:e2}]=await Promise.all([
      own.from('discador_3c_config').select('campanha_id,campanha_nome,lista_id,ativo').eq('owner_id',OWNER).maybeSingle(),
      own.from('telefonia_3c_vinculos').select('agente_nome,ramal').eq('user_id',caller.userId).maybeSingle(),
    ]);
    if(e1 || e2) throw new Error('Não foi possível carregar a configuração do Discador.');
    return json({config,vinculo,ativo:false,campanhas:caller.userId===OWNER?await campanhas():[]});
  } catch(e) {
    return json({error:e instanceof Error?e.message:'Não foi possível preparar o Discador.'},400);
  }
});
