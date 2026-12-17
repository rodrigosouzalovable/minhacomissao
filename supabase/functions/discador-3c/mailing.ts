export type ContatoMailing = {phone:string;identifier:string;data:{nome:string;credor:string}};
// The provider returns event names as either a comma-separated string or an array.
// A hook at the correct path but with an obsolete/missing key cannot deliver events.
export function webhookDiscadorAtivo(data:unknown,base:string,chave:string):boolean {
 if(!Array.isArray(data)||!chave) return false;
 const esperado=new URL('/functions/v1/tresc-webhook',base);
 return data.some(h=>{
  if(h?.active!==true) return false;
  const eventos=Array.isArray(h.events)?h.events:typeof h.events==='string'?h.events.split(','):[];
  if(!eventos.some((e:unknown)=>typeof e==='string'&&e.trim()==='call-was-connected')) return false;
  try {
   const url=new URL(h.url);
   return url.origin===esperado.origin&&url.pathname===esperado.pathname&&url.searchParams.get('k')===chave;
  } catch {return false;}
 });
}
export function contatosMailing(itens: {cpf:string;nome:string;carteira:string;telefones:string[]}[]):ContatoMailing[] {
 const usados=new Set<string>(); const resultado:ContatoMailing[]=[];
 for(const i of itens) {
  if(!/^\d{11}$/.test(i.cpf)||i.cpf==='01694121720'||!['201845262','217490215'].includes(i.carteira)) continue;
  // One official portfolio phone per customer; do not use unconfirmed enrichment.
  const phone=i.telefones.find(t=>/^[1-9]\d{9,10}$/.test(t)&&!usados.has(t.slice(-8)));
  if(!phone) continue;
  usados.add(phone.slice(-8));
  resultado.push({phone:`55${phone}`,identifier:i.cpf,data:{nome:i.nome,credor:i.carteira==='201845262'?'UME':'ODRES CRED'}});
 }
 return resultado;
}
export function listasSeguras(data:unknown,campanha:number):{id:number;nome:string}[] {
 if(!Array.isArray(data)) throw new Error('A 3C Plus não retornou listas válidas.');
 const c=data.find(c=>Number(c.id)===campanha);
 if(!c || !Array.isArray(c.lists?.active)) throw new Error('Não foi possível confirmar as listas desta campanha.');
 return c.lists.active.filter((l:any)=>Number.isSafeInteger(l.id)&&l.id>0&&typeof l.name==='string'&&!l.deleted_at)
  .map((l:any)=>({id:l.id,nome:l.name}));
}
export function resultadoMailing(data:unknown,enviados:number) {
 const d=data as any; const a=d?.imported?.quantity, f=d?.filtered?.quantity;
 if(!Number.isSafeInteger(a)||!Number.isSafeInteger(f)||a<0||f<0||a+f!==enviados)
  throw new Error('A 3C Plus não confirmou todos os contatos. Confira a lista antes de reenviar.');
 return {importados:a as number,filtrados:f as number};
}