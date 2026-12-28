import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.88.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { requireCaller } from '../_shared/auth-guard.ts';
import { authenticateCronRequest } from '../_shared/cron-auth.ts';
import { enqueueAdminNotification } from '../_shared/enqueue-admin-notification.ts';
import { novoPalpite, deveAvisarPremio } from './novo-palpite.ts';
import { MODALIDADES, normalizarResultado, conferirJogo, combinacaoSorteada, gerarJogo, podeGerarPara, palpiteAnteriorAoSorteio, type Modalidade, type Resultado, type Estrategia } from '../_shared/loterias-motor.ts';

const schema=z.object({acao:z.enum(['sincronizar','historico','diagnostico','gerar']).default('sincronizar'),modalidade:z.enum(MODALIDADES.map(m=>m.id) as [Modalidade,...Modalidade[]]).optional(),solicitacao_id:z.string().uuid().optional(),concurso:z.number().int().positive().optional()}).strict();
const BASE='https://servicebus2.caixa.gov.br/portaldeloterias/api';
const ESPELHO='https://loteriascaixa-api.herokuapp.com/api';
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,'Content-Type':'application/json'}});
function checked<T>(r:{data:T;error:any}):T {if(r.error)throw new Error(r.error.message);return r.data;}
async function fetchJson(url:string) {
  const res=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(18_000)});
  if(!res.ok) throw new Error(`Fonte indisponível (HTTP ${res.status})`);
  return await res.json();
}
async function latest(id:Modalidade,concurso?:number):Promise<Resultado> {
  try{return normalizarResultado(id,await fetchJson(`${BASE}/${id}${concurso?`/${concurso}`:''}`),'Caixa');}
  catch(officialError){
    if(id==='loteca')throw new Error(`Loteca: ${String(officialError)}; sem espelho compatível`);
    return normalizarResultado(id,await fetchJson(`${ESPELHO}/${id}/${concurso||'latest'}`),'Espelho público (não oficial)');
  }
}
const random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
const estrategias=['frequentes','atrasadas','aleatorio'] as const;

Deno.serve(async req=>{
  if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
  const url=Deno.env.get('SUPABASE_URL');const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!key)return json({error:'Configuração indisponível'},500);
  // Managed scheduling authenticates separately; the existing shared guard still validates internal/admin calls.
  const managed=authenticateCronRequest(req)===null;
  const authReq=managed?new Request(req.url,{headers:{Authorization:`Bearer ${key}`}}):req;
  const caller=await requireCaller(authReq,{user:'admin',corsHeaders});
  if(caller instanceof Response)return caller;
  if(req.method!=='POST')return json({error:'Use POST'},405);
  const parsed=schema.safeParse(await req.json().catch(()=>({})));
  if(!parsed.success)return json({error:'Solicitação inválida'},400);
  const {acao,modalidade,solicitacao_id,concurso}=parsed.data;
  if(acao==='gerar'&&(!modalidade||!solicitacao_id||!concurso||solicitacao_id==='00000000-0000-0000-0000-000000000000'))return json({error:'Selecione a modalidade e o próximo concurso.'},400);
  if(managed&&acao!=='sincronizar')return json({error:'Ação não permitida na rotina'},403);
  const db=createClient(url,key,{auth:{persistSession:false}});
  const lock=crypto.randomUUID();
  try {
    const cfg=checked(await db.from('loterias_config').select('ativo,alertas').eq('id',1).single());
    if(!cfg.ativo)return json({ok:true,pausado:true});
    if(acao==='diagnostico'){
      const id=modalidade||'lotofacil';return json({ok:true,resultado:await latest(id)});
    }
    if(acao==='gerar'){
      const existente=checked(await db.from('loterias_palpites').select('*').eq('solicitacao_id',solicitacao_id!).eq('estrategia','solicitado').maybeSingle());
      if(existente){if(existente.modalidade!==modalidade||existente.concurso!==concurso)return json({error:'Solicitação pertence a outro concurso.'},409);return json({ok:true,palpite:existente,ja_gravado:true});}
    }
    if(!checked(await db.rpc('loterias_claim_execucao',{p_lock:lock})))return json({ok:true,ocupado:true});
    if(acao==='gerar'){
      const atual=await latest(modalidade!);
      if(atual.proximo_concurso!==concurso)return json({error:'O próximo concurso mudou. Atualize os resultados antes de solicitar.'},409);
      const contexto=checked(await db.rpc('loterias_contexto_motor',{p_modalidade:modalidade!})) as any;
      for(let tentativa=0;tentativa<20;tentativa++){
        const row=novoPalpite(modalidade!,atual,contexto.historico||[],random,new Date());
        const repetido=checked(await db.from('loterias_palpites').select('id').eq('modalidade',modalidade!).eq('concurso',concurso!).eq('dezenas',JSON.stringify(row.dezenas)).eq('extras',JSON.stringify(row.extras)).limit(1));
        if(repetido.length)continue;
        const salvo=checked(await db.from('loterias_palpites').insert({...row,solicitacao_id:solicitacao_id!}).select('*').single());
        return json({ok:true,palpite:salvo,fonte:atual.fonte});
      }
      return json({error:'Não foi possível criar uma combinação nova. Tente novamente.'},409);
    }
    const report:Record<string,unknown>[]=[];
    const ids=modalidade?[modalidade]:MODALIDADES.map(m=>m.id);
    if(acao==='historico') {
      if(!modalidade)throw new Error('Selecione uma modalidade para importar o histórico');
      if(modalidade==='loteca')throw new Error('Histórico Loteca aguarda acesso oficial');
      // One bounded import per modality, no recursive functions or recurring full downloads.
      const raw=await fetchJson(`${ESPELHO}/${modalidade}`);
      if(!Array.isArray(raw)||raw.length>15000)throw new Error('Arquivo histórico inválido');
      const rows:Resultado[]=[];let invalidos=0;
      for(const item of raw){try{rows.push(normalizarResultado(modalidade,item,'Espelho público (não oficial)'));}catch{invalidos++;}}
      for(let i=0;i<rows.length;i+=250){
        // Historical mirror never overwrites previously official-verified data.
        checked(await db.from('loterias_resultados').upsert(rows.slice(i,i+250),{onConflict:'modalidade,concurso',ignoreDuplicates:true}));
      }
      const unique=new Set(rows.map(r=>r.concurso));const max=Math.max(0,...unique);
      checked(await db.from('loterias_sync').upsert({modalidade,ultima_tentativa:new Date().toISOString(),ultimo_sucesso:new Date().toISOString(),fonte:'Espelho público (não oficial)',total_historico:unique.size,historico_completo:invalidos===0&&unique.size===max,erro:invalidos?`${invalidos} registros incompletos não importados`:null}));
      return json({ok:true,modalidade,importados:unique.size,invalidos,completo:invalidos===0&&unique.size===max});
    }
    // Two modalities at a time. Errors stay isolated and never erase earlier results.
    for(let i=0;i<ids.length;i+=2) await Promise.all(ids.slice(i,i+2).map(async id=>{
      try{
        const tentativa=new Date().toISOString();
        const atual=await latest(id);
        const anterior=checked(await db.from('loterias_resultados').select('concurso,fonte').eq('modalidade',id).order('concurso',{ascending:false}).limit(1));
        if(anterior[0]&&atual.concurso<anterior[0].concurso)throw new Error('Fonte retornou concurso antigo; preservado o último resultado');
        // Never downgrade an official result to an unverified mirror.
        if(!(anterior[0]?.concurso===atual.concurso&&anterior[0]?.fonte==='Caixa'&&atual.fonte!=='Caixa'))checked(await db.from('loterias_resultados').upsert(atual,{onConflict:'modalidade,concurso'}));
        // Any earlier pick (all strategies, any past contest) whose full combination came out now.
        if(id!=='federal'&&id!=='loteca'){
          const antigos=checked(await db.from('loterias_palpites').select('id,dezenas,extras').eq('modalidade',id).lt('concurso',atual.concurso).order('concurso',{ascending:false}).limit(5000));
          const hits=antigos.filter(p=>combinacaoSorteada({dezenas:p.dezenas as number[],extras:p.extras as any},atual)).map(p=>({palpite_id:p.id,modalidade:id,concurso:atual.concurso}));
          if(hits.length)checked(await db.from('loterias_repeticoes').upsert(hits,{onConflict:'palpite_id,concurso',ignoreDuplicates:true}));
        }
        const pendentes=checked(await db.from('loterias_palpites').select('*').eq('modalidade',id).is('conferido_em',null).lte('concurso',atual.concurso).order('concurso').limit(80));
        for(const p of pendentes){
          let result=checked(await db.from('loterias_resultados').select('*').eq('modalidade',id).eq('concurso',p.concurso).maybeSingle()) as Resultado|null;
          if(!result){result=await latest(id,p.concurso);checked(await db.from('loterias_resultados').upsert(result,{onConflict:'modalidade,concurso',ignoreDuplicates:true}));}
          if(p.base_ate>=p.concurso||!palpiteAnteriorAoSorteio(p.criado_em,result.data_sorteio))throw new Error('Palpite posterior ao sorteio não elegível');
          const c=conferirJogo({dezenas:p.dezenas as number[],extras:p.extras as any},result);
          checked(await db.from('loterias_palpites').update({acertos:c.acertos,faixas:c.faixas,premio:c.premio,conferido_em:new Date().toISOString()}).eq('id',p.id).is('conferido_em',null));
        }
        const contexto=checked(await db.rpc('loterias_contexto_motor',{p_modalidade:id})) as any;
        const hist:Resultado[]=contexto.historico||[];
        let gerados=0;
        if(podeGerarPara(atual,new Date())&&hist.length){
          const scores=(contexto.desempenho||[]).filter((s:any)=>Number(s.conferidos)>=20).sort((a:any,b:any)=>Number(b.media_premio)-Number(a.media_premio));
          const campea:Exclude<Estrategia,'principal'>=estrategias.includes(scores[0]?.estrategia)?scores[0].estrategia:'aleatorio';
          const novos=estrategias.map(estrategia=>({estrategia,jogo:gerarJogo(id,estrategia,hist,random,contexto.frequencias)}));
          const escolhido=novos.find(n=>n.estrategia===campea);
          const all=[...novos,{estrategia:'principal' as Estrategia,jogo:escolhido?.jogo?{...escolhido.jogo,extras:{...escolhido.jogo.extras,estrategia_base:campea}}:null}];
          const rows=all.filter(n=>n.jogo).map(n=>({modalidade:id,concurso:atual.proximo_concurso,data_alvo:atual.proxima_data,estrategia:n.estrategia,dezenas:n.jogo?.dezenas,extras:n.jogo?.extras,base_ate:atual.concurso,amostra:hist.length}));
          if(rows.length){const inserted=checked(await db.from('loterias_palpites').upsert(rows,{onConflict:'modalidade,concurso,estrategia,solicitacao_id',ignoreDuplicates:true}).select('id'));gerados=inserted.length;}
        }
        // Retry unresolved payout only against that contest; never use a future prize table.
        const semRateio=checked(await db.from('loterias_palpites').select('*').eq('modalidade',id).not('conferido_em','is',null).is('premio',null).limit(12));
        for(const p of semRateio){const r=await latest(id,p.concurso);const c=conferirJogo({dezenas:p.dezenas as number[],extras:p.extras as any},r);if(c.premio!==null)checked(await db.from('loterias_palpites').update({faixas:c.faixas,premio:c.premio}).eq('id',p.id));}
        const count=await db.from('loterias_resultados').select('*',{count:'exact',head:true}).eq('modalidade',id);if(count.error)throw count.error;
        checked(await db.from('loterias_sync').upsert({modalidade:id,ultima_tentativa:tentativa,ultimo_sucesso:tentativa,fonte:atual.fonte,total_historico:count.count||0,erro:null}));
        report.push({modalidade:id,concurso:atual.concurso,fonte:atual.fonte,gerados});
      }catch(e){const erro=e instanceof Error?e.message:String(e);await db.from('loterias_sync').upsert({modalidade:id,ultima_tentativa:new Date().toISOString(),erro});report.push({modalidade:id,erro});}
    }));
    if(cfg.alertas){
      const {data:admin,error}=await db.from('admin_notificacoes_config').select('admin_phone').eq('id',1).single();if(error)throw error;
      const prizes=checked(await db.from('loterias_palpites').select('*').gt('premio',0).is('aviso_em',null).order('concurso').order('id').limit(20));
      for(const p of prizes){
        if(!deveAvisarPremio(p.premio,p.aviso_em))continue;
        if(!admin.admin_phone)throw new Error('WhatsApp do administrador não configurado');
        const r=checked(await db.from('loterias_resultados').select('fonte').eq('modalidade',p.modalidade).eq('concurso',p.concurso).single());
        const extras=p.extras as any;
        const jogo=(p.dezenas as number[]).map(n=>String(n).padStart(2,'0')).join(' · ')+(extras.trevos?` | Trevos: ${extras.trevos.join(', ')}`:'')+(extras.mes?` | Mês: ${extras.mes}`:'')+(extras.time?` | Time: ${extras.time}`:'');
        const valor=Number(p.premio).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
        const msg=`🎲 PRÊMIO SIMULADO — ${MODALIDADES.find(m=>m.id===p.modalidade)?.nome}\nConcurso ${p.concurso} • ${p.acertos} acertos\nPalpite registrado antes do sorteio: ${jogo}\nSe tivesse apostado nesse jogo, a premiação bruta estimada seria ${valor}, conforme o rateio divulgado.\nFonte: ${r.fonte}. Não houve aposta real. Não é lucro: custo da aposta não deduzido. Não há garantia de acertos futuros.\nhttps://meusacordos.com.br/admin/loterias`;
        const queued=await enqueueAdminNotification(db,{tipo:'loterias_premio_simulado',destinatario:admin.admin_phone,mensagem:msg,chaveIdempotencia:`loterias:${p.id}`});
        if(queued.queued||queued.skipped==='ja_enfileirada')checked(await db.from('loterias_palpites').update({aviso_em:new Date().toISOString()}).eq('id',p.id));
        else throw new Error(queued.error||'Falha ao enfileirar aviso');
      }
    }
    if(cfg.alertas){
      const {data:admin}=await db.from('admin_notificacoes_config').select('admin_phone').eq('id',1).single();
      const reps=checked(await db.from('loterias_repeticoes').select('id,modalidade,concurso,palpite:loterias_palpites(concurso,dezenas,estrategia)').is('aviso_em',null).limit(20)) as any[];
      for(const r of reps){
        if(!admin?.admin_phone)break;
        const jogo=(r.palpite.dezenas as number[]).map(n=>String(n).padStart(2,'0')).join(' · ');
        const msg=`🚨 PALPITE ANTIGO SORTEADO — ${MODALIDADES.find(m=>m.id===r.modalidade)?.nome}\nO palpite feito pelo sistema para o concurso ${r.palpite.concurso} (${r.palpite.estrategia}): ${jogo}\nfoi sorteado agora no concurso ${r.concurso}.\nConfira seu bilhete se você apostou nessa combinação neste concurso.\nhttps://meusacordos.com.br/admin/loterias`;
        const q=await enqueueAdminNotification(db,{tipo:'loterias_palpite_repetido',destinatario:admin.admin_phone,mensagem:msg,chaveIdempotencia:`loterias-rep:${r.id}`});
        if(q.queued||q.skipped==='ja_enfileirada')checked(await db.from('loterias_repeticoes').update({aviso_em:new Date().toISOString()}).eq('id',r.id));
      }
    }
    checked(await db.from('loterias_config').update({ultima_execucao:new Date().toISOString()}).eq('id',1));
    return json({ok:true,resultados:report});
  }catch(e){return json({ok:false,error:e instanceof Error?e.message:String(e)},500);}
  finally{await db.from('loterias_config').update({lock_ate:null,lock_id:null}).eq('id',1).eq('lock_id',lock);}
});