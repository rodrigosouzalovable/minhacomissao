import { assert, assertFalse } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { ehSaidaHumana, iagoPodeResponder } from './iago-pode-responder.ts';

const IAGO_ID = '56588db0-8b94-4c09-8b2c-17724035662f';
const ADMIN_ID = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';

Deno.test('mensagem do IAGO gravada com o admin não é considerada humana', () => {
  const saudacao = { user_id: ADMIN_ID, origem_envio: 'iago', criado_em: '2026-12-16T11:23:37.049229+00:00' };
  assertFalse(ehSaidaHumana(saudacao, IAGO_ID));
  const ultimaHumana = [saudacao].find((mensagem) => ehSaidaHumana(mensagem, IAGO_ID));
  assert(iagoPodeResponder({
    tags: ['Atendente: IAGO'], nomeIago: 'IAGO', ultimaHumanaEm: ultimaHumana?.criado_em ?? null,
    agora: Date.parse('2026-12-16T11:23:56.359524+00:00'),
  }));
});

Deno.test('resposta humana continua bloqueando o IAGO por dez minutos', () => {
  assert(ehSaidaHumana({ user_id: ADMIN_ID, origem_envio: 'humano' }, IAGO_ID));
  const agora = Date.now();
  assertFalse(iagoPodeResponder({
    tags: ['Atendente: IAGO'], nomeIago: 'IAGO', ultimaHumanaEm: new Date(agora - 60_000).toISOString(), agora,
  }));
  assert(iagoPodeResponder({
    tags: ['Atendente: IAGO'], nomeIago: 'IAGO', ultimaHumanaEm: new Date(agora - 601_000).toISOString(), agora,
  }));
});

Deno.test('mensagem sem usuário não é atribuída a um humano', () => {
  assertFalse(ehSaidaHumana({ user_id: null, origem_envio: null }, IAGO_ID));
});

Deno.test('registro antigo sem origem mantém a distinção pelo usuário', () => {
  assert(ehSaidaHumana({ user_id: ADMIN_ID, origem_envio: null }, IAGO_ID));
  assertFalse(ehSaidaHumana({ user_id: IAGO_ID, origem_envio: null }, IAGO_ID));
});
