import { assertEquals } from 'jsr:@std/assert';
import { planoAcordoIago, efetivarAcordoIago, totalAcordoConfere } from './iago-acordo-auto.ts';

const H = '2026-12-01';
Deno.test('confirmação desatualizada impede qualquer fechamento ou gravação', async () => {
  const db = { from: () => { throw new Error('Não pode consultar nem gravar acordo'); } };
  const r = await efetivarAcordoIago(db, { cpf: '66784972104', escolha: '11x', vencimento: H, hoje: H,
    telefone: '5565992919154', instanciaId: null, confirmacaoAtual: async () => false });
  assertEquals(r, { ok: false, motivo: 'confirmacao_desatualizada' });
});
Deno.test('telefone divergente não é recusado antes da validação da carteira', async () => {
  const chamadas: string[] = [];
  const query = (data: unknown): any => ({
    select: () => query(data), eq: () => query(data), in: () => query(data), like: () => query(data), limit: () => query(data),
    maybeSingle: async () => ({ data, error: null }),
    then: (resolve: any, reject: any) => Promise.resolve({ data: [], error: null }).then(resolve, reject),
  });
  const db = { from: (table: string) => {
    chamadas.push(table);
    if (table === 'ume_carteira_clientes') return query({ telefone: '5588981768091', telefones: ['5588981768091'] });
    if (table === 'acordos') return query([]);
    throw new Error(`Não pode acessar ${table} com identidade divergente`);
  } };
  const r = await efetivarAcordoIago(db, { cpf: '82508445304', escolha: '11x', vencimento: H, hoje: H,
    telefone: '5585991650720', instanciaId: null, confirmacaoAtual: async () => true });
  assertEquals(r, { ok: false, motivo: 'fora_carteira_ume_odres' });
  assertEquals(chamadas.includes('ume_acordo_api_log'), false);
});

Deno.test('à vista paga o principal', () => {
  const p = planoAcordoIago('à vista', 1000, H, H);
  assertEquals(p.ok && p.total, 1000);
});
Deno.test('parcelado soma 10% ao principal', () => {
  const p = planoAcordoIago('3x', 1000, H, H);
  assertEquals(p.ok && p.total, 1100);
  assertEquals(p.ok && p.valores.reduce((s, v) => s + v, 0), 1100);
});
Deno.test('parcela abaixo de R$100 é recusada', () => {
  assertEquals(planoAcordoIago('12x', 1000, H, H), { ok: false, motivo: 'parcela_minima' });
});
Deno.test('mais de 18 parcelas é recusado', () => {
  assertEquals(planoAcordoIago('20x', 100000, H, H), { ok: false, motivo: 'parcelas_acima_18' });
});
Deno.test('vencimento além de 10 dias é recusado', () => {
  assertEquals(planoAcordoIago('à vista', 1000, '2026-12-12', H), { ok: false, motivo: 'data_fora_prazo' });
});
Deno.test('escolha sem número de parcelas não fecha', () => {
  assertEquals(planoAcordoIago('parcelado', 1000, H, H), { ok: false, motivo: 'escolha_indefinida' });
});
Deno.test('total diferente da proposta do portal impede o fechamento', () => {
  const plano = planoAcordoIago('6x', 849, '2026-12-22', '2026-12-16');
  assertEquals(plano.ok && totalAcordoConfere(plano, 933.9), true);
  assertEquals(plano.ok && totalAcordoConfere(plano, 934), false);
});

import { mensagemPosPixIago } from './iago-acordo-auto.ts';
const baseR = { ok: true as const, nome: 'X', parcelas: 1, valores: [100], total: 100, vencimento: '2026-12-03', acordoId: null };
Deno.test('pós-PIX Odres cita desbloqueio em 2h e portal odrescred', () => {
  const m = mensagemPosPixIago({ ...baseR, credor: 'Odres Cred', pixCode: 'abc', invoiceUrl: '' })!;
  if (!m.includes('desbloqueado em até 2h') || !m.includes('meusacordos.com.br/odrescred')) throw new Error(m);
});
Deno.test('pós-PIX UME cita portal principal', () => {
  const m = mensagemPosPixIago({ ...baseR, credor: 'UME', pixCode: 'abc', invoiceUrl: '' })!;
  if (!m.includes('https://meusacordos.com.br/') || m.includes('odrescred')) throw new Error(m);
});
Deno.test('sem PIX/boleto não envia mensagem pós-PIX', () => {
  if (mensagemPosPixIago({ ...baseR, credor: 'UME', pixCode: '', invoiceUrl: '' }) !== null) throw new Error('enviou');
});
