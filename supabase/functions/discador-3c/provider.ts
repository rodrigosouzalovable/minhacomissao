declare const Deno: {env:{get:(name:string)=>string|undefined}};
export const TIMEOUT_3C_MS=30000;
export class ErroTimeout3c extends Error {
 constructor(){super('A 3C Plus demorou mais de 30 segundos para responder. Se estava enviando a carteira, o lote ficou pausado para conferência, sem reenvio automático.');this.name='ErroTimeout3c';}
}
export function ehTimeout3c(error:unknown):boolean {
 if(!error||typeof error!=='object') return false;
 const {name,message}=error as {name?:unknown;message?:unknown};
 return name==='TimeoutError'||name==='AbortError'||(typeof message==='string'&&/Signal timed out/i.test(message));
}
export async function provider(path:string,method='GET',body?:unknown) {
 const key=Deno.env.get('UDC_C_PLUS_SOUZA_E_RIBEIRO_API_KEY'), api=Deno.env.get('LOVABLE_API_KEY');
 if(!key||!api) throw new Error('A conexão com a 3C Plus não está disponível.');
 let r:Response;
 try {
  r=await fetch(`https://connector-gateway.lovable.dev/udc_c_plus_souza_e_ribeiro${path}`,{
   method,headers:{Authorization:`Bearer ${api}`,'X-Connection-Api-Key':key,'Content-Type':'application/json',Accept:'application/json'},
   ...(body!==undefined?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(TIMEOUT_3C_MS)});
 } catch(error) {
  if(ehTimeout3c(error)) throw new ErroTimeout3c();
  throw new Error('Não foi possível conectar à 3C Plus. Nenhuma nova tentativa automática será feita.');
 }
 const out=await r.json().catch(()=>null);
 if(!r.ok||!out||Number(out.status)>=400) {
  const detail=typeof out?.detail==='string'?out.detail.replace(/3cs_[A-Za-z0-9]+/g,'[protegido]').slice(0,200):'Resposta inválida da 3C Plus.';
  console.error('Discador: recusa da 3C Plus',r.status,detail);
  throw new Error(`3C Plus (${r.status}): ${detail}`);
 }
 return out;
}