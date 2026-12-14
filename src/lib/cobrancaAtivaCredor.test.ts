import { describe, it, expect } from 'vitest';
import { empresaComCobrancaAtiva } from '../../supabase/functions/_shared/credor-acordo';

describe('cobrança automática por credor após encerramento da Novo Mundo', () => {
  it('Novo Mundo não recebe mais lembretes', () => expect(empresaComCobrancaAtiva('ume_novo_mundo')).toBe(false));
  it('UME e Odres Cred continuam', () => {
    expect(empresaComCobrancaAtiva('mundo_da_moda')).toBe(true);
    expect(empresaComCobrancaAtiva('odres_cred')).toBe(true);
  });
});
