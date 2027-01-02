import { assertEquals } from 'jsr:@std/assert';
import { confirmacaoAindaAtual, perguntaAgendaSemAlteracao } from './iago-confirmacao-atual.ts';
const sim = { id: 'sim', direcao: 'entrada', conteudo: 'Sim', criado_em: '2027-01-02T11:46:52Z' };
const depois = (conteudo: string) => ({ id: 'nova', direcao: 'entrada', conteudo, criado_em: '2027-01-02T11:47:08Z' });
Deno.test('pergunta do Diogenes não invalida o sim atual', () => {
  assertEquals(confirmacaoAindaAtual([depois('As parcelas vão ser sempre na mesma data né ?'), sim], 'sim'), true);
});
Deno.test('nova recusa, condição, data ou escolha impedem formalização antiga', () => {
  for (const t of ['Não', 'Sim, mas só se liberar antes', 'Dia 10', 'Quero 6x', 'As parcelas vão ser no mesmo dia? Mas quero mudar o valor', 'Paguei', '?']) {
    assertEquals(confirmacaoAindaAtual([depois(t), sim], 'sim'), false, t);
  }
});
Deno.test('intervenção humana e consulta incompleta bloqueiam fechamento', () => {
  assertEquals(confirmacaoAindaAtual([{ ...depois('Assumi'), direcao: 'saida', origem_envio: 'humano' }, sim], 'sim'), false);
  assertEquals(confirmacaoAindaAtual([depois('As parcelas são no mesmo dia?')], 'sim'), false);
  assertEquals(confirmacaoAindaAtual([sim], 'sim'), true);
});
Deno.test('pergunta isolada não vira consentimento financeiro', () => {
  assertEquals(perguntaAgendaSemAlteracao('As parcelas vão ser sempre na mesma data né ?'), true);
  assertEquals(perguntaAgendaSemAlteracao('Posso pagar amanhã?'), false);
});