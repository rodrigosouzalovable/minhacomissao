import { assertEquals } from 'jsr:@std/assert';
import { esperaHumanaProtegida, registrarEsperaHumana } from './iago-espera-humana.ts';
import { assumirPlantaoPadrao } from './iago-plantao-noturno.ts';

Deno.test('espera antiga sem marcador permanece silenciosa', () => {
  assertEquals(esperaHumanaProtegida({ aguardando_humano: true, contexto: {} }), true);
});
Deno.test('conferência continua protegida mesmo com flag de espera apagada', () => {
  assertEquals(esperaHumanaProtegida({ aguardando_humano: false, contexto: { conferencia_humana_pendente: true } }), true);
  assertEquals(esperaHumanaProtegida({ etapa: 'identidade_nao_confirmada' }), true);
});
Deno.test('liberação humana completa permite atendimento normal', () => {
  assertEquals(esperaHumanaProtegida({ etapa: 'proposta', aguardando_humano: false,
    contexto: { conferencia_humana_pendente: false, transferencia_humana_definitiva: false } }), false);
});
Deno.test('transferência antiga comprovada do botão continua recuperável', () => {
  assertEquals(esperaHumanaProtegida({ aguardando_humano: true,
    contexto: { transferencia_humana_definitiva: true, ultimo_motivo: 'Cliente solicitou falar com atendente' } }), false);
});
Deno.test('dúvida não é liberada pelo motivo antigo do botão', () => {
  assertEquals(esperaHumanaProtegida({ aguardando_humano: true,
    contexto: { conferencia_humana_pendente: true, ultimo_motivo: 'Cliente solicitou falar com atendente' } }), true);
});
Deno.test('grava silêncio antes do rodízio e preserva entradas e contexto atual', async () => {
  const contexto = { entradas_processadas: ['anterior'], processando_entrada_id: 'nova', data_pagamento: '2026-12-19' };
  let gravado: any;
  const query: any = { select: () => query, eq: () => query,
    single: async () => ({ data: { contexto }, error: null }),
    update: (v: unknown) => { gravado = v; return query; },
    then: (resolve: any) => Promise.resolve({ error: null }).then(resolve) };
  const db = { from: () => query, enviar: () => { throw new Error('Não deve enviar ao cliente'); } };
  await registrarEsperaHumana(db, 'contato', 'identidade não confirmada', 'identidade_nao_confirmada');
  assertEquals(gravado.aguardando_humano, true);
  assertEquals(gravado.followup_em, null);
  assertEquals(gravado.followup_etapa, 3);
  assertEquals(gravado.contexto.entradas_processadas, ['anterior']);
  assertEquals(gravado.contexto.processando_entrada_id, 'nova');
  assertEquals(gravado.contexto.data_pagamento, '2026-12-19');
  assertEquals(esperaHumanaProtegida(gravado), true);
});
Deno.test('plantão não chama a atribuição de conversa pendente', async () => {
  const query: any = { select: () => query, eq: () => query,
    maybeSingle: async () => ({ data: { aguardando_humano: true, contexto: {} }, error: null }) };
  const db = { from: () => query, rpc: () => { throw new Error('Não pode retomar conferência'); } };
  assertEquals(await assumirPlantaoPadrao(db, 'contato', null), false);
});
Deno.test('novas entradas e varredura continuam bloqueadas após encaminhamento', () => {
  const estado = { etapa: 'aguardando_humano', aguardando_humano: true,
    contexto: { conferencia_humana_pendente: true, transferencia_humana_definitiva: true } };
  for (const entrada of ['Oi', 'Quero o boleto', 'Áudio transcrito', 'FALAR COM ATENDENTE']) {
    assertEquals(esperaHumanaProtegida({ ...estado, contexto: { ...estado.contexto, nova_entrada: entrada } }), true);
  }
});
Deno.test('erro de gravação nunca é tratado como encaminhamento concluído', async () => {
  const falha = new Error('gravação recusada');
  const query: any = { select: () => query, eq: () => query,
    single: async () => ({ data: { contexto: {} }, error: null }), update: () => query,
    then: (resolve: any) => Promise.resolve({ error: falha }).then(resolve) };
  let erro: unknown;
  try { await registrarEsperaHumana({ from: () => query }, 'contato', 'conferência'); } catch (e) { erro = e; }
  assertEquals(erro, falha);
});