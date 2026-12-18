import { describe, expect, it } from 'vitest';
import { CARTEIRAS_AMARAL, ehAcessoSomenteExtratorAmaral, ROTA_EXTRATOR_AMARAL, validarCarteiraExtrator } from './acessoAmaral';

describe('acesso exclusivo do extrator Amaral', () => {
  it('reconhece somente a equipe Amaral e sua rota única', () => {
    expect(ehAcessoSomenteExtratorAmaral('amaral')).toBe(true);
    expect(ehAcessoSomenteExtratorAmaral('padrao')).toBe(false);
    expect(ehAcessoSomenteExtratorAmaral(null)).toBe(false);
    expect(ROTA_EXTRATOR_AMARAL).toBe('/pagamentos-sftp?aba=extrator');
  });

  it('aceita UME/Aiva e Odres da Amaral', () => {
    expect(CARTEIRAS_AMARAL).toEqual(['209701249', '201887125']);
    for (const carteira of CARTEIRAS_AMARAL) expect(() => validarCarteiraExtrator(carteira, true)).not.toThrow();
  });

  it('recusa as duas carteiras do administrador para a Amaral sem afetar o administrador', () => {
    for (const carteira of ['201845262', '217490215']) {
      expect(() => validarCarteiraExtrator(carteira, true)).toThrow('carteira do administrador');
      expect(() => validarCarteiraExtrator(carteira, false)).not.toThrow();
    }
  });
});
