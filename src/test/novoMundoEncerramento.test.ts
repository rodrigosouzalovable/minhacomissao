import { describe, expect, it, vi } from 'vitest';
import { orientarBoletoNovoMundo } from '../../supabase/functions/_shared/novo-mundo-prazo';
import { bloquearLembreteNovoMundo, bloquearItemLembreteNovoMundo, conferirCredorLembrete, BLOQUEIO_LEMBRETE_NOVO_MUNDO } from '../../supabase/functions/_shared/novo-mundo-lembrete';
import { resolverCredorPix } from '../../supabase/functions/_shared/iago-credor-pix';
import { iagoPodeResponder } from '../../supabase/functions/_shared/iago-pode-responder';
import { esperaHumanaProtegida } from '../../supabase/functions/_shared/iago-espera-humana';

const id = '00000000-0000-0000-0000-000000000001';
function db(empresa: string | null, error: unknown = null) {
  const query: any = { select: vi.fn(() => query), eq: vi.fn(() => query), maybeSingle: vi.fn(async () => ({ data: empresa ? { acordos: { empresa } } : null, error })) };
  return { from: vi.fn(() => query), query };
}
describe('Novo Mundo encerrada: lembretes e encaminhamento', () => {
  it.each(['ume_novo_mundo', 'novo_mundo', 'Novo Mundo', 'NOVO MUNDO'])('bloqueia lembrete %s', empresa => expect(bloquearLembreteNovoMundo(empresa)).toBe(true));
  it.each(['mundo_da_moda', 'odres_cred', 'UME', 'Odres Cred', 'montreal'])('preserva outro credor %s', empresa => expect(bloquearLembreteNovoMundo(empresa)).toBe(false));
  it('confere parcela exata antes de envio, inclusive item já enfileirado', async () => {
    const fake = db('ume_novo_mundo');
    expect(await conferirCredorLembrete(fake, id)).toBe(BLOQUEIO_LEMBRETE_NOVO_MUNDO);
    expect(fake.query.eq).toHaveBeenCalledWith('id', id);
  });
  it.each(['mundo_da_moda', 'odres_cred'])('libera parcela %s sem consultar outros acordos do CPF', async empresa => {
    const fake = db(empresa); expect(await conferirCredorLembrete(fake, id)).toBeNull();
    expect(fake.from).toHaveBeenCalledTimes(1);
  });
  it('não altera mensagens que não são lembretes nem faz leitura adicional', async () => {
    const fake = db('ume_novo_mundo'); expect(await conferirCredorLembrete(fake, undefined)).toBeNull(); expect(fake.from).not.toHaveBeenCalled();
  });
  it('recusa identificação inválida antes de consultar', async () => {
    const fake = db('mundo_da_moda'); await expect(conferirCredorLembrete(fake, 'inválido')).rejects.toThrow(); expect(fake.from).not.toHaveBeenCalled();
  });
  it('leitura inconclusiva nunca autoriza lembrete', async () => {
    await expect(conferirCredorLembrete(db(null), id)).rejects.toThrow();
    await expect(conferirCredorLembrete(db('mundo_da_moda', new Error('indisponível')), id)).rejects.toThrow();
  });
  it.each(['Recuperação quebrados 21/12', 'Repescagem 1ª parcela auto 21/12', 'Lembrete preventivo 21/12'])('bloqueia pendente Novo Mundo em %s', nome_campanha => {
    expect(bloquearItemLembreteNovoMundo({ nome_campanha }, { credor: 'novo_mundo' })).toBe(true);
    expect(bloquearItemLembreteNovoMundo({ nome_campanha, credor: 'novo_mundo' }, { credor: 'odres_cred' })).toBe(false);
  });
  it('não interfere em campanha não relacionada a lembrete', () => expect(bloquearItemLembreteNovoMundo({ nome_campanha: 'Campanha institucional' }, { credor: 'novo_mundo' })).toBe(false));
  it('encaminha pedido de pagamento somente com Novo Mundo confirmado', () => {
    expect(orientarBoletoNovoMundo('Novo Mundo', false, true)).toBe(true);
    expect(orientarBoletoNovoMundo('Novo Mundo', true, true)).toBe(false);
    expect(orientarBoletoNovoMundo('', false, true)).toBe(false);
    expect(orientarBoletoNovoMundo('UME', false, true)).toBe(false);
    expect(orientarBoletoNovoMundo('Novo Mundo', false, false)).toBe(false);
  });
  it('CPF com múltiplos credores não provoca encaminhamento indevido', () => {
    const r = resolverCredorPix({ outras: ['Novo Mundo', 'UME'] });
    expect(orientarBoletoNovoMundo(r.nome, r.ambiguo, true)).toBe(false);
  });
  it('mantém pausa após resposta humana e espera protegida', () => {
    const agora = Date.parse('2026-12-21T19:00:00Z');
    expect(iagoPodeResponder({ tags: ['Atendente: IAGO'], nomeIago: 'IAGO', agora, ultimaHumanaEm: new Date(agora - 60_000).toISOString() })).toBe(false);
    expect(esperaHumanaProtegida({ aguardando_humano: true })).toBe(true);
  });
});
