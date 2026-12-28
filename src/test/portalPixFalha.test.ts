import { describe, expect, it } from 'vitest';
import { codigoFalhaPix, falhaPixPortal } from '../../supabase/functions/portal-pix-parcela/falha';

describe('Falhas na segunda via do portal', () => {
  it('distingue recusa do login da UME de falta de vínculo do cliente', () => {
    const r = falhaPixPortal(undefined, codigoFalhaPix(new Error('ume_auth_403')));
    expect(r.error).toBe('ume_acesso_indisponivel');
    expect(r.message).toContain('conexão com a UME');
    expect(r.message).not.toContain('confirmar esta parcela');
    expect(falhaPixPortal(401).error).toBe('ume_acesso_indisponivel');
    expect(falhaPixPortal(403).error).toBe('ume_acesso_indisponivel');
  });
  it('falta de IDs pede comprovação, nunca promete emissão', () => {
    for (const codigo of ['RENEGOTIATION_ID_MISSING', 'PAYMENT_ID_MISSING']) {
      expect(falhaPixPortal(422, codigo)).toMatchObject({ success: false, error: 'vinculo_nao_comprovado' });
    }
  });
  it('resultado incerto não afirma emissão ou pagamento', () => {
    expect(falhaPixPortal(504).error).toBe('ume_resultado_indisponivel');
    expect(falhaPixPortal(undefined, 'TimeoutError').message).toContain('não confirmou');
  });
  it('não devolve mensagens arbitrárias do provedor ou exceções ao visitante', () => {
    const privado = 'credencial e corpo privado do provedor';
    expect(codigoFalhaPix(new Error(privado))).toBe('falha_interna');
    expect(JSON.stringify(falhaPixPortal(422, privado))).not.toContain(privado);
    expect(falhaPixPortal(422, privado).success).toBe(false);
  });
});