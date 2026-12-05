import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { deveIagoAssumirForaHorario, deveIagoAssumirComVinculo } from './iago-plantao-noturno.ts';
const brt = (h: number, m: number) => new Date(Date.UTC(2026, 11, 2, h + 3, m));
Deno.test('16h59 BRT: rodízio normal', () => assertEquals(deveIagoAssumirForaHorario(brt(16, 59)), false));
Deno.test('17h00 BRT: IAGO assume', () => assertEquals(deveIagoAssumirForaHorario(brt(17, 0)), true));
Deno.test('07h59 BRT: IAGO assume', () => assertEquals(deveIagoAssumirForaHorario(brt(7, 59)), true));
Deno.test('08h00 BRT: rodízio normal', () => assertEquals(deveIagoAssumirForaHorario(brt(8, 0)), false));

const dia = (d: number, h: number) => new Date(Date.UTC(2026, 11, d, h + 3, 0));
Deno.test('sábado 10h BRT: IAGO assume', () => assertEquals(deveIagoAssumirForaHorario(dia(5, 10)), true));
Deno.test('domingo 15h BRT: IAGO assume', () => assertEquals(deveIagoAssumirForaHorario(dia(6, 15)), true));
Deno.test('segunda 10h BRT: rodízio normal', () => assertEquals(deveIagoAssumirForaHorario(dia(7, 10)), false));
Deno.test('sexta 18h BRT: IAGO assume', () => assertEquals(deveIagoAssumirForaHorario(dia(4, 18)), true));
Deno.test('fim de semana sobrepõe vínculo, dia útil não', () => {
  assertEquals(deveIagoAssumirComVinculo(dia(5, 10)), true);
  assertEquals(deveIagoAssumirComVinculo(dia(7, 20)), false);
});
