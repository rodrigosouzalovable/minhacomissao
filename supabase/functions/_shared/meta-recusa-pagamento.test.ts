import { assertEquals } from 'jsr:@std/assert';
import { DONO_ADMIN, MOTIVO_RECUSA_PAGAMENTO, ehTravaRecusaPagamento, planoPausaRecusaPagamento } from './meta-recusa-pagamento.ts';

const agora = Date.parse('2026-12-04T19:00:00Z');
Deno.test('recusa por pagamento pausa número do admin por 6h', () => {
  const p = planoPausaRecusaPagamento({ user_id: DONO_ADMIN }, agora)!;
  assertEquals(p.pausa_automatica_ate, '2026-12-05T01:00:00.000Z');
  assertEquals(p.pausa_automatica_motivo, MOTIVO_RECUSA_PAGAMENTO);
});
Deno.test('parceiro Meta não é afetado', () => {
  assertEquals(planoPausaRecusaPagamento({ user_id: 'outro' }, agora), null);
});
Deno.test('não sobrescreve outra pausa ativa (ex.: banimento)', () => {
  assertEquals(planoPausaRecusaPagamento({ user_id: DONO_ADMIN, pausa_automatica_ate: '2026-12-05T10:00:00Z', pausa_automatica_motivo: 'Business Account locked (#131031)' }, agora), null);
});
Deno.test('trava some sozinha quando a pausa acaba', () => {
  assertEquals(ehTravaRecusaPagamento(MOTIVO_RECUSA_PAGAMENTO, '2026-12-04T20:00:00Z', agora), true);
  assertEquals(ehTravaRecusaPagamento(MOTIVO_RECUSA_PAGAMENTO, '2026-12-04T18:00:00Z', agora), false);
});
