import { assert } from 'jsr:@std/assert';
import { usaOdres0202 } from './odres-0202.ts';
Deno.test('divide aproximadamente 50% dos CPFs para o 0202', () => {
  let n = 0; for (let i = 0; i < 2000; i++) if (usaOdres0202(String(10000000000 + i * 7919), new Date('2026-12-07T15:00:00Z'))) n++;
  assert(n > 850 && n < 1150, `obtido ${n}`);
});
Deno.test('mesmo CPF sempre cai no mesmo lado', () => {
  assert(usaOdres0202('123.456.789-09') === usaOdres0202('12345678909'));
});
