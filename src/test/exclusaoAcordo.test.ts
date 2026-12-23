import { describe, expect, it } from 'vitest';
import { motivoBloqueioExclusaoAcordo } from '@/lib/exclusaoAcordo';

describe('Lixeira do acordo da equipe', () => {
  it('libera acordo sem nenhuma parcela paga após conferir pagamentos', () => {
    expect(motivoBloqueioExclusaoAcordo({ pagamentosConferidos: true, temParcelaPaga: false, excluindo: false })).toBeNull();
  });
  it('bloqueia quando existir qualquer parcela paga', () => {
    expect(motivoBloqueioExclusaoAcordo({ pagamentosConferidos: true, temParcelaPaga: true, excluindo: false })).not.toBeNull();
  });
  it('não interpreta pagamentos ainda não conferidos como ausência de pagamento', () => {
    expect(motivoBloqueioExclusaoAcordo({ pagamentosConferidos: false, temParcelaPaga: false, excluindo: false })).not.toBeNull();
  });
  it('impede novo envio durante uma exclusão', () => {
    expect(motivoBloqueioExclusaoAcordo({ pagamentosConferidos: true, temParcelaPaga: false, excluindo: true })).not.toBeNull();
  });
});