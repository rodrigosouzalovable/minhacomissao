import { assertEquals } from 'jsr:@std/assert';
import { planoAcordoIago, efetivarAcordoIago, totalAcordoConfere } from './iago-acordo-auto.ts';
import { politicaPortal } from './portal-politica.ts';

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
  const r = await efetivarAcordoIago(db, { cpf: '82508445304', escolha: '6x', vencimento: H, hoje: H,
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
  assertEquals(planoAcordoIago('10x', 800, H, H), { ok: false, motivo: 'parcela_minima' });
});
Deno.test('mais de 10 parcelas é recusado', () => {
  for (const escolha of ['11x', '12x', '18x', '20x']) assertEquals(planoAcordoIago(escolha, 100000, H, H), { ok: false, motivo: 'parcelas_acima_teto' });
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

Deno.test('proposta UME 181+ usa os mesmos 6% do portal: Ivana 3x e total R$326,48', () => {
  const politica = politicaPortal('ume', { principal: 308, atualizado: 400, dias: 181, restantes: 5 });
  const plano = planoAcordoIago('3x', 308, '2026-12-28', '2026-12-22', politica);
  assertEquals(plano, { ok: true, parcelas: 3, total: 326.48, valores: [108.82, 108.82, 108.84], vencimento: '2026-12-28' });
  assertEquals(plano.ok && totalAcordoConfere(plano, 326.48), true);
  assertEquals(plano.ok && totalAcordoConfere(plano, 338.8), false);
});

Deno.test('proposta do portal UME 181+ à vista mantém principal puro', () => {
  const politica = politicaPortal('ume', { principal: 308, atualizado: 400, dias: 181, restantes: 5 });
  const plano = planoAcordoIago('à vista', 308, H, H, politica);
  assertEquals(plano.ok && plano.total, 308);
});

Deno.test('negociação assistida preserva +10% e não recebe política do portal', () => {
  const plano = planoAcordoIago('3x', 308, H, H);
  assertEquals(plano.ok && plano.total, 338.8);
});

Deno.test('proposta do portal respeita limite Odres de metade das parcelas restantes', () => {
  const politica = politicaPortal('odres_cred', { principal: 1000, atualizado: 1500, dias: 181, restantes: 7 });
  assertEquals(planoAcordoIago('4x', 1000, H, H, politica), { ok: false, motivo: 'condicao_indisponivel' });
  assertEquals(planoAcordoIago('3x', 1000, H, H, politica).ok, true);
});

Deno.test('política do portal sem condição validada não recebe fallback de 10%', () => {
  const politica = politicaPortal('ume', { principal: 1000, atualizado: 1500, dias: 40, restantes: 10 });
  assertEquals(planoAcordoIago('3x', 1000, H, H, politica), { ok: false, motivo: 'condicao_indisponivel' });
});

Deno.test('política do portal nunca ultrapassa 10x nem data escolhida D+10', () => {
  const politica = politicaPortal('ume', { principal: 5000, atualizado: 6000, dias: 181, restantes: 30 });
  assertEquals(planoAcordoIago('19x', 5000, H, H, politica), { ok: false, motivo: 'parcelas_acima_teto' });
  assertEquals(planoAcordoIago('10x', 5000, '2026-12-12', H, politica), { ok: false, motivo: 'data_fora_prazo' });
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
