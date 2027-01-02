import { assert, assertEquals, assertStringIncludes } from 'jsr:@std/assert';
import { conduzirNegociacao } from './negociacao-condicao.ts';
import { aceiteNegociacao } from './negociacao-data.ts';
import { escolhaDiretaNegociacao } from './escolha-direta.ts';
import { credorDasMensagensEnviadas } from '../_shared/iago.ts';
import { respostaDesbloqueioCredor } from '../_shared/iago-recusa-desbloqueio.ts';
import { confirmacaoAindaAtual } from '../_shared/iago-confirmacao-atual.ts';
const args = { hoje: '2027-01-02', escolha: '8x', etapa: 'entrada_fora_prazo', pendente: null,
  credor: 'Odres Cred', anterior: null, principal: 784.55, termosEnviados: null };
const pergunta = 'Só desbloqueia o celular quando pagar?';
Deno.test('Simone aceita dia 12 com pode ser, recebe resumo completo e depois fecha', () => {
  assert(aceiteNegociacao('Pode ser'));
  assert(escolhaDiretaNegociacao(['Pode ser'], '8x', args.hoje, false));
  const resumo = conduzirNegociacao({ ...args, textos: ['Pode ser', pergunta] });
  assertEquals(resumo.decisao.acao, 'confirmar');
  assertEquals(resumo.termos?.data, '2027-01-12');
  assertStringIncludes(resumo.decisao.mensagem, '8 parcelas mensais');
  assertStringIncludes(resumo.decisao.mensagem, '12/01/2027');
  assertStringIncludes(resumo.decisao.mensagem, 'duas horas');
  assertStringIncludes(resumo.decisao.mensagem, 'Confirma');
  const final = conduzirNegociacao({ ...args, textos: ['Pode ser', pergunta], etapa: 'confirmar_entrada', pendente: resumo.termos!.data, anterior: resumo.termos!.data, termosEnviados: resumo.termos });
  assertEquals(final.decisao.acao, 'fechar');
  assertEquals(final.termos?.data, '2027-01-12');
  assertStringIncludes(final.decisao.mensagem, 'duas horas');
});
Deno.test('dúvida isolada mantém dia 12, exige confirmação e não assume aceite', () => {
  const resumo = conduzirNegociacao({ ...args, textos: ['Pode ser'] });
  const resposta = conduzirNegociacao({ ...args, textos: [pergunta], etapa: 'confirmar_entrada', pendente: resumo.termos!.data, anterior: resumo.termos!.data, termosEnviados: resumo.termos });
  assertEquals(resposta.decisao.acao, 'confirmar');
  assertEquals(resposta.termos?.data, '2027-01-12');
  assertStringIncludes(resposta.decisao.mensagem, 'duas horas');
  assertEquals(conduzirNegociacao({ ...args, textos: [pergunta], etapa: 'aguardando_data' }).decisao.acao, 'responder');
});
Deno.test('condições e alterações não autorizam fechamento', () => {
  const resumo = conduzirNegociacao({ ...args, textos: ['Pode ser'] });
  for (const texto of ['Pode ser, mas só se desbloquear antes', 'Não', 'Dia 15', 'Só desbloqueia o celular quando pagar? Mas quero mudar o valor']) {
    const r = conduzirNegociacao({ ...args, textos: [texto], etapa: 'confirmar_entrada', pendente: resumo.termos!.data, termosEnviados: resumo.termos });
    assert(r.decisao.acao !== 'fechar', texto);
  }
});
Deno.test('benefício de duas horas é exclusivo de Odres Cred', () => {
  assertStringIncludes(respostaDesbloqueioCredor('Odres Cred'), 'PIX');
  for (const credor of ['UME', 'Novo Mundo', '', 'Aiva']) assert(!respostaDesbloqueioCredor(credor).includes('duas horas'));
});
Deno.test('template identifica credor mesmo com texto abreviado, sem usar cliente ou IAGO', () => {
  assertEquals(credorDasMensagensEnviadas([{ direcao: 'saida', template_nome: 'odres_notificacao_desbloqueio_pix_4', conteudo: 'Olá Simone' }]), 'Odres Cred');
  assertEquals(credorDasMensagensEnviadas([{ direcao: 'saida', template_nome: 'ume_notificacao_liberacao_credito_pix_1', conteudo: 'Olá' }]), 'UME');
  assertEquals(credorDasMensagensEnviadas([{ direcao: 'entrada', template_nome: 'odres_x', conteudo: 'ODRES CRED' }]), '');
  assertEquals(credorDasMensagensEnviadas([{ direcao: 'saida', conteudo: 'Odres Cred' }]), '');
  assertEquals(credorDasMensagensEnviadas([{ direcao: 'saida', template_nome: 'odres_x', conteudo: 'UME e Odres Cred' }]), '');
});
Deno.test('pergunta factual posterior preserva aceite mas condição ou humano bloqueiam', () => {
  const aceite = { id: '1', direcao: 'entrada', conteudo: 'Pode ser', criado_em: '2027-01-02T14:09:00Z' };
  const nova = { id: '2', direcao: 'entrada', conteudo: pergunta, criado_em: '2027-01-02T14:12:00Z' };
  assertEquals(confirmacaoAindaAtual([aceite, nova], '1'), true);
  assertEquals(confirmacaoAindaAtual([aceite, { ...nova, conteudo: pergunta + ' Mas só pago se liberar antes' }], '1'), false);
  assertEquals(confirmacaoAindaAtual([aceite, { ...nova, direcao: 'saida', origem_envio: 'humano' }], '1'), false);
});
