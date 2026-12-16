import { describe, it, expect } from 'vitest';
import { iagoPodeResponder, entradaAtendidaPorHumano } from '../../supabase/functions/_shared/iago-pode-responder';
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

describe('plantão confirmado pelo servidor',()=>{
 it('autoriza outra etiqueta somente após tomada de plantão',()=>expect(iagoPodeResponder({tags:['Atendente: Anna'],nomeIago:'IAGO',plantaoPadrao:true,agora})).toBe(true));
 it('continua pausado por humano mesmo no plantão',()=>expect(iagoPodeResponder({tags:['Atendente: Anna'],nomeIago:'IAGO',plantaoPadrao:true,ultimaHumanaEm:'2026-12-11T12:55:00Z',agora})).toBe(false));
});


describe('recuperação não duplica resposta humana',()=>{
 const entrada={id:'entrada',wa_message_id:'meta-id',direcao:'entrada',criado_em:'2026-12-16T20:30:00Z'};
 const saida={direcao:'saida',criado_em:'2026-12-16T21:03:00Z',origem_envio:'humano',user_id:'admin'};
 it('preserva entrada respondida mesmo depois de dez minutos',()=>expect(entradaAtendidaPorHumano([entrada,saida],'meta-id','iago')).toBe(true));
 it('nova entrada após humano pode ser atendida',()=>expect(entradaAtendidaPorHumano([{...entrada,criado_em:'2026-12-16T21:20:00Z'},saida],'entrada','iago')).toBe(false));
 it('saída IAGO não conta como humano',()=>expect(entradaAtendidaPorHumano([entrada,{...saida,origem_envio:'iago'}],'entrada','iago')).toBe(false));
});
