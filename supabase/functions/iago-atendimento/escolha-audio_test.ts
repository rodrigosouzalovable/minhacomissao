import { assertEquals, assertStringIncludes } from 'jsr:@std/assert';
import { detectarEscolha } from '../_shared/iago.ts';
import { parcelasPorExtenso } from '../_shared/escolha-extenso.ts';
import { escolhaPorNumeroDaProposta } from '../_shared/escolha-numero.ts';
import { escolhaComEvidencia } from './negociacao-data.ts';
import { conduzirNegociacao } from './negociacao-condicao.ts';
import { escolhaDiretaNegociacao } from './escolha-direta.ts';
import { propostaAindaAtual } from './proposta-atual.ts';
const H = '2027-01-02';
const audio = 'Moço, eu queria parcelar de seis vezes. Só que eu não queria que viesse para esse mês, só para o mês que vem. Parcelava e pagava direitinho.';
const conduzir = (textos: string[], escolha = '6x', extras: any = {}) => conduzirNegociacao({ textos, hoje: H, escolha,
  etapa: 'proposta', pendente: null, anterior: null, principal: 3092.30, termosEnviados: null, credor: 'Odres Cred', ...extras });
Deno.test('áudio da Karla mantém seis vezes e explica data fora do prazo sem transferir', () => {
  assertEquals(detectarEscolha(audio), '6x');
  assertEquals(escolhaComEvidencia('6x', [audio]), true);
  assertEquals(escolhaDiretaNegociacao([audio], '', H, false), true);
  const r = conduzir([audio]);
  assertEquals(r.decisao.acao, 'limite');
  assertEquals(r.termos, null);
  assertStringIncludes(r.decisao.mensagem, '12/01/2027');
});
Deno.test('seis vezes sem data pergunta diretamente a primeira parcela', () => {
  const t = 'Quero em seis vezes';
  assertEquals(detectarEscolha(t), '6x');
  assertEquals(conduzir([t]).decisao.mensagem, 'Em qual data você consegue pagar a primeira parcela?');
});
for (const [texto, n] of [['duas parcelas', 2], ['quatro vezes', 4], ['oito parcelas', 8], ['dez vezes', 10], ['dezoito vezes', 18]] as const) {
  Deno.test(`reconhece ${texto} sem contornar teto financeiro`, () => {
    assertEquals(detectarEscolha(texto), `${n}x`);
    if (n > 10) assertEquals(conduzir([texto, 'dia 7'], `${n}x`).decisao.acao, 'conferir');
  });
}
for (const texto of ['Não quero seis vezes', 'Talvez seis vezes', 'Se eu pagar em seis vezes', 'Quatro ou seis vezes', 'Seis vezes ou dez vezes', 'dia seis', 'Seis vezes se diminuir o valor']) {
  Deno.test(`não presume escolha por extenso: ${texto}`, () => assertEquals(parcelasPorExtenso(texto), null));
}
Deno.test('10 após opções passa à data e nova escolha exige resumo e aceite antes do fechamento', () => {
  assertEquals(escolhaPorNumeroDaProposta('10', [2,4,6,8,10], { novaNegociacao: true }), { tipo: 'escolha', parcelas: 10 });
  const texto = 'Quero parcelar em 10x';
  assertEquals(escolhaDiretaNegociacao([texto], '', H, false), true);
  assertEquals(conduzir([texto], '10x').decisao.acao, 'perguntar');
  const resumo = conduzir([texto, 'dia 7'], '10x');
  assertEquals(resumo.decisao.acao, 'confirmar');
  assertEquals(resumo.termos?.escolha, '10x');
  assertEquals(resumo.termos?.data, '2027-01-07');
  assertEquals(conduzir(['Sim'], '10x', { etapa: 'confirmar_entrada', pendente: resumo.termos?.data, termosEnviados: resumo.termos }).decisao.acao, 'fechar');
  assertEquals(conduzir(['Sim'], '10x').decisao.acao, 'perguntar');
});
Deno.test('datas sem escolha e mensagens automáticas não burlam o atendimento', () => {
  assertEquals(escolhaDiretaNegociacao(['Só mês que vem'], '6x', H, false), true);
  assertEquals(escolhaDiretaNegociacao(['Só mês que vem'], '', H, false), false);
  assertEquals(escolhaDiretaNegociacao(['dez vezes'], '', H, true), false);
  assertEquals(escolhaPorNumeroDaProposta('10', [10], { novaNegociacao: true, aguardandoData: true }).tipo, 'nenhuma');
});
const db = (data: any[], error: any = null) => {
  const q: any = { select: () => q, eq: () => q, order: () => q, limit: () => Promise.resolve({ data, error }) };
  return { from: () => q };
};
Deno.test('áudio novo durante digitação cancela a proposta pendente do botão', async () => {
  const contato = { instancia_id: 'instancia', telefone: '5585994044090' };
  assertEquals(await propostaAindaAtual(db([{ wa_message_id: 'audio' }]), contato, 'botao'), false);
  assertEquals(await propostaAindaAtual(db([{ wa_message_id: 'botao' }]), contato, 'botao'), true);
  assertEquals(await propostaAindaAtual(db([]), contato, 'botao'), false);
  let falhou = false;
  try { await propostaAindaAtual(db([], new Error('leitura inconclusiva')), contato, 'botao'); } catch { falhou = true; }
  assertEquals(falhou, true);
});