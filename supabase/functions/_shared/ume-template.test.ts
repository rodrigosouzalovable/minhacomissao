import { assertEquals } from 'jsr:@std/assert@1';
import { podeUsarNovoTemplateUme, UME_TEMPLATE_NOVO } from './ume-template.ts';
import { textoCondicaoUme } from './oferta-carteira.ts';

Deno.test('UME novo template exige 3 números aptos', () => {
  assertEquals(UME_TEMPLATE_NOVO, 'ume_notificacao_liberacao_credito_pix_1');
  assertEquals(podeUsarNovoTemplateUme(2), false);
  assertEquals(podeUsarNovoTemplateUme(3), true);
});

Deno.test('UME condição: à vista pelo principal, parcelado +10%, mínimo R$100, linha única', () => {
  const t = textoCondicaoUme(300);
  assertEquals(t, 'à vista por R$ 300,00 ou parcelado: • 2x de R$ 165,00 • 3x de R$ 110,00. Quitou, voltou: ao concluir o pagamento da dívida, seu crédito UME é liberado de novo para novas compras');
  assertEquals(t.includes('\n'), false);
  assertEquals(textoCondicaoUme(90), 'à vista por R$ 90,00. Quitou, voltou: ao concluir o pagamento da dívida, seu crédito UME é liberado de novo para novas compras');
});
