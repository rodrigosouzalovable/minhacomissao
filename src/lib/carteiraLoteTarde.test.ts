import { describe, expect, it } from 'vitest';
import { planoLoteTarde } from '../../supabase/functions/_shared/carteira-lote-tarde';

describe('lote extra das 15h', () => {
  it('envia 2.000 contatos por dia de 16 a 31/12', () => {
    expect(planoLoteTarde('2026-12-16', 2000)).toEqual({ ativo: true, limite: 2000, carteira: { ume: 800, odres_cred: 1200 } });
    expect(planoLoteTarde('2026-12-31', 2000)).toMatchObject({ ativo: true, limite: 2000 });
  });
  it('nunca passa de 2.000, mesmo se pedirem mais', () => {
    expect(planoLoteTarde('2026-12-17', 5000)).toMatchObject({ ativo: true, limite: 2000 });
  });
  it('não roda antes de 16/12, depois de 31/12, no domingo nem no Natal', () => {
    for (const dia of ['2026-12-15', '2027-01-01', '2026-12-20', '2026-12-27', '2026-12-25']) {
      expect(planoLoteTarde(dia, 2000).ativo).toBe(false);
    }
  });
});
