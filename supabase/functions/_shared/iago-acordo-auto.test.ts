import { assertEquals } from 'jsr:@std/assert';
import { planoAcordoIago } from './iago-acordo-auto.ts';

const H = '2026-12-01';
Deno.test('à vista paga o principal', () => {
  const p = planoAcordoIago('à vista', 1000, H, H);
  assertEquals(p.ok && p.total, 1000);
});
Deno.test('parcelado soma 10% ao principal', () => {
  const p = planoAcordoIago('3x', 1000, H, H);
  assertEquals(p.ok && p.total, 1100);
  assertEquals(p.ok && p.valores.reduce((s, v) => s + v, 0), 1100);
});
Deno.test('parcela abaixo de R$100 é recusada', () => {
  assertEquals(planoAcordoIago('12x', 1000, H, H), { ok: false, motivo: 'parcela_minima' });
});
Deno.test('mais de 18 parcelas é recusado', () => {
  assertEquals(planoAcordoIago('20x', 100000, H, H), { ok: false, motivo: 'parcelas_acima_18' });
});
Deno.test('vencimento além de 10 dias é recusado', () => {
  assertEquals(planoAcordoIago('à vista', 1000, '2026-12-12', H), { ok: false, motivo: 'data_fora_prazo' });
});
Deno.test('escolha sem número de parcelas não fecha', () => {
  assertEquals(planoAcordoIago('parcelado', 1000, H, H), { ok: false, motivo: 'escolha_indefinida' });
});
