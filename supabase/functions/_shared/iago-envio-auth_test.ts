import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { enviarTexto } from './iago.ts';
Deno.test('envio interno do IAGO envia autorização explícita sem depender do SDK',async()=>{
 let chamada=0;let autorizado=false;
 const db={functions:{invoke:async(_nome:string,opcoes:any)=>{
  chamada++;autorizado=opcoes.headers?.Authorization===`Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`;
  assertEquals(opcoes.body.origem,'ia');return {data:{success:true,mensagem_id:'mensagem-teste'},error:null};
 }}};
 assertEquals((await enviarTexto(db,{},'aviso')).mensagemId,'mensagem-teste');
 assertEquals(autorizado,true);assertEquals(chamada,1);
});
Deno.test('recusa do servidor permanece visível sem repetir tentativa',async()=>{
 let chamada=0;
 const db={functions:{invoke:async()=>{chamada++;return {data:null,error:{message:'Erro HTTP',context:new Response(JSON.stringify({error:'Sessão necessária'}),{status:401})}};}}};
 await assertRejects(()=>enviarTexto(db,{},'aviso'),Error,'Sessão necessária');assertEquals(chamada,1);
});
