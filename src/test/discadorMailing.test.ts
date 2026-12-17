import {describe,it,expect} from 'vitest';
import {contatosMailing,listasSeguras,resultadoMailing} from '../../supabase/functions/discador-3c/mailing';
import {extrairChamadaConectada} from '../../supabase/functions/_shared/discador-chamada';
const agora=Date.parse('2026-12-17T16:00:00Z');
const evento=()=>({'call-was-connected':{agent:{id:192731},campaignId:272316,call:{id:'chamada-1',connected_time:'2026-12-17T16:00:00Z'},mailing:{phone:'5562981234567',identifier:'70112771459'}}});
describe('Mailing UME/Odres',()=>{
 it('envia telefone oficial e CPF sem inventar valores de proposta',()=>expect(contatosMailing([{cpf:'70112771459',nome:'Cliente',carteira:'201845262',telefones:['62981234567']}])).toEqual([{phone:'5562981234567',identifier:'70112771459',data:{nome:'Cliente',credor:'UME'}}]));
 it('usa um telefone por CPF e deduplica por sufixo no lote',()=>expect(contatosMailing([{cpf:'70112771459',nome:'A',carteira:'201845262',telefones:['62981234567','62982222222']},{cpf:'00092727123',nome:'B',carteira:'217490215',telefones:['6281234567']}])).toHaveLength(1));
 it('exclui CPF proibido, outra carteira e telefone incompleto',()=>expect(contatosMailing([{cpf:'01694121720',nome:'A',carteira:'201845262',telefones:['62981234567']},{cpf:'70112771459',nome:'B',carteira:'outra',telefones:['62981234567']},{cpf:'00092727123',nome:'C',carteira:'217490215',telefones:['123']}])).toEqual([]));
 it('lista somente destinos existentes da campanha solicitada',()=>expect(listasSeguras([{id:2,lists:{active:[{id:3,name:'Válida'},{id:4,name:'Excluída',deleted_at:'2026-01-01'}]}},{id:5,lists:{active:[{id:6,name:'Outra'}]}}],2)).toEqual([{id:3,nome:'Válida'}]));
 it('falha fechada em catálogo inesperado',()=>expect(()=>listasSeguras({},2)).toThrow());
 it('conta importados e filtros sem confundir filtro com falha',()=>expect(resultadoMailing({imported:{quantity:2},filtered:{quantity:1}},3)).toEqual({importados:2,filtrados:1}));
 it('não continua após aceite parcial ou inconclusivo',()=>expect(()=>resultadoMailing({imported:{quantity:1},filtered:{quantity:0}},3)).toThrow('não confirmou'));
});
describe('Evento de chamada',()=>{
 it('usa ID do agente, campanha, CPF e telefone explícitos',()=>expect(extrairChamadaConectada(evento(),agora)).toMatchObject({agent:192731,campaign:272316,cpf:'70112771459',phone:'5562981234567'}));
 it('não trata atendimento do cliente sem agente como conexão',()=>expect(extrairChamadaConectada({'call-was-answered':evento()['call-was-connected']},agora)).toBeNull());
 it('não usa nome/ramal como ID do agente',()=>{const e=evento();(e['call-was-connected'].agent as any)={name:'Operador',extension:1008};expect(extrairChamadaConectada(e,agora)).toBeNull();});
 it('não adivinha CPF ausente no mailing',()=>{const e=evento();e['call-was-connected'].mailing.identifier='';expect(extrairChamadaConectada(e,agora)).toBeNull();});
 it('não abre ficha para replay antigo',()=>expect(extrairChamadaConectada(evento(),agora+91_000)).toBeNull());
 it('não transforma evento sem hora em nova chamada',()=>{const e=evento();delete (e['call-was-connected'].call as any).connected_time;expect(extrairChamadaConectada(e,agora)).toBeNull();});
 it('não abre ficha do CPF totalmente bloqueado',()=>{const e=evento();e['call-was-connected'].mailing.identifier='01694121720';expect(extrairChamadaConectada(e,agora)).toBeNull();});
});