import { garantirEstadoPix } from '../../supabase/functions/iago-atendimento/estado-pix';
import { expect, it } from 'vitest';
import { resolverCredorPix } from '../../supabase/functions/_shared/iago-credor-pix';
import { dispensarRespostaReaquecimento } from '../../supabase/functions/_shared/reaquecimento-dispensa';
import { decidirPixData, decidirPixTurno, entradasTurnoPix, pedidoPixData } from '../../supabase/functions/iago-atendimento/pix-data';
it('UME pelo CPF', () => expect(resolverCredorPix({ carteira: 'UME' })).toEqual({ nome: 'UME', ambiguo: false }));
it('Odres pelo CPF sem campanha explícita', () => expect(resolverCredorPix({ carteira: 'Odres Cred' })).toEqual({ nome: 'Odres Cred', ambiguo: false }));
it('Novo Mundo vai para humano', () => expect(resolverCredorPix({ novoMundo: true }).nome).toBe('Novo Mundo'));
it('fontes conflitantes não autorizam PIX', () => expect(resolverCredorPix({ outras: ['UME'], novoMundo: true })).toEqual({ nome: '', ambiguo: true }));
it('sem dados não inventa credor', () => expect(resolverCredorPix({}).nome).toBe(''));
it('campanha identifica apenas quando não há fonte mais forte', () => expect(resolverCredorPix({ carteira: 'Odres Cred', campanha: 'UME' }).nome).toBe('Odres Cred'));
it('credor explícito prevalece', () => expect(resolverCredorPix({ conversa: 'UME', outras: ['Novo Mundo'] }).nome).toBe('UME'));
for (const origem of ['recuperacao_novo_mundo', 'recuperacao_cadastral', 'lead_google_maps', 'meta_teste']) {
  it(`dispensa resposta de ${origem}`, () => expect(dispensarRespostaReaquecimento(origem, true)).toBe(true));
  it(`saída de ${origem} não dispensa entrada real`, () => expect(dispensarRespostaReaquecimento(origem, false)).toBe(false));
}
it('cliente real nunca é dispensado por credor', () => expect(dispensarRespostaReaquecimento('Novo Mundo', true)).toBe(false));
it('pedido com hoje explícito emite sem perguntar novamente', () => expect(decidirPixData('me manda o pix para pagar hoje', null, '2026-12-16')).toEqual({ acao: 'emitir', data: '2026-12-16' }));
it('botão SIM não confirma pagamento hoje', () => expect(decidirPixData('SIM ENVIAR PIX AGORA', null, '2026-12-16').acao).toBe('perguntar'));
it('negativa no pedido não confirma hoje', () => expect(decidirPixData('me manda o pix, não posso hoje', null, '2026-12-16').acao).toBe('perguntar'));
it('data escrita antes do botão é usada no turno do PIX', () => expect(decidirPixTurno(['Bom dia vou o pagamento sexta feira', 'QUERO O BOLETO'], null, '2026-12-16')).toEqual({ acao: 'emitir', data: '2026-12-18' }));
it('última data informada pelo cliente substitui a anterior', () => expect(decidirPixTurno(['QUERO O BOLETO', 'sexta', 'melhor segunda'], null, '2026-12-16')).toEqual({ acao: 'emitir', data: '2026-12-21' }));
it('turno exclui data anterior à última resposta da empresa', () => {
  const entradas = entradasTurnoPix([
    { direcao: 'entrada', conteudo: 'quero boleto para dia 20', criado_em: '2026-12-15T14:00:00Z' },
    { direcao: 'saida', conteudo: 'Como posso ajudar?', criado_em: '2026-12-15T14:01:00Z' },
    { direcao: 'entrada', conteudo: 'QUERO O BOLETO', criado_em: '2026-12-16T14:25:00Z' },
  ], 'QUERO O BOLETO', Date.parse('2026-12-16T15:00:00Z'));
  expect(entradas).toEqual(['QUERO O BOLETO']);
  expect(decidirPixTurno(entradas, null, '2026-12-16').acao).toBe('perguntar');
});

it('pedido de código para pagar é intenção de PIX', () => expect(pedidoPixData('Só consigo pagar com o código pix')).toBe(true));

it('primeiro pedido cria estado antes de permitir processamento', async () => {
  let estado: any = null;
  const db = { from: () => ({
    upsert: async (novo: any, opts: any) => { expect(opts.ignoreDuplicates).toBe(true); estado ||= novo; return { error: null }; },
    select: () => ({ eq: () => ({ single: async () => ({ data: estado, error: null }) }) }),
  }) };
  const r = await garantirEstadoPix(db, 'cliente', 'telefone', null);
  expect(r.contato_id).toBe('cliente');
  expect(estado).not.toBeNull();
});
it('estado existente não perde a data escolhida', async () => {
  const est = { contexto: { pix_data_etapa: 'data' } };
  const db = { from: () => { throw new Error('não deve escrever novamente'); } };
  expect(await garantirEstadoPix(db, 'cliente', 'telefone', est)).toBe(est);
});
it('falha ao iniciar não autoriza processamento sem estado', async () => {
  const db = { from: () => ({ upsert: async () => ({ error: new Error('falhou') }) }) };
  await expect(garantirEstadoPix(db, 'cliente', 'telefone', null)).rejects.toThrow('falhou');
});
