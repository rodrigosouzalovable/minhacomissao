import { assert, assertFalse } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { finalizaNegociacaoHumana } from './negociacao-humana.ts';
Deno.test('boleto PDF do atendente finaliza', () => assert(finalizaNegociacaoHumana({ tipo_conteudo: 'document', conteudo: 'REJANE AYRES DA SILVA.pdf' })));
Deno.test('PIX copia e cola finaliza', () => assert(finalizaNegociacaoHumana({ tipo_conteudo: 'text', conteudo: '00020126580014br.gov.bcb.pix0136abc' })));
Deno.test('conversa comum não finaliza', () => assertFalse(finalizaNegociacaoHumana({ tipo_conteudo: 'text', conteudo: 'Bom dia, tudo bem?' })));
