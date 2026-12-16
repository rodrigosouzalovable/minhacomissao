import { assert, assertFalse } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { ehEventoSistema, textoRepetido } from './iago-anti-repeticao.ts';

const agora = Date.parse('2026-12-16T22:30:00Z');
const ha = (min: number) => new Date(agora - min * 60_000).toISOString();
const CONFIRMA = 'Você escolheu 18x, com parcelas mensais e a primeira parcela em 17/12/2026. Confirma essas condições para eu formalizar o acordo e enviar o PIX?';

Deno.test('o mesmo texto nunca sai duas vezes na mesma conversa', () => {
  assert(textoRepetido(CONFIRMA, [{ conteudo: CONFIRMA, criado_em: ha(3) }], agora));
  assert(textoRepetido(CONFIRMA.toUpperCase() + ' 🙂', [{ conteudo: CONFIRMA, criado_em: ha(600) }], agora));
});
Deno.test('texto praticamente igual também é bloqueado', () => {
  assert(textoRepetido(`Perfeito! ${CONFIRMA}`, [{ conteudo: CONFIRMA, criado_em: ha(3) }], agora));
});
Deno.test('condições diferentes não são repetição', () => {
  assertFalse(textoRepetido(CONFIRMA.replace('17/12', '18/12'), [{ conteudo: CONFIRMA, criado_em: ha(3) }], agora));
  assertFalse(textoRepetido('Sim', [{ conteudo: CONFIRMA, criado_em: ha(3) }], agora));
});
Deno.test('após 24 horas a conversa pode recomeçar', () => {
  assertFalse(textoRepetido(CONFIRMA, [{ conteudo: CONFIRMA, criado_em: ha(25 * 60) }], agora));
});
Deno.test('PIX pode ser reenviado a pedido, nunca em rajada', () => {
  const pix = '🔑 PIX copia e cola:\n00020101021226890014br.gov.bcb.pix';
  assert(textoRepetido(pix, [{ conteudo: pix, criado_em: ha(2) }], agora));
  assertFalse(textoRepetido(pix, [{ conteudo: pix, criado_em: ha(30) }], agora));
});
Deno.test('avisos do WhatsApp não são fala do cliente', () => {
  assert(ehEventoSistema('📞 Cliente permitiu ligações'));
  assert(ehEventoSistema('📞 Cliente permitiu ligações (permanente)'));
  assert(ehEventoSistema('📞 Cliente recusou ligações'));
  assertFalse(ehEventoSistema('Pode me ligar'));
});
