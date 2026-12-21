import { assert, assertFalse } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { ehPerguntaDesbloqueio, ehRecusaProposta, ofereceuCondicaoMaxima, ehRespostaCurtaNeutra } from './iago-recusa-desbloqueio.ts';
Deno.test('desbloqueio', () => { assert(ehPerguntaDesbloqueio('quando desbloqueia meu celular?')); assert(ehPerguntaDesbloqueio('meu aparelho ta bloqueado')); assertFalse(ehPerguntaDesbloqueio('quero pagar')); });
Deno.test('recusa', () => { assert(ehRecusaProposta('nunca vou aceitar pagar esse valor')); assert(ehRecusaProposta('o celular não vale esse valor')); assertFalse(ehRecusaProposta('quero fechar em 18x')); });
Deno.test('teto', () => { assert(ofereceuCondicaoMaxima('O máximo que consigo é em 10x de 228,61')); assertFalse(ofereceuCondicaoMaxima('O máximo que consigo é em 18x de 228,61')); assertFalse(ofereceuCondicaoMaxima('opções 3x, 6x')); });
Deno.test('curta', () => { assert(ehRespostaCurtaNeutra('Ok')); assert(ehRespostaCurtaNeutra('Aguardando')); assertFalse(ehRespostaCurtaNeutra('quero o pix')); });
