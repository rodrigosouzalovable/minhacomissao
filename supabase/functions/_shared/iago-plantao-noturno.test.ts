import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { deveIagoAssumirForaHorario } from './iago-plantao-noturno.ts';
const brt = (h: number, m: number) => new Date(Date.UTC(2026, 11, 2, h + 3, m));
Deno.test('16h59 BRT: rodízio normal', () => assertEquals(deveIagoAssumirForaHorario(brt(16, 59)), false));
Deno.test('17h00 BRT: IAGO assume', () => assertEquals(deveIagoAssumirForaHorario(brt(17, 0)), true));
Deno.test('07h59 BRT: IAGO assume', () => assertEquals(deveIagoAssumirForaHorario(brt(7, 59)), true));
Deno.test('08h00 BRT: rodízio normal', () => assertEquals(deveIagoAssumirForaHorario(brt(8, 0)), false));
