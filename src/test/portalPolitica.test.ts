import { describe, expect, it } from 'vitest';
import { politicaPortal, type FontePoliticaPortal } from '../../supabase/functions/_shared/portal-politica';

const fonte: FontePoliticaPortal = { principal: 2000, atualizado: 2500, dias: 181, restantes: 18 };
describe('Política oficial do portal de 21/12/2026', () => {
  it('UME em 30 dias cobra o total atualizado, sem desconto', () => {
    const p = politicaPortal('ume', { ...fonte, dias: 30 });
    expect(p.avista).toBe(2500);
    expect(p.opcoes.find(o => o.quantidade === 10)?.total).toBe(2500);
  });
  it.each([31, 60])('UME %i dias usa exclusivamente a tabela padrão', dias => {
    const p = politicaPortal('ume', { ...fonte, dias, padrao: { parcelas: [{ parcelas: 1, valorParcela: 2100 }, { parcelas: 3, valorParcela: 750 }] } });
    expect(p.avista).toBe(2100);
    expect(p.opcoes).toEqual([{ quantidade: 3, total: 2250 }]);
  });
  it.each([61, 180])('UME %i dias parcela principal +10%%', dias => {
    expect(politicaPortal('ume', { ...fonte, dias }).opcoes.find(o => o.quantidade === 10)?.total).toBe(2200);
  });
  it('UME 181+ parcela principal +6% e à vista principal puro', () => {
    const p = politicaPortal('ume', fonte);
    expect(p.avista).toBe(2000);
    expect(p.opcoes.find(o => o.quantidade === 10)?.total).toBe(2120);
    expect(p.opcoes.some(o => o.quantidade > 10)).toBe(false);
  });
  it.each([[18, 9], [10, 5], [7, 3], [24, 12]])('Odres com %i restantes limita a %i', (restantes, teto) => {
    const p = politicaPortal('odres_cred', { ...fonte, restantes });
    expect(p.teto).toBe(teto);
    expect(p.opcoes.at(-1)?.quantidade).toBe(teto);
    expect(p.opcoes.every(o => o.total === 2200)).toBe(true);
  });
  it.each([61, 180])('Odres %i dias usa tabela padrão sem acréscimo presumido', dias => {
    expect(politicaPortal('odres_cred', { ...fonte, dias, padrao: { parcelas: [{ parcelas: 5, valorParcela: 420 }] } }).opcoes).toEqual([{ quantidade: 5, total: 2100 }]);
  });
  it('Odres até 60 dias não oferece juros presumidos ou financiamento sem juros', () => {
    const p = politicaPortal('odres_cred', { ...fonte, dias: 60 });
    expect(p.avista).toBeNull();
    expect(p.opcoes).toEqual([]);
    expect(p.descricao).toContain('1% ao mês');
  });
  it('preserva parcela mínima de R$100', () => {
    expect(politicaPortal('ume', { ...fonte, principal: 200 }).opcoes).toEqual([{ quantidade: 2, total: 212 }]);
  });
  it('não presume tabela padrão indisponível', () => {
    expect(politicaPortal('ume', { ...fonte, dias: 31 }).opcoes).toEqual([]);
  });
  it('não presume dias ou quantidade restante', () => {
    expect(politicaPortal('ume', { ...fonte, dias: null }).avista).toBeNull();
    expect(politicaPortal('odres_cred', { ...fonte, restantes: null }).opcoes).toEqual([]);
  });
  it('saldo atualizado indisponível não vira principal na faixa 1–30', () => {
    expect(politicaPortal('ume', { ...fonte, dias: 10, atualizado: null }).avista).toBeNull();
  });
});