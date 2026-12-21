import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { calcularOferta as calcular, opcoesParcelas, textoCondicaoOdres as odres, textoCondicaoUme as ume, textoOferta as oferta, textoQuitacaoUme as quitacao } from './oferta-carteira.ts';
// Contratos históricos antes da nova vigência; novas regras têm testes separados.
const DIA = '2026-12-21';
const calcularOferta = (v: number) => calcular(v, DIA);
const textoCondicaoOdres = (v: number) => odres(v, DIA);
const textoCondicaoUme = (v: number) => ume(v, DIA);
const textoOferta = (c: 'ume' | 'odres_cred', v: number, m: number) => oferta(c, v, m, DIA);
const textoQuitacaoUme = (v: number) => quitacao(v, DIA);

Deno.test('à vista é o principal e parcelado é principal +10% em até 17x de R$ 101,78', () => {
  assertEquals(calcularOferta(1573), { avista: 1573, parcelas: 17, valorParcela: 101.78 });
});

Deno.test('parcela nunca fica abaixo de R$ 100: R$ 205,80 vira 2x de R$ 113,19', () => {
  assertEquals(calcularOferta(205.8), { avista: 205.8, parcelas: 2, valorParcela: 113.19 });
});

Deno.test('máximo de 18 parcelas mesmo com dívida alta', () => {
  assertEquals(calcularOferta(5000).parcelas, 18);
});

Deno.test('abaixo de R$ 181,82 só oferece à vista', () => {
  assertEquals(calcularOferta(150).parcelas, 1);
  assertEquals(textoOferta('odres_cred', 150, 11), '*Odres Cred referente ao seu telefone. Quite à vista por apenas R$ 150,00. Pagou a 1ª parcela, seu aparelho é desbloqueado e seu nome sai do Serasa e SPC!*');
});

Deno.test('texto Odres igual ao usado nas campanhas manuais', () => {
  assertEquals(textoOferta('odres_cred', 1573, 11), '*Odres Cred referente ao seu telefone. Quite à vista por apenas R$ 1.573,00 ou parcele em até 17x de R$ 101,78 POR MÊS (mensal, não quinzenal). Pagou a 1ª parcela, seu aparelho é desbloqueado e seu nome sai do Serasa e SPC!*');
});

Deno.test('condição do modelo de desbloqueio Odres', () => {
  assertEquals(textoCondicaoOdres(150), 'à vista por R$ 150,00. Pagou a 1ª parcela, destravou: seu telefone é desbloqueado e seu nome sai do Serasa e SPC');
  assertEquals(textoCondicaoOdres(1573), 'à vista por R$ 1.573,00 ou parcelado: • 3x de R$ 576,77 • 7x de R$ 247,19 • 10x de R$ 173,03 • 14x de R$ 123,59 • 17x de R$ 101,78. As parcelas são mensais, não quinzenais. Pagou a 1ª parcela, destravou: seu telefone é desbloqueado e seu nome sai do Serasa e SPC');
  assertEquals(textoCondicaoOdres(350), 'à vista por R$ 350,00 ou parcelado: • 2x de R$ 192,50 • 3x de R$ 128,33. As parcelas são mensais, não quinzenais. Pagou a 1ª parcela, destravou: seu telefone é desbloqueado e seu nome sai do Serasa e SPC');
});

Deno.test('até 5 opções de parcelas, sempre incluindo o máximo', () => {
  assertEquals(opcoesParcelas(18), [4, 7, 11, 14, 18]);
  assertEquals(opcoesParcelas(6), [2, 3, 4, 5, 6]);
  assertEquals(opcoesParcelas(1), []);
});

Deno.test('UME informa o valor e, em seguida, a volta do crédito após a quitação', () => {
  assertEquals(textoCondicaoUme(300), 'à vista por R$ 300,00 ou parcelado: • 2x de R$ 165,00 • 3x de R$ 110,00. Quitou, voltou: ao concluir o pagamento da dívida, seu crédito UME é liberado de novo para novas compras');
  assertEquals(textoOferta('ume', 150, 12), '*UME com condições especiais de final de ano. Quite à vista por R$ 150,00. Quitou a dívida, seu crédito volta para novas compras!*');
  assertEquals(/desbloque|quinzena/i.test(textoCondicaoUme(1573)), false);
});

Deno.test('quitação UME: principal sem juros nem multa, crédito reabilitado e 2027 com nome limpo, em linha única', () => {
  const t = textoQuitacaoUme(600);
  assertEquals(t, 'quitação à vista por R$ 600,00, sem juros e sem multa. Pagou, zerou: seu crédito UME é reabilitado para novas compras e você começa 2027 com o nome limpo. Se preferir, também é possível parcelar');
  assertEquals(t.includes('\n'), false);
  assertEquals(textoQuitacaoUme(90), 'quitação à vista por R$ 90,00, sem juros e sem multa. Pagou, zerou: seu crédito UME é reabilitado para novas compras e você começa 2027 com o nome limpo');
});
