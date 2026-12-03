import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { MARCA_LIMPA_NOME, PRECO_LIMPA_NOME, promptVendasLimpaNome, FALLBACK_LIMPA_NOME } from './vendas-limpa-nome.ts';

const p = promptVendasLimpaNome('Iago');

Deno.test('IAGO se apresenta como Souza e Ribeiro Advogados', () => assertEquals(MARCA_LIMPA_NOME, 'Souza e Ribeiro Advogados'));
Deno.test('preço do Limpa Nome é R$ 1.200,00', () => assertEquals(PRECO_LIMPA_NOME, 'R$ 1.200,00'));
Deno.test('prompt traz a banca e o preço', () => {
  assertEquals(p.includes('Souza e Ribeiro Advogados'), true);
  assertEquals(p.includes('R$ 1.200,00'), true);
});
Deno.test('prompt não manda esconder a banca', () => assertEquals(p.includes('NUNCA cite Souza e Ribeiro'), false));
Deno.test('prompt continua proibindo citar credores', () => assertEquals(p.includes('NUNCA cite Meus Acordos, UME, Odres, Novo Mundo'), true));
Deno.test('fallback cita a banca', () => assertEquals(FALLBACK_LIMPA_NOME.includes('Souza e Ribeiro Advogados'), true));
