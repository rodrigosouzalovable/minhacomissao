import { assert, assertEquals, assertRejects } from 'jsr:@std/assert';
import { obterTokenUme, umeApi, type UmeRenegociacao } from './ume-api.ts';
import { gerarBoletoCpf } from './ume-cobranca.ts';

const proposta: UmeRenegociacao = {
  borrowerId: 'cliente-amaral', installmentsIds: [1, '2'], monetaryDiscount: 50,
  firstPaymentDueDate: '2026-12-20', numberOfPayments: 10, interestRate: 2,
};

function instalarCredenciaisFicticias() {
  const valores: Record<string, string> = {
    UME_AMARAL_EXT_PRD_CLIENT_ID: 'amaral-v2-teste',
    UME_AMARAL_EXT_PRD_CLIENT_SECRET: 'segredo-amaral-teste',
    UME_AMARAL_EXT_PRD_USERNAME: 'usuario-amaral-teste',
    UME_AMARAL_EXT_PRD_PASSWORD: 'senha-amaral-teste',
    UME_EXT_PRD_CLIENT_ID: 'padrao-v2-teste',
    UME_EXT_PRD_CLIENT_SECRET: 'segredo-padrao-teste',
    UME_EXT_PRD_USERNAME: 'usuario-padrao-teste',
    UME_EXT_PRD_PASSWORD: 'senha-padrao-teste',
  };
  for (const [nome, valor] of Object.entries(valores)) Deno.env.set(nome, valor);
}

type Chamada = { url: string; init?: RequestInit };

Deno.test('Amaral autentica na API v2 com suas credenciais e usa o corpo moderno', async () => {
  instalarCredenciaisFicticias();
  const chamadas: Chamada[] = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    chamadas.push({ url, init });
    if (url.includes('/keycloak/realms/external-integrations/')) {
      return new Response(JSON.stringify({ access_token: 'token-amaral-teste', expires_in: 300 }), { status: 200 });
    }
    return new Response(JSON.stringify({ totalDebt: 1000 }), { status: 200 });
  };
  try {
    assertEquals(await obterTokenUme('prd', true, 'amaral'), 'token-amaral-teste');
    assertEquals(chamadas.length, 1);
    assert(chamadas[0].url.includes('/keycloak/realms/external-integrations/'));
    const autenticacao = new URLSearchParams(String(chamadas[0].init?.body));
    assertEquals(autenticacao.get('client_id'), 'amaral-v2-teste');
    assertEquals(autenticacao.get('username'), 'usuario-amaral-teste');

    chamadas.length = 0;
    const r = await umeApi.simularRenegociacao({ amb: 'prd', conta: 'amaral' }, proposta);
    assert(r.ok);
    assertEquals(chamadas.length, 1);
    assertEquals(chamadas[0].url, 'https://api.ume.com.br/integrations/external-integrations-api/collections/renegotiations/simulation');
    assertEquals((chamadas[0].init?.headers as Record<string, string>).Authorization, 'Bearer token-amaral-teste');
    assertEquals(JSON.parse(String(chamadas[0].init?.body)), {
      customerId: 'cliente-amaral', installmentIds: ['1', '2'], discountAmount: 50,
      firstPaymentDueDate: '2026-12-20', numberOfPayments: 10, monthlyInterestRate: 0.02,
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

Deno.test('conta principal mantém suas próprias credenciais v2 e token separado', async () => {
  instalarCredenciaisFicticias();
  const chamadas: Chamada[] = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    chamadas.push({ url, init });
    if (url.includes('/keycloak/realms/external-integrations/')) {
      return new Response(JSON.stringify({ access_token: 'token-padrao-teste', expires_in: 300 }), { status: 200 });
    }
    return new Response(JSON.stringify({ totalDebt: 1000 }), { status: 200 });
  };
  try {
    assertEquals(await obterTokenUme('prd', true, 'padrao'), 'token-padrao-teste');
    const autenticacao = new URLSearchParams(String(chamadas[0].init?.body));
    assertEquals(autenticacao.get('client_id'), 'padrao-v2-teste');
    chamadas.length = 0;
    const r = await umeApi.simularRenegociacao('prd', proposta);
    assert(r.ok);
    assertEquals((chamadas[0].init?.headers as Record<string, string>).Authorization, 'Bearer token-padrao-teste');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

Deno.test('recusa do Amaral nunca cai para a conta da Souza e Ribeiro', async () => {
  instalarCredenciaisFicticias();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ access_token: 'token-amaral-teste', expires_in: 300 }), { status: 200 });
  try {
    await obterTokenUme('prd', true, 'amaral');
    const chamadas: Chamada[] = [];
    globalThis.fetch = async (input, init) => {
      chamadas.push({ url: String(input), init });
      return new Response(JSON.stringify({ title: 'FORBIDDEN' }), { status: 403 });
    };
    const r = await umeApi.fecharAcordo({ amb: 'prd', conta: 'amaral' }, proposta);
    assertEquals(r.status, 403);
    assertEquals(chamadas.length, 1);
    assert((chamadas[0].url).endsWith('/collections/renegotiations'));
    assertEquals((chamadas[0].init?.headers as Record<string, string>).Authorization, 'Bearer token-amaral-teste');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

function dbAcordo(umeRenegotiationId: string | null) {
  const linhas = (data: any[]) => {
    const q: any = {
      select: () => q, in: () => q, eq: () => q, neq: () => q, order: () => q, limit: () => q,
      maybeSingle: async () => ({ data: data[0] ?? null, error: null }),
      then: (resolve: any, reject: any) => Promise.resolve({ data, error: null }).then(resolve, reject),
    };
    return q;
  };
  return {
    from: (tabela: string) => linhas(
      tabela === 'acordos'
        ? [{ id: 'acordo-amaral', ume_renegotiation_id: umeRenegotiationId }]
        : tabela === 'pagamentos'
          ? [{ id: 'parcela-local', numero_parcela: 1, status: 'pendente', ume_payment_id: 'payment-amaral' }]
          : [],
    ),
  };
}

Deno.test('segunda via do Amaral usa renegotiationId e paymentId exatos', async () => {
  instalarCredenciaisFicticias();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ access_token: 'token-amaral-teste', expires_in: 300 }), { status: 200 });
  try {
    await obterTokenUme('prd', true, 'amaral');
    const chamadas: Chamada[] = [];
    globalThis.fetch = async (input, init) => {
      chamadas.push({ url: String(input), init });
      return new Response(JSON.stringify({ invoiceId: 'invoice-teste', amount: 100, dueDate: '2026-12-20', paymentMethods: [{ type: 'PIX', code: 'pix-teste' }] }), { status: 200 });
    };
    const r = await gerarBoletoCpf(dbAcordo('reneg-amaral'), { amb: 'prd', conta: 'amaral' }, {
      cpf: '12345678901', borrowerId: 'cliente-amaral', vencimento: '2026-12-20', acordoId: 'acordo-amaral', numeroParcela: 1,
    });
    assert(r.ok);
    assertEquals(chamadas.length, 1);
    assert(chamadas[0].url.endsWith('/collections/renegotiations/reneg-amaral/invoices'));
    assertEquals(JSON.parse(String(chamadas[0].init?.body)), {
      customerId: 'cliente-amaral', paymentIds: ['payment-amaral'], dueDate: '2026-12-20',
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

Deno.test('acordo antigo do Amaral sem código continua exigindo backoffice', async () => {
  const originalFetch = globalThis.fetch;
  let chamou = false;
  globalThis.fetch = async () => { chamou = true; throw new Error('não deveria chamar a UME'); };
  try {
    const r = await gerarBoletoCpf(dbAcordo(null), { amb: 'prd', conta: 'amaral' }, {
      cpf: '12345678901', borrowerId: 'cliente-amaral', vencimento: '2026-12-20', acordoId: 'acordo-amaral', numeroParcela: 1,
    });
    assertEquals(r.status, 422);
    assertEquals((r.data as any).title, 'RENEGOTIATION_ID_MISSING');
    assertEquals(chamou, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

Deno.test('recusa de usuário ou senha é classificada sem expor credenciais', async () => {
  for (const [nome, valor] of Object.entries({
    UME_AMARAL_EXT_DEV_CLIENT_ID: 'cliente-dev-teste', UME_AMARAL_EXT_DEV_CLIENT_SECRET: 'segredo-dev-teste',
    UME_AMARAL_EXT_DEV_USERNAME: 'usuario-dev-teste', UME_AMARAL_EXT_DEV_PASSWORD: 'senha-dev-teste',
  })) Deno.env.set(nome, valor);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'invalid_grant', error_description: 'Invalid user credentials' }), { status: 401 });
  try {
    const erro = await assertRejects(() => obterTokenUme('dev', true, 'amaral'), Error);
    assertEquals(erro.message, 'ume_auth_usuario_ou_senha_invalidos');
    assert(!erro.message.includes('usuario-dev-teste'));
    assert(!erro.message.includes('senha-dev-teste'));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
