import { assert, assertEquals, assertStringIncludes } from 'jsr:@std/assert';
import { propostaAtualIago, conduzirNegociacao, termosEntregues, type TermosNegociacao } from './negociacao-condicao.ts';
import { decidirNegociacaoData, dataClienteNaNegociacao, lembretePendencia } from './negociacao-data.ts';
import { extrairPropostaDoTexto } from '../_shared/proposta-previa.ts';
import { planoAcordoIago } from '../_shared/iago-acordo-auto.ts';
import { escolhaPorNumeroDaProposta } from '../_shared/escolha-numero.ts';
const H = '2026-12-21';
Deno.test('oferta antiga completa cinco opções válidas, não somente 4 e 7', () => {
  const anterior = extrairPropostaDoTexto('À vista R$ 2.565,36 ou 4x de R$ 705,47 ou 7x de R$ 403,13 ou 11x de R$ 256,54 ou 14x de R$ 201,56 ou 18x de R$ 156,77')!;
  const atual = propostaAtualIago(anterior, H)!;
  assertEquals(atual.parcelas.map(o => o.quantidade), [2,4,6,8,10]);
  assertEquals(atual.valorAvistaNumero, 2565.36);
  assert(!atual.texto.includes('última de'));
});
Deno.test('oferta incompatível só atualiza com principal oficial', () => {
  const anterior = extrairPropostaDoTexto('À vista R$ 1.000,00 ou 4x de R$ 500,00')!;
  assertEquals(propostaAtualIago(anterior, H), null);
  const atual = propostaAtualIago(anterior, H, 2565)!;
  assertEquals(atual.valorAvistaNumero, 2565);
  assertEquals(atual.parcelas.map(o => o.quantidade), [2,4,6,8,10]);
  assertEquals(atual.parcelas.at(-1)?.valorNumero, 282.15);
});
const conduzir = (textos: string[], termosEnviados: TermosNegociacao | null = null, escolha = '10x', anterior: string | null = null) => conduzirNegociacao({ textos, hoje: H, escolha, etapa: termosEnviados ? 'confirmar_entrada' : 'aguardando_data', pendente: termosEnviados?.data || null, credor: 'Odres Cred', anterior, principal: 1000, termosEnviados });

Deno.test('pergunta e retomada não anunciam prazo interno', () => {
  assertEquals(decidirNegociacaoData(['10x'], H, '10x', 'proposta', null, 'UME').mensagem, 'Em qual data você consegue pagar a primeira parcela?');
  const retomada = lembretePendencia('aguardando_data', '10x', null, H);
  assert(!/31\/12|dez dias|prazo|até/i.test(retomada));
});
Deno.test('D+10 é aceito sem anunciar teto e D+11 explica o limite', () => {
  const dentro = conduzir(['31/12/2026']);
  assertEquals(dentro.decisao.acao, 'confirmar');
  assert(!/prazo|máximo|dez dias/.test(dentro.decisao.mensagem));
  const fora = conduzir(['01/01/2027']);
  assertEquals(fora.decisao.acao, 'limite');
  assertStringIncludes(fora.decisao.mensagem, 'dez dias');
  assertStringIncludes(fora.decisao.mensagem, '31/12/2026');
});
Deno.test('data passada e ambígua não anunciam máximo nem fecham', () => {
  for (const t of ['20/12/2026', 'quinto dia útil']) {
    const r = conduzir([t]);
    assertEquals(r.decisao.acao, 'perguntar');
    assert(!/31\/12|dez dias|máximo/.test(r.decisao.mensagem));
  }
});
Deno.test('hoje para liberar usa escolha anterior, resumo completo e confirmação única', () => {
  const primeira = conduzir(['Hoje para liberar']);
  assertEquals(primeira.decisao.acao, 'confirmar');
  assertStringIncludes(primeira.decisao.mensagem, '10 parcelas mensais de R$ 110,00');
  assertStringIncludes(primeira.decisao.mensagem, '1.100,00');
  assertEquals(primeira.termos?.data, H);
  const segunda = conduzir(['Sim'], primeira.termos);
  assertEquals(segunda.decisao.acao, 'fechar');
  assertEquals(segunda.termos, primeira.termos);
});
Deno.test('aceite hoje após resumo completo não exige confirmação repetida', () => {
  const resumo = conduzir(['hoje']);
  assertEquals(conduzir(['Hoje para liberar'], resumo.termos).decisao.acao, 'fechar');
  assertEquals(conduzir(['Pode mandar o PIX'], resumo.termos).decisao.acao, 'fechar');
});
Deno.test('oferta antiga 18x → 10x conserva hoje e não fecha usando Sim de 18x', () => {
  const previa = extrairPropostaDoTexto('À vista por R$ 1.000,00 ou 4x de R$ 275,00 ou 7x de R$ 157,14 ou 11x de R$ 100,00 ou 14x de R$ 78,57 ou 18x de R$ 61,11')!;
  const atual = propostaAtualIago(previa, H)!;
  assert(atual.parcelas.some(o => o.quantidade === 10 && o.valorNumero === 110));
  assert(atual.parcelas.every(o => o.quantidade <= 10));
  assert(!/11x|14x|18x/.test(atual.texto));
  assertEquals(escolhaPorNumeroDaProposta('10x', [4, 7, 11, 14, 18], { novaNegociacao: true }), { tipo: 'escolha', parcelas: 10 });
  const data = dataClienteNaNegociacao([
    { direcao: 'entrada', conteudo: 'Hoje para liberar', criado_em: H+'T21:36:00Z' },
    { direcao: 'saida', origem_envio: 'iago', conteudo: 'Agora somente até 10x', criado_em: H+'T21:39:00Z' },
    { direcao: 'entrada', conteudo: '10x', criado_em: H+'T21:40:00Z' },
  ], H);
  assertEquals(data, H);
  const antiga: TermosNegociacao = { escolha: '18x', data: H, total: 1100, valores: [61.11] };
  const nova = conduzir(['10x'], antiga, '10x', data);
  assertEquals(nova.decisao.acao, 'confirmar');
  assertEquals(nova.termos?.data, H);
  assertEquals(conduzir(['Sim'], nova.termos).decisao.acao, 'fechar');
  assertEquals(planoAcordoIago('18x', 1000, H, H), { ok: false, motivo: 'parcelas_acima_10' });
});
Deno.test('mudança de quantidade, valor ou data invalida confirmação anterior', () => {
  const original = conduzir(['hoje']).termos!;
  assertEquals(conduzir(['Sim'], { ...original, total: 900 }).decisao.acao, 'confirmar');
  assertEquals(conduzir(['Sim'], { ...original, escolha: '7x' }).decisao.acao, 'confirmar');
  assertEquals(conduzir(['Amanhã'], original).decisao.acao, 'confirmar');
  assertEquals(conduzir(['Sim, mas só se diminuir a parcela'], original).decisao.acao, 'confirmar');
  assertEquals(conduzir(['Sim']).decisao.acao, 'perguntar');
});
Deno.test('falta de principal, divergência ou parcela mínima não autoriza fechamento', () => {
  assertEquals(propostaAtualIago(extrairPropostaDoTexto('À vista R$ 1.000,00 ou 10x de R$ 120,00'), H), null);
  assertEquals(propostaAtualIago(extrairPropostaDoTexto('10x de R$ 110,00'), H), null);
  for (const principal of [0, 500]) {
    const r = conduzirNegociacao({ textos: ['Hoje para liberar'], hoje: H, escolha: '10x', etapa: 'aguardando_data', pendente: null, credor: 'UME', anterior: null, principal, termosEnviados: null });
    assertEquals(r.decisao.acao, 'conferir');
  }
});
Deno.test('parcelas com centavos residuais mostram última e total corretos', () => {
  const r = conduzirNegociacao({ textos: ['Hoje para liberar'], hoje: H, escolha: '10x', etapa: 'aguardando_data', pendente: null, credor: 'UME', anterior: null, principal: 1001.01, termosEnviados: null });
  assertStringIncludes(r.decisao.mensagem, 'última de');
  assertEquals(Math.round(r.termos!.valores.reduce((a,b) => a+b, 0)*100)/100, r.termos!.total);
});
Deno.test('sequência chama fechamento uma única vez somente após resumo e aceite', async () => {
  let chamadas = 0;
  let termos: TermosNegociacao | null = null;
  for (const texto of ['Hoje para liberar', 'Sim']) {
    const r = conduzir([texto], termos);
    if (r.decisao.acao === 'fechar') { await Promise.resolve(); chamadas++; }
    else termos = r.termos; // simula confirmação de entrega do resumo, não a API real
  }
  assertEquals(chamadas, 1);
});

Deno.test('somente resumo entregue na negociação atual autoriza o aceite', () => {
  const termos = conduzir(['hoje']).termos!;
  const resumo = conduzir(['hoje']).decisao.mensagem;
  const saida = { direcao: 'saida', origem_envio: 'iago', conteudo: resumo, criado_em: H+'T21:36:00Z' };
  assertEquals(termosEntregues([], resumo, termos, H), null);
  assertEquals(termosEntregues([saida], resumo, termos, H), termos);
  assertEquals(termosEntregues([saida, { ...saida, origem_envio: 'humano', conteudo: 'Eu assumo' }], resumo, termos, H), null);
  assertEquals(termosEntregues([saida, { ...saida, template_nome: 'nova_campanha', conteudo: 'Oferta' }], resumo, termos, H), null);
  assertEquals(termosEntregues([{ ...saida, criado_em: '2026-12-20T21:36:00Z' }], resumo, termos, H), null);
});
