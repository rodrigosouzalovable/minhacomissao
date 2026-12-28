import { assert, assertEquals, assertFalse } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { ehPerguntaDesbloqueio, ehRelatoBloqueioAparelho, respostaRelatoBloqueio, ehRecusaProposta, ofereceuCondicaoMaxima, ehRespostaCurtaNeutra } from './iago-recusa-desbloqueio.ts';
Deno.test('desbloqueio', () => { assert(ehPerguntaDesbloqueio('quando desbloqueia meu celular?')); assert(ehPerguntaDesbloqueio('meu aparelho ta bloqueado')); assertFalse(ehPerguntaDesbloqueio('quero pagar')); });
Deno.test('recusa', () => { assert(ehRecusaProposta('nunca vou aceitar pagar esse valor')); assert(ehRecusaProposta('o celular não vale esse valor')); assertFalse(ehRecusaProposta('quero fechar em 18x')); });
Deno.test('teto', () => { assert(ofereceuCondicaoMaxima('O máximo que consigo é em 10x de 228,61')); assertFalse(ofereceuCondicaoMaxima('O máximo que consigo é em 18x de 228,61')); assertFalse(ofereceuCondicaoMaxima('opções 3x, 6x')); });
Deno.test('curta', () => { assert(ehRespostaCurtaNeutra('Ok')); assert(ehRespostaCurtaNeutra('Aguardando')); assertFalse(ehRespostaCurtaNeutra('quero o pix')); });

const relatoPrint = 'O celular simplesmente voltou para a tela inicial de configuração, como se tivesse acabado de ligar pela primeira vez. Ele só vai até a parte de conectar ao Wi-Fi e não passa disso. Já faz um tempo que ele está assim, sem funcionar, e por isso não consegui realizar o pagamento. Não tem como eu pagar por um aparelho que está parado e que não consigo nem utilizar.';
Deno.test('reconhece o relato completo do print sem exigir a palavra bloqueado', () => {
  assert(ehRelatoBloqueioAparelho(relatoPrint));
});
for (const texto of ['Voltou à tela principal, só consigo conectar no wifi e não avança.', 'A configuração inicial só permite Wi Fi, não consigo usar o celular.']) {
  Deno.test(`reconhece sintomas combinados: ${texto}`, () => assert(ehRelatoBloqueioAparelho(texto)));
}
for (const texto of ['Meu Wi-Fi caiu', 'O celular voltou para a tela inicial', 'Meu celular quebrou e não funciona', 'Não consigo pagar, estou sem Wi-Fi', 'Na tela inicial só conecta ao Wi-Fi, mas não está bloqueado', 'Na tela inicial só conecta ao Wi-Fi, mas funciona normalmente']) {
  Deno.test(`não diagnostica defeito ou menção isolada: ${texto}`, () => assertFalse(ehRelatoBloqueioAparelho(texto)));
}
Deno.test('orientação somente Odres, nunca confirma bloqueio pelo sintoma', () => {
  const resposta = respostaRelatoBloqueio(relatoPrint, 'Odres Cred');
  assert(resposta?.includes('pode estar'));
  assert(resposta?.includes('pagamento e aguardar a confirmação'));
  assert(resposta?.includes('Wi-Fi e com o chip inserido'));
  for (const credor of ['UME', 'Novo Mundo', '', 'Aiva']) assertEquals(respostaRelatoBloqueio(relatoPrint, credor), null);
  assertEquals(respostaRelatoBloqueio('Wi-Fi caiu', 'Odres Cred'), null);
});
Deno.test('após encerramento, orientação não retoma data nem presume aceite', () => {
  const resposta = respostaRelatoBloqueio(relatoPrint, 'Odres Cred')!;
  assertFalse(/qual data|qual dia|confirma|vou formalizar|vou emitir/i.test(resposta.replace('confirmação', '')));
});
