import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { regraDireta, validarEscolha, type Contexto } from './regras.ts';
const nomes=['Interessado','Sem interesse','Já pagou','Aguardando boleto','Sem Condições','Vendedor','Alega Pagamento','Não é o Cliente','Acordo Fechado','Aguardando Resposta','Desconhece Dívida','Boleto Atrasado','Falecido','Spam','Aparelho Roubado'];
const c=(texto:string):Contexto=>({versao:1,catalogo:nomes.map((nome,i)=>({id:String(i),nome,parent_id:null})),manuais:[],financeiras:{},mensagens:[{id:'m',direcao:'entrada',texto,tipo_conteudo:'text',timestamp_msg:'2026-12-29T13:00:00Z',origem_envio:null,template_nome:null}]});
const nome=(ctx:Contexto,e:ReturnType<typeof regraDireta>)=>ctx.catalogo.find(q=>q.id===e?.qualificacao_id)?.nome;
for(const [texto,esperado] of [['Já paguei ontem','Alega Pagamento'],['Não sou o titular','Não é o Cliente'],['Meu pai faleceu','Falecido'],['SAIR','Sem interesse']])Deno.test(`qualifica ${esperado}`,()=>{const ctx=c(texto);assertEquals(nome(ctx,regraDireta(ctx)),esperado)});
Deno.test('negação de pagamento nunca é baixa',()=>assertEquals(regraDireta(c('Ainda não paguei')),null));
Deno.test('pagamento confirmado só vem de registro financeiro',()=>{const ctx=c('Já paguei');ctx.financeiras.pagamento_confirmado=true;assertEquals(nome(ctx,regraDireta(ctx)),'Já pagou')});
Deno.test('primeiro envio espera resposta sem usar IA',()=>{const ctx=c('Olá');ctx.mensagens[0].direcao='saida';assertEquals(nome(ctx,regraDireta(ctx)),'Aguardando Resposta')});
Deno.test('não aceita acordo inventado por modelo',()=>{const ctx=c('Aceito 10x');assertEquals(validarEscolha(ctx,{qualificacao_id:'8',motivos:[],confianca:1,evidencia:'Aceite'}),null)});
Deno.test('não aceita pago inventado por modelo',()=>{const ctx=c('Quero pagar');assertEquals(validarEscolha(ctx,{qualificacao_id:'2',motivos:[],confianca:1,evidencia:'Quero pagar'}),null)});
Deno.test('motivo de outra qualificação nunca é aplicado',()=>{const ctx=c('Tenho interesse');ctx.catalogo.push({id:'filho',nome:'Desempregado',parent_id:'1'});assertEquals(validarEscolha(ctx,{qualificacao_id:'0',motivos:['filho'],confianca:1,evidencia:'Interesse'})?.motivos,[])});
Deno.test('incerteza e etiqueta inexistente não são gravadas',()=>{const ctx=c('sim');for(const e of [{qualificacao_id:'0',confianca:.2},{qualificacao_id:'inexistente',confianca:1}])assertEquals(validarEscolha(ctx,{...e,motivos:[],evidencia:'sim'}),null)});
for(const n of nomes.filter(n=>!['Já pagou','Acordo Fechado'].includes(n)))Deno.test(`permite classificação contextual existente ${n}`,()=>{const ctx=c('Mensagem de contexto');const q=ctx.catalogo.find(q=>q.nome===n)!;assertEquals(validarEscolha(ctx,{qualificacao_id:q.id,motivos:[],confianca:.95,evidencia:'Contexto claro'})?.qualificacao_id,q.id)});

Deno.test('sim após convite é interesse, nunca aceite financeiro',()=>{const ctx=c('sim');ctx.mensagens.unshift({...ctx.mensagens[0],id:'anterior',direcao:'saida',texto:'Podemos tratar sobre o reagendamento por aqui?'});assertEquals(nome(ctx,regraDireta(ctx)),'Interessado');assertEquals(ctx.financeiras.acordo_confirmado,undefined)});
Deno.test('sim sem contexto suficiente não inventa interesse',()=>assertEquals(regraDireta(c('sim')),null));
