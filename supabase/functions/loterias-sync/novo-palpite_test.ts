import { assertEquals, assertThrows } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { novoPalpite, deveAvisarPremio } from './novo-palpite.ts';
import type { Resultado } from '../_shared/loterias-motor.ts';
const atual:Resultado={modalidade:'megasena',concurso:100,data_sorteio:'2026-12-20',proximo_concurso:101,proxima_data:'2026-12-31',dezenas:[1,2,3,4,5,6],segundo_sorteio:[],extras:{},premios:[],fonte:'Caixa'};
const agora=new Date('2026-12-28T19:00:00Z');
Deno.test('Cada novo palpite tem seis dezenas únicas e o próximo concurso, preservando o histórico',()=>{
 const antes=JSON.stringify(atual);let seed=123;const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const a=novoPalpite('megasena',atual,[atual],rng,agora),b=novoPalpite('megasena',atual,[atual],rng,agora);
 assertEquals(a.estrategia,'solicitado');assertEquals(a.concurso,101);assertEquals(a.data_alvo,'2026-12-31');assertEquals(new Set(a.dezenas).size,6);assertEquals(a.dezenas.every(n=>n>=1&&n<=60),true);assertEquals(JSON.stringify(a.dezenas)===JSON.stringify(b.dezenas),false);assertEquals(JSON.stringify(atual),antes);
});
Deno.test('Não gera jogo após prazo nem inventa concurso/data',()=>{
 assertThrows(()=>novoPalpite('megasena',{...atual,proxima_data:null},[atual],Math.random,agora));
 assertThrows(()=>novoPalpite('megasena',{...atual,proximo_concurso:null},[atual],Math.random,agora));
 assertThrows(()=>novoPalpite('megasena',atual,[atual],Math.random,new Date('2026-12-31T20:00:00Z')));
 assertThrows(()=>novoPalpite('megasena',atual,[],Math.random,agora));
});
Deno.test('Federal e Loteca continuam sem geração não validada',()=>{
 for(const modalidade of ['federal','loteca'] as const)assertThrows(()=>novoPalpite(modalidade,{...atual,modalidade},[atual],Math.random,agora));
});
Deno.test('Aviso cobre qualquer prêmio positivo, não zero, pendente ou já avisado',()=>{
 assertEquals(deveAvisarPremio(7,null),true);assertEquals(deveAvisarPremio(3.19,null),true);assertEquals(deveAvisarPremio(0,null),false);assertEquals(deveAvisarPremio(null,null),false);assertEquals(deveAvisarPremio(7,'2026-12-28'),false);
});
