import { describe, it, expect } from 'vitest';
import { respostaNovoMundoViolaPrazo, aplicarPrazoNovoMundo, RESPOSTA_PRAZO_NOVO_MUNDO, RESPOSTA_NOVO_MUNDO_ENCERRADO } from '../../supabase/functions/_shared/novo-mundo-prazo';

describe('prazo Novo Mundo 14/12', () => {
  it('bloqueia pagamento dia 20/12', () => expect(respostaNovoMundoViolaPrazo('Gero o boleto para 20/12')).toBe(true));
  it('permite 14/12', () => expect(respostaNovoMundoViolaPrazo('Boleto com vencimento 14/12, ok?')).toBe(false));
  it('bloqueia parcelamento', () => expect(respostaNovoMundoViolaPrazo('Podemos parcelar em 3x')).toBe(true));
  it('bloqueia janeiro', () => expect(respostaNovoMundoViolaPrazo('pode pagar dia 5 de janeiro')).toBe(true));
  it('substitui resposta violadora', () => expect(aplicarPrazoNovoMundo(['boleto para 18/12'], '2026-12-11')).toEqual([RESPOSTA_PRAZO_NOVO_MUNDO]));
  it('após 14/12 não promete boleto', () => expect(aplicarPrazoNovoMundo(['ok'], '2026-12-15')).toEqual([RESPOSTA_NOVO_MUNDO_ENCERRADO]));
});
