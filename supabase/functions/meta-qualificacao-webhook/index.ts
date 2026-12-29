import { createClient } from 'npm:@supabase/supabase-js@2.121.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.121.0/cors';
import { z } from 'npm:zod@3';
import { GatewayError } from 'npm:@lovable.dev/ai-gateway@0.4.1';
import { requireCaller } from '../_shared/auth-guard.ts';
import { OWNER, regraDireta, validarEscolha, type Contexto } from './regras.ts';
import { classificarModelo } from './modelo.ts';
const Body=z.object({contato_id:z.string().uuid(),hops:z.number().int().min(0).max(3).default(3)}).strict();
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,'Content-Type':'application/json'}});
const db=()=>createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
 if(req.method!=='POST') return json({error:'Método não permitido'},405);
 let body:unknown;try{body=await req.json();}catch{return json({error:'Conteúdo inválido'},400);}
 // Owner-only safe diagnostic: reads a real thread but never writes or sends messages.
 if(typeof body==='object'&&body!==null&&'action' in body){
  const caller=await requireCaller(req,{user:'admin',corsHeaders}); if(caller instanceof Response)return caller;
  if(caller.kind!=='user'||caller.userId!==OWNER)return json({error:'Acesso exclusivo do proprietário'},403);
  const parsed=z.object({action:z.literal('diagnostico'),mensagens:z.array(z.object({direcao:z.enum(['entrada','saida']),texto:z.string().max(1600)})).min(1).max(24)}).strict().safeParse(body);
  if(!parsed.success)return json({error:'Dados inválidos'},400);
  const d=db();const {data,error}=await d.from('meta_qualificacoes').select('id,nome,parent_id').eq('ativo',true).or(`user_id.is.null,user_id.eq.${OWNER}`);if(error)return json({error:'Catálogo indisponível'},503);
  const c:Contexto={versao:1,catalogo:data||[],manuais:[],financeiras:{},mensagens:parsed.data.mensagens.map((m,i)=>({...m,id:String(i),tipo_conteudo:'text',timestamp_msg:new Date().toISOString(),origem_envio:null,template_nome:null}))};
  try{const e=validarEscolha(c,regraDireta(c)||await classificarModelo(c));return json({qualificacao:e?c.catalogo.find(q=>q.id===e.qualificacao_id)?.nome:null,evidencia:e?.evidencia,gravado:false});}catch{return json({error:'Análise indisponível; nenhuma alteração realizada'},503);}
 }
 const parsed=Body.safeParse(body);if(!parsed.success)return json({error:'Dados inválidos'},400);
 const token=(req.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');
 if(!z.string().uuid().safeParse(token).success)return json({error:'Não autorizado'},401);
 const d=db();const {contato_id,hops}=parsed.data;
 const {data:claim,error:claimError}=await d.rpc('meta_auto_qualificacao_claim',{p_contato:contato_id,p_token:token});
 if(claimError)return json({error:'Execução indisponível'},503);
 if(!claim)return json({ignorado:true},202); // invalid, stale, duplicate, partner, paused or already leased
 const lease=String(claim.lease);let falha:string|null=null;let analisadas=0;
 try{
  for(let i=0;i<4;i++){
   const {data,error}=await d.rpc('meta_auto_qualificacao_contexto',{p_contato:contato_id,p_lease:lease});if(error)throw error;if(!data)break;
   const c=data as Contexto;
   const proposta=c.manuais.length?null:(regraDireta(c)||await classificarModelo(c));
   const e=proposta?validarEscolha(c,proposta):null;
   const {data:aplicou,error:err}=await d.rpc('meta_auto_qualificacao_aplicar',{p_contato:contato_id,p_lease:lease,p_versao:c.versao,p_ids:e?[e.qualificacao_id,...e.motivos]:[],p_evidencia:c.manuais.length?'Qualificação manual preservada':e?.evidencia||'Sem evidência suficiente'});
   if(err)throw err;if(aplicou)analisadas++;
  }
 }catch(e){
  falha='Falha na classificação; a conversa e o atendimento foram preservados';
  if(e instanceof GatewayError && [402,403,429].includes(e.httpStatus||0)){
   falha=e.httpStatus===429?'Limite de análises atingido; automação pausada': 'Consumo ou permissão de IA indisponível; automação pausada';
   const {error}=await d.from('meta_qualificacao_auto_config').update({pausado:true,motivo_pausa:falha,atualizado_em:new Date().toISOString()}).eq('owner_id',OWNER);
   if(error) console.error('[Qualificação] falha ao persistir pausa');
  }
  console.error('[Qualificação] execução não concluída',e instanceof GatewayError?e.code:'internal_error');
 }finally{
  // A remaining revision may enqueue one next hop; bounded chain and a cooldown, never an idle loop.
  await new Promise(resolve=>setTimeout(resolve,1000));
  const {error}=await d.rpc('meta_auto_qualificacao_liberar',{p_contato:contato_id,p_lease:lease,p_hops:hops,p_erro:falha});
  if(error)console.error('[Qualificação] falha ao liberar execução');
 }
 return json({analisadas,erro:falha},falha?503:200);
});
