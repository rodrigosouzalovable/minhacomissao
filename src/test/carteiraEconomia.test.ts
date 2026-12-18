import { describe, expect, it } from 'vitest';
import { aguardarHorario, limitesCarteira, selecionarPorLimite } from '../../supabase/functions/carteira-sftp-auto/economia';
describe('carteira econômica própria', () => {
  it('manhã aguarda 08h BRT', () => {
    expect(aguardarHorario(new Date('2026-12-18T07:59:00Z'),false)).toBe(true);
    expect(aguardarHorario(new Date('2026-12-18T08:00:00Z'),false)).toBe(false);
  });
  it('complemento aguarda 12h BRT', () => {
    expect(aguardarHorario(new Date('2026-12-18T11:59:00Z'),true)).toBe(true);
    expect(aguardarHorario(new Date('2026-12-18T12:00:00Z'),true)).toBe(false);
  });
  it('terceiro lote aguarda 17h30 BRT', () => {
    expect(aguardarHorario(new Date('2026-12-18T17:29:00Z'),true,true)).toBe(true);
    expect(aguardarHorario(new Date('2026-12-18T17:30:00Z'),true,true)).toBe(false);
  });
  it('primeiro lote reserva um terço: UME 500 e Odres 2000', () => {
    expect(limitesCarteira(false, {ume:0,odres_cred:0})).toEqual({ume:500,odres_cred:2000});
  });
  it('segundo lote completa dois terços e preserva saldo para 17h30', () => {
    expect(limitesCarteira(true, {ume:500,odres_cred:2000})).toEqual({ume:500,odres_cred:2000});
    expect(limitesCarteira(true, {ume:300,odres_cred:1500})).toEqual({ume:700,odres_cred:2500});
  });
  it('terceiro lote completa teto diário descontando inclusive reservas com erros', () => {
    expect(limitesCarteira(true, {ume:1000,odres_cred:4000},true)).toEqual({ume:500,odres_cred:2000});
    expect(limitesCarteira(true, {ume:800,odres_cred:3500},true)).toEqual({ume:700,odres_cred:2500});
  });
  it('estoque reservado acima do teto não permite novos contatos', () => {
    expect(limitesCarteira(true, {ume:4254,odres_cred:6500},true)).toEqual({ume:0,odres_cred:0});
  });
  it('nenhuma fonte ultrapassa o teto por credor e mantém a ordem', () => {
    const lista = [...Array.from({length:2000}, (_, id)=>({id,credor:'ume' as const})), ...Array.from({length:7000}, (_, id)=>({id,credor:'odres_cred' as const}))];
    const selecionados = selecionarPorLimite(lista, limitesCarteira(true,{ume:0,odres_cred:0},true));
    expect(selecionados.filter(c=>c.credor==='ume')).toHaveLength(1500);
    expect(selecionados.filter(c=>c.credor==='odres_cred')).toHaveLength(6000);
    expect(selecionados[0].id).toBe(0);
  });
});