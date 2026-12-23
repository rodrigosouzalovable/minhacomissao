import { assertEquals, assertStringIncludes } from 'jsr:@std/assert';
import { detectarEscolha } from '../_shared/iago.ts';
import { ehPerguntaDesbloqueio } from '../_shared/iago-recusa-desbloqueio.ts';
import { conduzirNegociacao, orientarDesbloqueioNegociacao, termosEntregues, type TermosNegociacao } from './negociacao-condicao.ts';
import { dataClienteNaNegociacao, decidirNegociacaoData, correcaoPagamentoVista } from './negociacao-data.ts';
const H = '2026-12-22';
const conduzir = (textos: string[], termosEnviados: TermosNegociacao | null = null, anterior: string | null = null) => conduzirNegociacao({
  textos, hoje: H, escolha: 'à vista', etapa: termosEnviados ? 'confirmar_entrada' : 'aguardando_data',
  pendente: termosEnviados?.data || null, credor: 'Odres Cred', anterior, principal: 198, termosEnviados,
});
Deno.test('à vista reconhece pagamento de todo o valor da Tamires', () => {
  for (const texto of ['A vista', 'Quero pagar a vista', 'Quero pagar todo o valor hoje', 'Se eu quero pagar todo o valor hoje', 'quero pagar o valor total']) {
    assertEquals(detectarEscolha(texto), 'à vista');
  }
});
Deno.test('à vista sem data não presume hoje', () => {
  assertEquals(conduzir(['Quero pagar à vista']).decisao.acao, 'perguntar');
  assertEquals(conduzir(['Quero pagar à vista']).termos, null);
});
Deno.test('à vista hoje gera um único valor sem juros de parcelamento', () => {
  const r = conduzir(['Quero pagar à vista hoje']);
  assertEquals(r.decisao.acao, 'confirmar');
  assertEquals(r.termos, { escolha: 'à vista', data: H, total: 198, valores: [198] });
});
Deno.test('Tamires: dúvida com escolha à vista responde sem operação financeira', () => {
  const r = conduzir(['A vista', 'O desbloqueio é feito após o pagamento?']);
  assertEquals(r.decisao.acao, 'responder');
  assertEquals(r.termos, null);
});
Deno.test('Tamires: pagando agora vcs já liberam não confirma nem define data', () => {
  const texto = 'Eu pagando agora vcs já liberam o celular ?';
  assertEquals(ehPerguntaDesbloqueio(texto), true);
  assertStringIncludes(orientarDesbloqueioNegociacao([texto])!, 'após a confirmação do pagamento');
  assertEquals(conduzir([texto]).decisao.acao, 'responder');
  assertEquals(decidirNegociacaoData([texto], H, 'à vista', 'aguardando_data', null, 'Odres Cred').data, null);
});
Deno.test('pergunta de desbloqueio com hoje e sim não autoriza fechamento', () => {
  const termos = conduzir(['hoje']).termos!;
  assertEquals(conduzir(['Sim, se eu pagar hoje vocês liberam o celular?'], termos).decisao.acao, 'responder');
  const historico = [{ direcao: 'entrada', conteudo: 'Se eu pagar hoje vocês liberam o celular?', criado_em: H+'T20:00:00Z' }];
  assertEquals(dataClienteNaNegociacao(historico, H), null);
});
Deno.test('Tamires: hoje e reclamação sobre parcelas mantém pagamento único', () => {
  const textos = ['Hoje', 'Mas pq parcela', 'Se eu quero pagar todo o valor hoje'];
  assertEquals(correcaoPagamentoVista(textos, 'à vista'), true);
  const r = conduzir(textos);
  assertEquals(r.decisao.acao, 'confirmar');
  assertEquals(r.termos?.valores, [198]);
  assertEquals(r.termos?.data, H);
});
Deno.test('pergunta sobre parcelas mantém data após saída intermediária do IAGO', () => {
  const anterior = dataClienteNaNegociacao([
    { direcao: 'entrada', conteudo: 'Hoje', criado_em: H+'T20:00:00Z' },
    { direcao: 'saida', origem_envio: 'iago', conteudo: 'Qual opção?', criado_em: H+'T20:01:00Z' },
    { direcao: 'entrada', conteudo: 'Mas pq parcela', criado_em: H+'T20:02:00Z' },
  ], H);
  assertEquals(anterior, H);
  assertEquals(conduzir(['Mas pq parcela'], null, anterior).decisao.acao, 'confirmar');
});
Deno.test('valor ofertado sozinho não autoriza fechar sem resumo entregue', () => {
  assertEquals(conduzir(['Hoje', 'Quero pagar todo o valor hoje']).decisao.acao, 'confirmar');
  assertEquals(termosEntregues([], 'Oferta R$198', conduzir(['hoje']).termos, H), null);
});
Deno.test('resumo entregue e aceite válido levam a uma única operação', async () => {
  const resumo = conduzir(['Hoje', 'Mas pq parcela', 'Se eu quero pagar todo o valor hoje']);
  const entregues = termosEntregues([{ direcao: 'saida', origem_envio: 'iago', conteudo: resumo.decisao.mensagem, criado_em: H+'T20:03:00Z' }], resumo.decisao.mensagem, resumo.termos, H);
  assertEquals(conduzir(['Sim'], entregues).decisao.acao, 'fechar');
  assertEquals(conduzir(['Quero pagar todo o valor hoje'], entregues).decisao.acao, 'fechar');
  let chamadas = 0;
  for (const r of [resumo, conduzir(['Sim'], entregues)]) if (r.decisao.acao === 'fechar') { await Promise.resolve(); chamadas++; }
  assertEquals(chamadas, 1);
});
Deno.test('recusa e pagamento alegado não autorizam novo acordo', () => {
  const termos = conduzir(['hoje']).termos!;
  for (const texto of ['Não quero pagar', 'Não consigo', 'Já paguei ontem', 'Sim, mas só se baixar o valor']) {
    assertEquals(conduzir([texto], termos).decisao.acao === 'fechar', false);
  }
});
Deno.test('hoje do dia anterior não vira autorização para nova data', () => {
  const anterior = dataClienteNaNegociacao([{ direcao: 'entrada', conteudo: 'Hoje', criado_em: H+'T20:00:00Z' }], '2026-12-23');
  assertEquals(anterior, null);
  assertEquals(conduzirNegociacao({ textos: ['Quero pagar à vista'], hoje: '2026-12-23', escolha: 'à vista', etapa: 'aguardando_data', pendente: null, credor: 'Odres Cred', anterior, principal: 198, termosEnviados: null }).decisao.acao, 'perguntar');
});

Deno.test('declaração de pagamento para desbloquear mantém data e pede resumo', () => {
  const r = conduzir(['consigo pagar hoje mesmo pra desbloquear o aparelho ok']);
  assertEquals(r.decisao.acao, 'confirmar');
  assertEquals(r.termos?.data, H);
});
Deno.test('aceite explícito dos termos junto a dúvida não pede confirmação outra vez', () => {
  const termos = conduzir(['hoje']).termos!;
  assertEquals(conduzir(['Sim confirmo e desbloqueio em quanto tempo'], termos).decisao.acao, 'fechar');
});
