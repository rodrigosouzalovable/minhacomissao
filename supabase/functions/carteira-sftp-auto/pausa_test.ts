import { carteiraSuspensaNoDia } from './economia.ts';

Deno.test('suspende a carteira somente em 24/12/2026 BRT', () => {
  if (!carteiraSuspensaNoDia('2026-12-24')) throw new Error('O lote de hoje deve ser suspenso');
});

Deno.test('retoma automaticamente no dia seguinte', () => {
  if (carteiraSuspensaNoDia('2026-12-25')) throw new Error('O lote de amanhã deve voltar');
});

Deno.test('não repete a suspensão em outros dias ou anos', () => {
  for (const dia of ['2026-12-23', '2026-12-26', '2027-01-01', '2027-12-24']) {
    if (carteiraSuspensaNoDia(dia)) throw new Error(`Pausa indevida em ${dia}`);
  }
});