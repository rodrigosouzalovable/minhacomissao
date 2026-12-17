import { assertEquals } from 'jsr:@std/assert';
import { exigeIdentidadeCampanha, telefonesEquivalentes, telefoneConstaNaCarteira, verificarIdentidadeCobranca } from './identidade-ume.ts';

const TEL_MARIA_VITORIA = '5585991650720';
const CPF_OUTRA = '82508445304';
const CPF_CORRETO = '10552595381';

function dbCom({ contatos = [], cliente = null, acordos = [], erro = false }: any = {}) {
  return {
    from(table: string) {
      const q: any = {
        select: () => q,
        eq: () => q,
        in: () => q,
        like: () => q,
        limit: () => q,
        maybeSingle: async () => ({ data: cliente, error: erro ? new Error('falha') : null }),
        then(resolve: any, reject: any) {
          const data = table === 'meta_whatsapp_contatos' ? contatos : table === 'acordos' ? acordos : cliente;
          return Promise.resolve({ data, error: erro ? new Error('falha') : null }).then(resolve, reject);
        },
      };
      return q;
    },
  };
}

Deno.test('campanha própria UME/Odres mantém a confirmação CPF+telefone', () => {
  assertEquals(exigeIdentidadeCampanha({ proprietario: true, credor: 'ume', cpf: CPF_CORRETO }), true);
  assertEquals(exigeIdentidadeCampanha({ proprietario: true, credor: 'odres_cred', cpf: CPF_CORRETO }), true);
});

Deno.test('atendimento manual e confirmação não exigem correspondência de telefone', () => {
  assertEquals(exigeIdentidadeCampanha({ proprietario: true, credor: 'ume', cpf: CPF_CORRETO, manualInbox: true }), false);
  assertEquals(exigeIdentidadeCampanha({ proprietario: true, credor: 'odres_cred', cpf: CPF_CORRETO, proativo: false }), false);
});

Deno.test('parceiros, outros credores e CPF inválido não entram na trava da campanha', () => {
  assertEquals(exigeIdentidadeCampanha({ proprietario: false, credor: 'ume', cpf: CPF_CORRETO }), false);
  assertEquals(exigeIdentidadeCampanha({ proprietario: true, credor: 'novo_mundo', cpf: CPF_CORRETO }), false);
  assertEquals(exigeIdentidadeCampanha({ proprietario: true, credor: 'ume', cpf: '123' }), false);
});

Deno.test('telefone é comparado pelo sufixo sem confundir CPF', () => {
  assertEquals(telefonesEquivalentes(TEL_MARIA_VITORIA, '85991650720'), true);
  assertEquals(telefonesEquivalentes(TEL_MARIA_VITORIA, '5588981768091'), false);
  assertEquals(telefoneConstaNaCarteira(TEL_MARIA_VITORIA, { telefone: '5588981768091', telefones: ['5588981768091'] }), false);
});

Deno.test('caso real: par enriquecido incorreto é recusado antes do envio', async () => {
  const r = await verificarIdentidadeCobranca(dbCom({ cliente: { telefone: '5588981768091', telefones: ['5588981768091'] } }), {
    cpf: CPF_OUTRA, telefone: TEL_MARIA_VITORIA,
  });
  assertEquals(r, { ok: false, motivo: 'identidade_nao_confirmada' });
});

Deno.test('telefone principal atual da carteira permite a cobrança', async () => {
  const r = await verificarIdentidadeCobranca(dbCom({ cliente: { telefone: TEL_MARIA_VITORIA, telefones: [] } }), {
    cpf: CPF_CORRETO, telefone: TEL_MARIA_VITORIA,
  });
  assertEquals(r, { ok: true, fonte: 'carteira_sftp' });
});

Deno.test('telefone alternativo atual da carteira permite a cobrança', async () => {
  const r = await verificarIdentidadeCobranca(dbCom({ cliente: { telefone: '5588981768091', telefones: [TEL_MARIA_VITORIA] } }), {
    cpf: CPF_CORRETO, telefone: TEL_MARIA_VITORIA,
  });
  assertEquals(r, { ok: true, fonte: 'carteira_sftp' });
});

Deno.test('CPF confirmado diferente nunca é substituído pela campanha', async () => {
  const r = await verificarIdentidadeCobranca(dbCom(), {
    cpf: CPF_OUTRA, telefone: TEL_MARIA_VITORIA,
    contato: { cpf: CPF_CORRETO, cpf_confirmado_cpf: CPF_CORRETO, cpf_confirmado_em: '2026-12-16T19:32:00Z' },
  });
  assertEquals(r, { ok: false, motivo: 'conflito_com_cpf_confirmado' });
});

Deno.test('troca de CPF na conversa não herda a confirmação da identidade anterior', async () => {
  const r = await verificarIdentidadeCobranca(dbCom(), {
    cpf: CPF_OUTRA, telefone: TEL_MARIA_VITORIA,
    contato: { cpf: CPF_OUTRA, cpf_confirmado_cpf: CPF_CORRETO, cpf_confirmado_em: '2026-12-16T19:32:00Z' },
  });
  assertEquals(r, { ok: false, motivo: 'conflito_com_cpf_confirmado' });
});

Deno.test('acordo ativo com o mesmo telefone confirma a identidade', async () => {
  const r = await verificarIdentidadeCobranca(dbCom({ acordos: [{ cliente_telefone: TEL_MARIA_VITORIA }] }), {
    cpf: CPF_CORRETO, telefone: TEL_MARIA_VITORIA,
  });
  assertEquals(r, { ok: true, fonte: 'acordo_ativo' });
});

Deno.test('falha de leitura não libera cobrança', async () => {
  const r = await verificarIdentidadeCobranca(dbCom({ erro: true }), {
    cpf: CPF_CORRETO, telefone: TEL_MARIA_VITORIA, instanciaId: 'instancia',
  });
  assertEquals(r, { ok: false, motivo: 'consulta_inconclusiva' });
});
