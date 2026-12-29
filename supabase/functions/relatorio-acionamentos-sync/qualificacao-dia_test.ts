import {assertEquals} from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {qualificacaoNoDia} from './qualificacao-dia.ts';
Deno.test('relatório próprio conta status atualizado hoje sem repetir a qualificação',()=>assertEquals(qualificacaoNoDia({created_at:'2026-12-20T13:00:00Z',updated_at:'2026-12-29T13:00:00Z'},false,'2026-12-29T00:00:00-03:00','2026-12-29T23:59:59-03:00'),true));
Deno.test('Amaral preserva dia original da marcação',()=>assertEquals(qualificacaoNoDia({created_at:'2026-12-20T13:00:00Z',updated_at:'2026-12-29T13:00:00Z'},true,'2026-12-29T00:00:00-03:00','2026-12-29T23:59:59-03:00'),false));
