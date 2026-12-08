import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { iagoAtendeEtiquetaFuncionario as f } from './iago-plantao-noturno.ts';
// 2026-12-07 é segunda-feira
const brt = (d: number, h: number, m = 0) => new Date(Date.UTC(2026, 11, d, h + 3, m));
Deno.test('segunda 16h59: não atende etiqueta de funcionário', () => assertEquals(f(brt(7, 16, 59)), false));
Deno.test('segunda 17h00: atende', () => assertEquals(f(brt(7, 17)), true));
Deno.test('sábado 10h: atende', () => assertEquals(f(brt(12, 10)), true));
