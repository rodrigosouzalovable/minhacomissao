import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { elegivelAvisoEspera, avisarEspera, TEXTO_AVISO_ESPERA } from './aviso-espera.ts';
const agora = Date.parse('2026-12-19T20:00:00Z');
const c = { id: 'c', instancia_id: 'i', telefone: '5562999999999', folder_id: null, arquivado: false, nao_lido: 2,
 ultima_msg_entrada_em: new Date(agora-(23*60+30)*60_000).toISOString(), ultima_msg_saida_em: null };
Deno.test('aguardando humano recebe aviso na última hora da janela sem liberar a proteção',()=> {
 assertEquals(elegivelAvisoEspera(c,{aguardando_humano:true, contexto:{conferencia_humana_pendente:true}},agora),true);
});
Deno.test('envia somente entre 23 horas inclusive e 24 horas exclusive',()=> {
 for(const minutos of [60,1379,1440,1450]) assertEquals(elegivelAvisoEspera({...c,ultima_msg_entrada_em:new Date(agora-minutos*60_000).toISOString()},null,agora),false);
 for(const minutos of [1380,1381,1439]) assertEquals(elegivelAvisoEspera({...c,ultima_msg_entrada_em:new Date(agora-minutos*60_000).toISOString()},null,agora),true);
});
Deno.test('usa exatamente o texto aprovado com portal e canal oficial',()=> {
 assertEquals(TEXTO_AVISO_ESPERA,'Caso você precise resolver pendências ou solicitar seu boleto de forma imediata, acesse nosso portal de negociação ou nos chame no (62) 98181-0202, nosso canal oficial para atendimento ao cliente. Estamos à disposição!');
});
Deno.test('resposta posterior e dispensa manual encerram a elegibilidade',()=> {
 assertEquals(elegivelAvisoEspera({...c,ultima_msg_saida_em:c.ultima_msg_entrada_em},null,agora),false);
 assertEquals(elegivelAvisoEspera({...c,nao_lido:0},null,agora),false);
});
Deno.test('somente PADRÃO e nunca arquivado',()=> {
 assertEquals(elegivelAvisoEspera({...c,folder_id:'outra'},null,agora),false);
 assertEquals(elegivelAvisoEspera({...c,arquivado:true},null,agora),false);
});
Deno.test('pagamento informado, optout, pessoa errada e CPF bloqueado não recebem aviso',()=> {
 for(const e of [{optout:true},{etapa:'numero_errado'},{etapa:'pagamento_informado'},{contexto:{pagamento_informado:true}}]) assertEquals(elegivelAvisoEspera(c,e,agora),false);
 assertEquals(elegivelAvisoEspera({...c,cpf:'016.941.217-20'},null,agora),false);
});
function fakeDb(options: {claimed?: boolean; reply?: boolean; text?: string; fail?: boolean}={}) {
 const writes: any[]=[];
 const entrada = new Date(Date.now()-(23*60+30)*60_000).toISOString();
 const contato={...c,ultima_msg_entrada_em:entrada};
 const db:any={ rpc:async (name:string)=>({data:name.endsWith('elegiveis')?[contato]:options.claimed?[]:['c']}),from:(table:string)=>{
  const q:any={select:()=>q,eq:()=>q,gte:()=>q,order:()=>q,limit:()=>q,
   update:(value:any)=>{writes.push({table,value});return q;},
   maybeSingle:async()=>({data:table==='iago_conversa_estado'?{aguardando_humano:true}:null}),
   single:async()=>({data:options.reply?{...contato,ultima_msg_saida_em:new Date().toISOString()}:contato}),
   then:(resolve:any)=>resolve({data:table==='meta_whatsapp_mensagens'?[{direcao:'entrada',conteudo:options.text||'Quero o boleto',criado_em:entrada}]:[]})};return q;
 }};
 return {db,writes,contato};
}
Deno.test('envia apenas aviso e não escreve estado humano ou não lido',async()=> {
 const {db,writes}=fakeDb();let n=0;
 assertEquals(await avisarEspera(db,async()=>{n++;return {mensagemId:'wa1'};}),1);
 assertEquals(n,1);assertEquals(writes.map(w=>w.table),['iago_avisos_espera']);
 assertEquals(writes[0].value,{status:'enviado',mensagem_id:'wa1'});
});
Deno.test('reserva concorrente bloqueia repetição',async()=> {
 const {db}=fakeDb({claimed:true});let n=0;
 assertEquals(await avisarEspera(db,async()=>{n++;}),0);assertEquals(n,0);
});
Deno.test('resposta humana após a reserva cancela envio',async()=> {
 const {db,writes}=fakeDb({reply:true});let n=0;
 assertEquals(await avisarEspera(db,async()=>{n++;}),0);assertEquals(n,0);assertEquals(writes[0].value.status,'cancelado');
});
Deno.test('SAIR e alegação de pagamento não geram mensagem',async()=> {
 for(const text of ['SAIR','Já paguei ontem']) {const {db}=fakeDb({text});let n=0;await avisarEspera(db,async()=>{n++;});assertEquals(n,0);}
});
Deno.test('falha incerta mantém reserva, sem exclusão ou nova tentativa',async()=> {
 const {db,writes}=fakeDb();let n=0;
 await avisarEspera(db,async()=>{n++;throw Error('aceite incerto');});
 assertEquals(n,1);assertEquals(writes[0].value.status,'falha');
});

Deno.test('avança por cursor quando os primeiros 30 são rejeitados',async()=> {
 const {db,contato}=fakeDb();let chamadas=0;let envios=0;
 db.rpc=async(name:string,args:any)=>{
  if(name.endsWith('reservar')) return {data:['c']};
  chamadas++;
  if(chamadas===1) return {data:Array.from({length:30},(_,i)=>({...contato,id:`rejeitado-${i}`,nao_lido:0,ultima_mensagem_em:contato.ultima_msg_entrada_em}))};
  assertEquals(args.p_antes_id,'rejeitado-29');
  return {data:[{...contato,ultima_mensagem_em:contato.ultima_msg_entrada_em}]};
 };
 assertEquals(await avisarEspera(db,async()=>{envios++;return {mensagemId:'wa2'};}),1);
 assertEquals(chamadas,2);assertEquals(envios,1);
});
