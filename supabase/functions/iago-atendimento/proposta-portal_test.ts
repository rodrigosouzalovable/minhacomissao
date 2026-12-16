import { assertEquals } from 'jsr:@std/assert';
import { lerPropostaPortalIago, vinculoPropostaPortal } from './proposta-portal.ts';
import { faixaPrefixoTelefone } from './telefone-prefixo.ts';

const ELOISE = 'Olá! Meu nome é Eloise, CPF 03294454996. Quero negociar meu débito com UME. Principal: R$ 849,00. Acréscimo de 10%: R$ 84,90. Total: R$ 933,90. 6 parcelas: R$ 155,65 cada. Primeiro pagamento: 22/12/2026. Gostaria de confirmar as condições e solicitar o boleto.';

Deno.test('proposta da Eloise traz CPF, UME, seis parcelas e vencimento', () => {
  assertEquals(lerPropostaPortalIago(ELOISE), {
    cpf: '03294454996', credor: 'UME', parcelas: 6, escolha: '6x', total: 933.9, vencimento: '2026-12-22',
  });
});

Deno.test('proposta à vista e Odres são reconhecidas sem confiar no valor', () => {
  const p = lerPropostaPortalIago('Olá! Meu nome é Ana, CPF 123.456.789-01. Quero negociar meu débito com Odres Cred. Principal: R$ 1.000,00. Total: R$ 900,00. À vista: R$ 900,00. Primeiro pagamento: 20/12/2026. Gostaria de confirmar as condições e solicitar o boleto.');
  assertEquals(p?.cpf, '12345678901');
  assertEquals(p?.credor, 'Odres Cred');
  assertEquals(p?.escolha, 'à vista');
  assertEquals(p?.total, 900);
  assertEquals(p?.vencimento, '2026-12-20');
});

Deno.test('texto livre ou proposta incompleta não autoriza fechamento', () => {
  assertEquals(lerPropostaPortalIago('Quero negociar meu débito com UME'), null);
  assertEquals(lerPropostaPortalIago(ELOISE.replace('Primeiro pagamento: 22/12/2026.', '')), null);
  assertEquals(lerPropostaPortalIago(ELOISE.replace('6 parcelas:', '19 parcelas:')), null);
  assertEquals(lerPropostaPortalIago(ELOISE.replace('22/12/2026', '31/02/2026')), null);
  assertEquals(lerPropostaPortalIago(ELOISE.replace('Total: R$ 933,90.', '')), null);
});

Deno.test('carteira oficial aceita telefone com ou sem nono dígito', () => {
  const proposta = lerPropostaPortalIago(ELOISE)!;
  const cliente = { carteira: '201845262', telefone: '5541996404069', telefones: ['5541996404069'] };
  assertEquals(vinculoPropostaPortal(proposta, cliente, '554196404069'), { ok: true, credor: 'UME', telefoneOficial: '5541996404069' });
  assertEquals(vinculoPropostaPortal(proposta, cliente, '5541996404069'), { ok: true, credor: 'UME', telefoneOficial: '5541996404069' });
});

Deno.test('telefone divergente, credor divergente e ausência da carteira bloqueiam', () => {
  const proposta = lerPropostaPortalIago(ELOISE)!;
  const cliente = { carteira: '201845262', telefone: '5541996404069', telefones: [] };
  assertEquals(vinculoPropostaPortal(proposta, cliente, '5511999999999'), { ok: false, motivo: 'identidade_nao_confirmada' });
  assertEquals(vinculoPropostaPortal(proposta, { ...cliente, carteira: '217490215' }, '554196404069'), { ok: false, motivo: 'credor_divergente' });
  assertEquals(vinculoPropostaPortal(proposta, null, '554196404069'), { ok: false, motivo: 'fora_carteira_ume_odres' });
});

Deno.test('faixa invertida usa sucessor numérico e nunca til', () => {
  assertEquals(faixaPrefixoTelefone('96040469'), { inicio: '96040469', fim: '96040470' });
  assertEquals(faixaPrefixoTelefone('00000000'), { inicio: '00000000', fim: '00000001' });
  assertEquals(faixaPrefixoTelefone('12999999'), { inicio: '12999999', fim: '13000000' });
  assertEquals(faixaPrefixoTelefone('99999999'), { inicio: '99999999', fim: null });
});
