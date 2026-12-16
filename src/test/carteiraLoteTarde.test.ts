import { describe, expect, it } from 'vitest';
import { planoLoteTarde, saldoLoteTarde, combinarLoteTarde } from '../../supabase/functions/_shared/carteira-lote-tarde';

describe('lote da tarde autorizado', () => {
  it('limita a 2000 e não opera fora do período, domingo ou Natal', () => {
    expect(planoLoteTarde('2026-12-16', 5000)).toEqual({ ativo: true, limite: 2000, carteira: { ume: 800, odres_cred: 1200 } });
    for (const dia of ['2026-12-15', '2027-01-01', '2026-12-20', '2026-12-25']) expect(planoLoteTarde(dia, 2000).ativo).toBe(false);
  });
  it('completa 90 enriquecidos com 1910 da carteira em 40/60', () => {
    expect(saldoLoteTarde(2000, 0, 90)).toEqual({ restante: 2000, carteira: { ume: 764, odres_cred: 1146 } });
  });
  it('desconta as reservas do lote anterior, inclusive os erros', () => {
    expect(saldoLoteTarde(2000, 90, 0)).toEqual({ restante: 1910, carteira: { ume: 764, odres_cred: 1146 } });
    expect(saldoLoteTarde(2000, 2000, 0).restante).toBe(0);
    expect(saldoLoteTarde(2000, 2100, 0).restante).toBe(0);
  });
  it('não acrescenta carteira quando a base enriquecida preenche o saldo', () => {
    expect(saldoLoteTarde(2000, 0, 2000).carteira).toEqual({ ume: 0, odres_cred: 0 });
    expect(saldoLoteTarde(2000, 90, 1910).carteira).toEqual({ ume: 0, odres_cred: 0 });
  });
  it('preserva enriquecidos e não duplica CPF nem sufixo entre fontes', () => {
    const a = { cpf: '00000000001', telefone: '5562999991111' };
    const b = { cpf: '00000000002', telefone: '5562999992222' };
    expect(combinarLoteTarde([a], [{ ...a, telefone: '5562999993333' }, { ...b, telefone: '62999991111' }, b], 2000)).toEqual([a, b]);
    expect(combinarLoteTarde([a], [b], 1)).toEqual([a]);
  });
});