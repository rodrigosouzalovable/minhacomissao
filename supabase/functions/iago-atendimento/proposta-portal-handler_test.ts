import { assertEquals } from 'jsr:@std/assert';
import { processarPropostaPortalPlantao } from './proposta-portal-handler.ts';
import { lerPropostaPortalIago } from './proposta-portal.ts';

const TEXTO = 'Olá! Meu nome é Eloise, CPF 03294454996. Quero negociar meu débito com UME. Principal: R$ 849,00. Acréscimo de 10%: R$ 84,90. Total: R$ 933,90. 6 parcelas: R$ 155,65 cada. Primeiro pagamento: 22/12/2026. Gostaria de confirmar as condições e solicitar o boleto.';
const proposta = lerPropostaPortalIago(TEXTO)!;
const cliente = { cpf: proposta.cpf, nome: 'ELOISE LEONI', carteira: '201845262', telefone: '5541996404069', telefones: ['5541996404069'] };
const contato = { id: 'c1', instancia_id: 'i1', telefone: '554196404069' };

function bancoSimulado(clienteCarteira: any = cliente, entradas: any[] = [], erroEntrada: any = null) {
  const escritas: string[] = [];
  const consulta = (table: string): any => {
    const q: any = {
      select: () => q, eq: () => q, in: () => q, like: () => q, ilike: () => q, limit: () => q, order: () => q,
      update: () => { escritas.push(`${table}:update`); return q; },
      insert: () => { escritas.push(`${table}:insert`); return q; },
      upsert: () => { escritas.push(`${table}:upsert`); return q; },
      delete: () => { escritas.push(`${table}:delete`); return q; },
      maybeSingle: async () => table === 'ume_carteira_clientes'
        ? { data: clienteCarteira, error: null }
        : table === 'meta_whatsapp_etiquetas'
          ? { data: { id: `tag-${table}` }, error: null }
          : { data: null, error: null },
      single: async () => table === 'iago_conversa_estado' ? { data: { contexto: {} }, error: null } : { data: null, error: null },
      then: (resolve: any, reject: any) => Promise.resolve(table === 'meta_whatsapp_mensagens'
        ? { data: entradas, error: erroEntrada } : { data: [], error: null }).then(resolve, reject),
    };
    return q;
  };
  return { escritas, from: (table: string) => consulta(table) };
}

const sucesso = {
  ok: true as const, credor: 'UME', nome: 'ELOISE LEONI', parcelas: 6,
  valores: [155.65, 155.65, 155.65, 155.65, 155.65, 155.65], total: 933.9,
  vencimento: '2026-12-22', pixCode: 'pix-simulado', invoiceUrl: '', acordoId: 'acordo-1',
};

Deno.test('proposta do portal em 20x exige nova escolha, sem chamar financeiro', async () => {
  const db = bancoSimulado();
  let fechamentos = 0;
  const r = await processarPropostaPortalPlantao(db, {
    contato: { ...contato }, proposta: { ...proposta, escolha: '20x' }, entradaId: 'entrada-1',
    estado: { contexto: { opcao_escolhida: '20x', entrada_pendente: '2026-12-22' } }, hoje: '2026-12-21',
    enviarTexto: async () => ({ mensagemId: 'm1' }),
    fecharAcordo: (async () => { fechamentos++; return sucesso; }) as any,
  });
  assertEquals(fechamentos, 0);
  assertEquals(r.motivo, 'parcelas_acima_teto');
  assertEquals(r.etapa, 'proposta');
  assertEquals(r.enviadas, 1);
  assertEquals(db.escritas.some(t => t.startsWith('acordos:')), false);
});

Deno.test('proposta válida fecha uma vez, envia PIX e não chama rodízio', async () => {
  const db = bancoSimulado();
  let fechamentos = 0;
  let parametros: any = null;
  const envios: string[] = [];
  const r = await processarPropostaPortalPlantao(db, {
    contato: { ...contato }, proposta, entradaId: 'entrada-1', estado: { contexto: {} }, hoje: '2026-12-16',
    enviarTexto: async (texto) => { envios.push(texto); return { mensagemId: `m${envios.length}` }; },
    fecharAcordo: (async (_db: any, p: any) => { fechamentos++; parametros = p; return sucesso; }) as any,
  });
  assertEquals(r.ok, true);
  assertEquals(r.acordoId, 'acordo-1');
  assertEquals(fechamentos, 1);
  assertEquals(envios.length, 2);
  assertEquals(envios[0].includes('pix-simulado'), true);
  assertEquals(parametros.totalEsperado, 933.9);
  assertEquals(parametros.escolha, '6x');
  assertEquals(parametros.origemPortal, true);
  assertEquals(db.escritas.includes('iago_conversa_estado:update'), true);
});

for (const entradaId of ['wamid.ivana', 'uuid-local']) {
  Deno.test(`proposta do portal valida última entrada pelo identificador ${entradaId}`, async () => {
    const db = bancoSimulado(cliente, [{ id: 'uuid-local', wa_message_id: 'wamid.ivana', direcao: 'entrada' }]);
    let fechamentos = 0;
    const r = await processarPropostaPortalPlantao(db, {
      contato: { ...contato }, proposta, entradaId, estado: { contexto: {} }, hoje: '2026-12-16',
      enviarTexto: async () => ({ mensagemId: 'saida' }),
      fecharAcordo: (async (_db: any, p: any) => {
        if (!await p.confirmacaoAtual()) return { ok: false, motivo: 'confirmacao_desatualizada' };
        fechamentos++;
        return sucesso;
      }) as any,
    });
    assertEquals(r.ok, true);
    assertEquals(fechamentos, 1);
  });
}

for (const caso of [
  { nome: 'mensagem mais nova', entradas: [{ id: 'uuid-novo', wa_message_id: 'wamid.novo' }], erro: null },
  { nome: 'sem mensagem', entradas: [], erro: null },
  { nome: 'consulta inconclusiva', entradas: [{ id: 'uuid-local', wa_message_id: 'wamid.ivana' }], erro: { message: 'falha' } },
]) {
  Deno.test(`proposta do portal não efetiva com ${caso.nome}`, async () => {
    const db = bancoSimulado(cliente, caso.entradas, caso.erro);
    let fechamentos = 0;
    const r = await processarPropostaPortalPlantao(db, {
      contato: { ...contato }, proposta, entradaId: 'wamid.ivana', estado: { contexto: {} }, hoje: '2026-12-16',
      enviarTexto: async () => { throw new Error('Não deve enviar'); },
      fecharAcordo: (async (_db: any, p: any) => {
        if (!await p.confirmacaoAtual()) return { ok: false, motivo: 'confirmacao_desatualizada' };
        fechamentos++;
        return sucesso;
      }) as any,
    });
    assertEquals(r.ok, false);
    assertEquals(r.motivo, 'confirmacao_desatualizada');
    assertEquals(fechamentos, 0);
  });
}

Deno.test('telefone fora da carteira não impede fechamento nem PIX', async () => {
  const db = bancoSimulado({ ...cliente, telefone: '5511999999999', telefones: [] });
  let fechamentos = 0;
  const envios: string[] = [];
  const r = await processarPropostaPortalPlantao(db, {
    contato: { ...contato }, proposta, entradaId: 'entrada-1', estado: { contexto: {} }, hoje: '2026-12-16',
    enviarTexto: async (texto) => { envios.push(texto); return { mensagemId: `m${envios.length}` }; },
    fecharAcordo: (async () => { fechamentos++; return sucesso; }) as any,
  });
  assertEquals(r.ok, true);
  assertEquals(fechamentos, 1);
  assertEquals(envios.length, 2);
  assertEquals(db.escritas.includes('iago_conversa_estado:update'), true);
});

Deno.test('acordo existente não gera outro acordo nem PIX', async () => {
  const db = bancoSimulado();
  const envios: string[] = [];
  const r = await processarPropostaPortalPlantao(db, {
    contato: { ...contato }, proposta, entradaId: 'entrada-1', estado: { contexto: {} }, hoje: '2026-12-16',
    enviarTexto: async (texto) => { envios.push(texto); return {}; },
    fecharAcordo: (async () => ({ ok: false, motivo: 'acordo_existente' })) as any,
  });
  assertEquals(r.ok, false);
  assertEquals(r.motivo, 'acordo_existente');
  assertEquals(envios.length, 0);
});

Deno.test('falha do WhatsApp após fechamento não repete financeiro nem anuncia PIX entregue', async () => {
  const db = bancoSimulado();
  let fechamentos = 0;
  const r = await processarPropostaPortalPlantao(db, {
    contato: { ...contato }, proposta, entradaId: 'entrada-1', estado: { contexto: {} }, hoje: '2026-12-16',
    enviarTexto: async () => ({ erro: 'WhatsApp recusou' }),
    fecharAcordo: (async () => { fechamentos++; return sucesso; }) as any,
  });
  assertEquals(fechamentos, 1);
  assertEquals(r.ok, false);
  assertEquals(r.enviadas, 0);
  assertEquals(r.acordoId, 'acordo-1');
  assertEquals(db.escritas.includes('acordos:update'), false);
});

Deno.test('resposta sem ID da mensagem não confirma o envio', async () => {
  const db = bancoSimulado();
  const r = await processarPropostaPortalPlantao(db, {
    contato: { ...contato }, proposta, entradaId: 'entrada-1', estado: { contexto: {} }, hoje: '2026-12-16',
    enviarTexto: async () => ({}), fecharAcordo: (async () => sucesso) as any,
  });
  assertEquals(r.ok, false);
  assertEquals(r.enviadas, 0);
  assertEquals(db.escritas.includes('acordos:update'), false);
});

Deno.test('acordo sem boleto fica para conferência e não promete PIX', async () => {
  const db = bancoSimulado();
  const envios: string[] = [];
  const r = await processarPropostaPortalPlantao(db, {
    contato: { ...contato }, proposta, entradaId: 'entrada-1', estado: { contexto: {} }, hoje: '2026-12-16',
    enviarTexto: async (texto) => { envios.push(texto); return {}; },
    fecharAcordo: (async () => ({ ...sucesso, pixCode: '', invoiceUrl: '', barcode: undefined })) as any,
  });
  assertEquals(r.ok, false);
  assertEquals(r.etapa, 'acordo_fechado_iago');
  assertEquals(r.motivo, 'boleto_nao_emitido');
  assertEquals(r.acordoId, 'acordo-1');
  assertEquals(envios.length, 0);
});
