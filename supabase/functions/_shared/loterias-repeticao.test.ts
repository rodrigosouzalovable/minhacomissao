import { assert, assertFalse } from 'jsr:@std/assert@1';
import { combinacaoSorteada, type Resultado } from './loterias-motor.ts';
const r=(modalidade:any,dezenas:number[],segundo:number[]=[]):Resultado=>({modalidade,concurso:2,data_sorteio:'2026-12-08',proximo_concurso:null,proxima_data:null,dezenas,segundo_sorteio:segundo,extras:{},premios:[],fonte:'Caixa'});
Deno.test('Mega-Sena: palpite antigo 06 29 36 43 44 49 sorteado depois', ()=>{
  assert(combinacaoSorteada({dezenas:[6,29,36,43,44,49],extras:{}},r('megasena',[49,6,44,29,36,43])));
  assertFalse(combinacaoSorteada({dezenas:[6,29,36,43,44,49],extras:{}},r('megasena',[6,29,36,43,44,50])));
});
Deno.test('Dupla Sena vale no 2º sorteio', ()=>assert(combinacaoSorteada({dezenas:[1,2,3,4,5,6],extras:{}},r('duplasena',[10,11,12,13,14,15],[6,5,4,3,2,1]))));
Deno.test('Super Sete respeita colunas', ()=>assertFalse(combinacaoSorteada({dezenas:[1,2,3,4,5,6,7],extras:{}},r('supersete',[7,6,5,4,3,2,1]))));
