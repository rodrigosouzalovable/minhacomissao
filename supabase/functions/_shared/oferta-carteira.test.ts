import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { calcularOferta, opcoesParcelas, textoCondicaoOdres, textoOferta } from './oferta-carteira.ts';

Deno.test('à vista é o principal e parcelado é principal +10% em até 10x de R$ 173,03', () => {
  assertEquals(calcularOferta(1573), { avista: 1573, parcelas: 10, valorParcela: 173.03 });
});

Deno.test('parcela nunca fica abaixo de R$ 100: R$ 205,80 vira 2x de R$ 113,19', () => {
  assertEquals(calcularOferta(205.8), { avista: 205.8, parcelas: 2, valorParcela: 113.19 });
});

Deno.test('máximo de 10 parcelas mesmo com dívida alta', () => {
  assertEquals(calcularOferta(5000).parcelas, 10);
});

Deno.test('abaixo de R$ 181,82 só oferece à vista', () => {
  assertEquals(calcularOferta(150).parcelas, 1);
  assertEquals(textoOferta('odres_cred', 150, 11), '*Odres Cred referente ao seu telefone. Quite à vista por apenas R$ 150,00. Pagando a 1ª no PIX seu aparelho desbloqueia na hora!*');
});

Deno.test('texto Odres igual ao usado nas campanhas manuais', () => {
  assertEquals(textoOferta('odres_cred', 1573, 11), '*Odres Cred referente ao seu telefone. Quite à vista por apenas R$ 1.573,00 ou parcele em até 10x de R$ 173,03 POR MÊS. Pagando a 1ª no PIX seu aparelho desbloqueia na hora!*');
});

Deno.test('condição do modelo de desbloqueio Odres', () => {
  assertEquals(textoCondicaoOdres(150), 'à vista por R$ 150,00');
  assertEquals(textoCondicaoOdres(1573), 'à vista por R$ 1.573,00 ou parcelado: • 2x de R$ 865,15 • 4x de R$ 432,58 • 6x de R$ 288,38 • 8x de R$ 216,29 • 10x de R$ 173,03. As parcelas são mensais, não quinzenais');
  assertEquals(textoCondicaoOdres(350), 'à vista por R$ 350,00 ou parcelado: • 2x de R$ 192,50 • 3x de R$ 128,33. As parcelas são mensais, não quinzenais');
});

Deno.test('até 5 opções de parcelas, sempre incluindo o máximo', () => {
  assertEquals(opcoesParcelas(18), [4, 7, 11, 14, 18]);
  assertEquals(opcoesParcelas(6), [2, 3, 4, 5, 6]);
  assertEquals(opcoesParcelas(1), []);
});

Deno.test('cinco opções até 10x', () => { assertEquals(opcoesParcelas(10), [2, 4, 6, 8, 10]); });
