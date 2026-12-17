import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { ehOptOut, ehPedidoBloqueioContato } from '../_shared/iago.ts';
import { decidirNegociacaoData, fecharNegociacaoAutorizada } from './negociacao-data.ts';

for (const texto of [
  'consigo pagar hoje mesmo pra desbloquear o aparelho ok',
  'gostaria de negociar o desbloqueio do celular',
  'Como faço para desbloquear meu número?',
  'desbloqueie meu contato',
  'gostaria de pagar a primeira parcela agora',
  '11 xde 105', 'dia 19', '19/12/2026',
]) Deno.test(`não bloqueia negociação: ${texto}`, () => {
  assertEquals(ehOptOut(texto), false);
  assertEquals(ehPedidoBloqueioContato(texto), false);
});

for (const texto of [
  'Bloquear contato', 'bloquear meu número', 'me bloqueia',
  'Não quero mais receber mensagens', 'não quero receber',
  'Sair da lista', 'descadastrar', 'para de me mandar',
  'pare de me enviar mensagens', 'remover meu número',
  'Quero desbloquear o aparelho, mas não quero mais receber mensagens',
]) Deno.test(`preserva opt-out real: ${texto}`, () => assertEquals(ehOptOut(texto), true));

Deno.test('Carlos: data exige resumo e só confirmação autoriza financeiro', async () => {
  const hoje = '2026-12-16';
  const inicial = decidirNegociacaoData(['consigo pagar hoje mesmo pra desbloquear o aparelho ok'], hoje, '11x', 'aguardando_data', null, 'Odres Cred');
  assertEquals(inicial.acao, 'confirmar');
  assertEquals(inicial.data, hoje);
  const data = decidirNegociacaoData(['gostaria de pagar a primeira parcela agora', 'dia 19', '19/12/2026'], hoje, '11x', 'aguardando_data', null, 'Odres Cred');
  assertEquals(data.acao, 'confirmar');
  assertEquals(data.data, '2026-12-19');
  const confirmado = decidirNegociacaoData(['Sim confirmo'], hoje, '11x', 'confirmar_entrada', data.data, 'Odres Cred');
  assertEquals(confirmado.acao, 'fechar');
  let chamadas = 0;
  const r = await fecharNegociacaoAutorizada(true, async () => {
    chamadas++;
    assertEquals(confirmado.data, '2026-12-19');
    return { ok: true, pixCode: 'PIX_SIMULADO' };
  });
  assertEquals(chamadas, 1);
  assertEquals(r.resultado?.pixCode, 'PIX_SIMULADO');
});