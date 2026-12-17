import { describe, expect, it } from 'vitest';
import { aguardarHorario, limitesCarteira, selecionarPorLimite } from '../../supabase/functions/carteira-sftp-auto/economia';
describe('carteira econômica própria', () => {
  it('manhã aguarda 09h30 BRT e não dispara às 08h', () => {
    for (const hora of ['08:00', '09:29']) expect(aguardarHorario(new Date(`2026-12-17T${hora}:00Z`),false)).toBe(true);
    expect(aguardarHorario(new Date('2026-12-17T09:30:00Z'),false)).toBe(false);
  });
  it('complemento aguarda 14h BRT e não dispara às 12h30', () => {
    for (const hora of ['12:30', '13:59']) expect(aguardarHorario(new Date(`2026-12-17T${hora}:00Z`),true)).toBe(true);
    expect(aguardarHorario(new Date('2026-12-17T14:00:00Z'),true)).toBe(false);
  });
  it('primeiro lote UME 750 e Odres 3000', () => {
    expect(limitesCarteira(false, {ume:0,odres_cred:0})).toEqual({ume:750,odres_cred:3000});
  });
  it('segundo lote completa 1500 e 6000 sem repetir reservas', () => {
    expect(limitesCarteira(true, {ume:750,odres_cred:3000})).toEqual({ume:750,odres_cred:3000});
    expect(limitesCarteira(true, {ume:500,odres_cred:2500})).toEqual({ume:1000,odres_cred:3500});
  });
  it('estoque reservado acima do teto não permite novos contatos', () => {
    expect(limitesCarteira(true, {ume:4254,odres_cred:6500})).toEqual({ume:0,odres_cred:0});
  });
  it('nenhuma fonte ultrapassa o teto por credor e mantém a ordem', () => {
    const lista = [...Array.from({length:2000}, (_, id)=>({id,credor:'ume' as const})), ...Array.from({length:7000}, (_, id)=>({id,credor:'odres_cred' as const}))];
    const selecionados = selecionarPorLimite(lista, limitesCarteira(true,{ume:0,odres_cred:0}));
    expect(selecionados.filter(c=>c.credor==='ume')).toHaveLength(1500);
    expect(selecionados.filter(c=>c.credor==='odres_cred')).toHaveLength(6000);
    expect(selecionados[0].id).toBe(0);
  });
});