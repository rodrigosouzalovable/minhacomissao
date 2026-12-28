import { assertEquals } from 'jsr:@std/assert';
import { tetoManualUme, UME_PROPRIETARIO_ID } from './ume-limite-manual.ts';

Deno.test('somente o proprietário pode lançar manualmente de 12x a 18x', () => {
  assertEquals(tetoManualUme(UME_PROPRIETARIO_ID, 18), 18);
  assertEquals(tetoManualUme(UME_PROPRIETARIO_ID, 12), 12);
  assertEquals(tetoManualUme('outro-atendente', 18), 10);
  assertEquals(tetoManualUme('outro-atendente', 12), 10);
});

Deno.test('teto menor da equipe prevalece e configuração inválida não libera parcelas', () => {
  assertEquals(tetoManualUme(UME_PROPRIETARIO_ID, 8), 8);
  assertEquals(tetoManualUme('outro-atendente', 8), 8);
  assertEquals(tetoManualUme(null, 18), 10);
  assertEquals(tetoManualUme(UME_PROPRIETARIO_ID, 0), 0);
});
