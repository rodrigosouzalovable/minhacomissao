import { assertEquals, assert } from 'jsr:@std/assert';
import { diaBrt, tetoCampanha, DONO_CAMPANHAS, textoAcima10x, textoAcimaTetoIago, limitarPropostaPreviaIago } from './limite-negociacao.ts';
import { calcularOferta, textoCondicaoOdres, textoCondicaoUme, textoOferta, revalidarOfertaCampanha } from './oferta-carteira.ts';
import { extrairPropostaDoTexto } from './proposta-previa.ts';
import { planoAcordoIago, efetivarAcordoIago } from './iago-acordo-auto.ts';

Deno.test('campanhas mudam para 10x exatamente na virada de 22/12 BRT', () => {
  assertEquals(tetoCampanha(diaBrt(new Date('2026-12-22T02:59:59Z'))), 18);
  assertEquals(tetoCampanha(diaBrt(new Date('2026-12-22T03:00:00Z'))), 10);
  assertEquals(calcularOferta(2156, '2026-12-21').parcelas, 18);
  assertEquals(calcularOferta(2156, '2026-12-22'), { avista: 2156, parcelas: 10, valorParcela: 237.16 });
});
Deno.test('todos os textos UME/Odres respeitam teto, principal e parcela mínima', () => {
  for (const saldo of [90, 150, 205.8, 1000, 2156, 5000]) {
    for (const texto of [textoCondicaoOdres(saldo, '2026-12-22'), textoCondicaoUme(saldo, '2026-12-22'), textoOferta('ume', saldo, 12, '2026-12-22'), textoOferta('odres_cred', saldo, 12, '2026-12-22')]) {
      const p = extrairPropostaDoTexto(texto)!;
      assertEquals(p.valorAvistaNumero, saldo);
      for (const o of p.parcelas) {
        assert(o.quantidade <= 10);
        assert(o.valorNumero >= 100);
        assert(Math.abs(o.totalNumero - saldo * 1.1) <= o.quantidade * 0.005 + 0.011);
      }
    }
  }
});
Deno.test('pendente legado é recalculado pelo principal, sem afetar parceiros ou hoje', () => {
  const job = { user_id: DONO_CAMPANHAS, credor: 'odres_cred' };
  const item = { saldo: 2156, vars: { '1': 'Ana', '2': textoCondicaoOdres(2156, '2026-12-21') } };
  const depois = new Date('2026-12-22T11:00:00Z');
  const r = revalidarOfertaCampanha(job, item, 'odres_notificacao_desbloqueio_pix_4', depois);
  assertEquals(r.erro, undefined);
  const p = extrairPropostaDoTexto(r.vars['2'])!;
  assertEquals(p.parcelas.map(o => o.quantidade), [2, 4, 6, 8, 10]);
  assertEquals(p.parcelas.at(-1)?.valorNumero, 237.16);
  assertEquals(r.vars['1'], 'Ana');
  assertEquals(revalidarOfertaCampanha(job, item, 'odres_notificacao_desbloqueio_pix_4', new Date('2026-12-21T21:00:00Z')).vars, item.vars);
  assertEquals(revalidarOfertaCampanha({ ...job, user_id: 'parceiro' }, item, 'odres_notificacao_desbloqueio_pix_4', depois).vars, item.vars);
});
Deno.test('pendentes sem saldo comprovado ou modelo conhecido não são enviados', () => {
  const job = { user_id: DONO_CAMPANHAS, credor: 'ume' };
  const vars = { '2': textoCondicaoUme(2000, '2026-12-21') };
  const agora = new Date('2026-12-22T11:00:00Z');
  for (const [saldo, modelo] of [[null, 'ume_notificacao_liberacao_credito_pix_1'], [2000, 'outro_modelo'], [1500, 'ume_notificacao_liberacao_credito_pix_1']] as const) {
    assert(!!revalidarOfertaCampanha(job, { saldo, vars }, modelo, agora).erro);
  }
});
Deno.test('Iago aceita 10x e recusa qualquer opção acima do teto antes do acesso financeiro', async () => {
  const p = planoAcordoIago('10x', 2000, '2026-12-22', '2026-12-21');
  assertEquals(p.ok && p.parcelas, 10);
  assertEquals(p.ok && p.total, 2200);
  for (const escolha of ['11x', '12x', '18x', '19x', '20x']) {
    assertEquals(planoAcordoIago(escolha, 2000, '2026-12-22', '2026-12-21'), { ok: false, motivo: 'parcelas_acima_teto' });
    const r = await efetivarAcordoIago({ from: () => { throw new Error('não pode consultar financeiro'); } }, {
      cpf: '66784972104', escolha, vencimento: '2026-12-22', hoje: '2026-12-21', telefone: '5511999999999', instanciaId: null, confirmacaoAtual: async () => true,
    });
    assertEquals(r, { ok: false, motivo: 'parcelas_acima_teto' });
  }
});
Deno.test('proposta antiga conserva somente opções pares até 10, sem mudar seus valores', () => {
  const original = extrairPropostaDoTexto('À vista R$ 2.000,00 ou 10x de R$ 220,00 ou 11x de R$ 200,00 ou 18x de R$ 122,22')!;
  const p = limitarPropostaPreviaIago(original)!;
  assertEquals(p.parcelas.map(o => o.quantidade), [10]);
  assertEquals(p.parcelas[0].valorNumero, 220);
  assertEquals(textoAcimaTetoIago(p.texto), false);
  assertEquals(original.parcelas.map(o => o.quantidade), [10, 11, 18]);
  assertEquals(textoAcimaTetoIago('20x de R$ 100,00'), true);
});
