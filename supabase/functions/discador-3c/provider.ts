declare const Deno: {env:{get:(name:string)=>string|undefined}};
export async function provider(path:string,method='GET',body?:unknown) {
 const key=Deno.env.get('UDC_C_PLUS_SOUZA_E_RIBEIRO_API_KEY'), api=Deno.env.get('LOVABLE_API_KEY');
 if(!key||!api) throw new Error('A conexão com a 3C Plus não está disponível.');
 const r=await fetch(`https://connector-gateway.lovable.dev/udc_c_plus_souza_e_ribeiro${path}`,{
  method,headers:{Authorization:`Bearer ${api}`,'X-Connection-Api-Key':key,'Content-Type':'application/json',Accept:'application/json'},
  ...(body!==undefined?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});
 const out=await r.json().catch(()=>null);
 if(!r.ok||!out||Number(out.status)>=400) {
  const detail=typeof out?.detail==='string'?out.detail.replace(/3cs_[A-Za-z0-9]+/g,'[protegido]').slice(0,200):'Resposta inválida da 3C Plus.';
  console.error('Discador: recusa da 3C Plus',r.status,detail);
  throw new Error(`3C Plus (${r.status}): ${detail}`);
 }
 return out;
}