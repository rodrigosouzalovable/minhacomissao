import { assertEquals, assertMatch } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { acolhimentoBotaoAtendente } from './iago-proposta-atendente.ts';
Deno.test('botão sem proposta recebe acolhimento sem transferência ou dívida',()=>{
 const texto=acolhimentoBotaoAtendente('FALAR COM ATENDENTE',true)!;
 assertMatch(texto,/assistente virtual/);assertEquals(/transferir|débito|R\$/.test(texto),false);
});
Deno.test('pedido explícito humano não usa acolhimento do botão',()=>assertEquals(acolhimentoBotaoAtendente('Quero falar com atendente humano',true),null));
Deno.test('acolhimento não altera caixas personalizadas',()=>assertEquals(acolhimentoBotaoAtendente('FALAR COM ATENDENTE',false),null));
