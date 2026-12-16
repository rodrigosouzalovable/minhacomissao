import { describe, it, expect } from 'vitest';
import { iagoPodeResponder } from '../../supabase/functions/_shared/iago-pode-responder';
const agora = Date.parse('2026-12-11T13:00:00Z');
describe('IAGO só responde conversa dele sem operador em 10 min', () => {
  it('etiqueta IAGO e sem humano → responde', () => expect(iagoPodeResponder({ tags: ['Atendente: IAGO'], nomeIago: 'IAGO', agora })).toBe(true));
  it('sem etiqueta do IAGO → não', () => expect(iagoPodeResponder({ tags: ['Atendente: Rodrigo'], nomeIago: 'IAGO', agora })).toBe(false));
  it('conversa sem etiqueta → não', () => expect(iagoPodeResponder({ tags: [], nomeIago: 'IAGO', agora })).toBe(false));
  it('operador há 5 min → não', () => expect(iagoPodeResponder({ tags: ['IAGO'], nomeIago: 'IAGO', ultimaHumanaEm: '2026-12-11T12:55:00Z', agora })).toBe(false));
  it('operador há 11 min → responde', () => expect(iagoPodeResponder({ tags: ['IAGO'], nomeIago: 'IAGO', ultimaHumanaEm: '2026-12-11T12:49:00Z', agora })).toBe(true));
});

describe('atendimento completo com etiqueta Rodrigo', () => {
  it('autoriza Rodrigo sem depender de pedido de PIX', () => expect(iagoPodeResponder({ tags: ['Atendente: RODRIGO RIBEIRO DE SOUZA'], nomeIago: 'IAGO', agora })).toBe(true));
  it('mantém pausa após humano', () => expect(iagoPodeResponder({ tags: ['Atendente: RODRIGO RIBEIRO DE SOUZA'], nomeIago: 'IAGO', ultimaHumanaEm: '2026-12-11T12:55:00Z', agora })).toBe(false));
});
