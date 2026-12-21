import { describe, expect, it } from 'vitest';
import { mensagemBoletoPix, partesMensagemPagamento, enviarPartesSequenciais } from '@/lib/mensagemBoletoPix';
const pix = '00020101021226800014br.gov.bcb.pix2550exemplo.invalid/cobranca/TESTE1235204000053039865802BR5920CLIENTE TESTE SOUZA 6007GOIANIA6304ABCD';
const dados = { nome: 'ANA SOUZA', parcelas: 3, valorParcela: 122.83, ultimaParcela: 122.84, total: 368.5, vencimento: '2026-12-21', valorBoleto: 122.83, pix, boletoUrl: 'https://example.invalid/boleto', empresa: 'odres_cred' };
const assinar = (s: string) => `Atendente Teste:\n${s}`;
describe('mensagem de cobrança copiada e envio em partes', () => {
  it('boleto vem antes do PIX original sem assinatura e sem alteração de espaços', () => {
    const texto = mensagemBoletoPix(dados);
    const partes = partesMensagemPagamento(texto, assinar);
    expect(partes).toHaveLength(2);
    expect(partes[0]).toContain(dados.boletoUrl);
    expect(partes[0]).toContain('122,83');
    expect(partes[0]).toContain('122,84');
    expect(partes[0]).not.toContain(pix);
    expect(partes[1]).toBe(pix);
  });
  it('sem PIX envia só a mensagem do boleto e sem instrução de segunda mensagem', () => {
    const texto = mensagemBoletoPix({ ...dados, pix: '' });
    expect(partesMensagemPagamento(texto, assinar)).toEqual([assinar(texto)]);
    expect(texto).not.toContain('próxima mensagem');
  });
  it('sem link utiliza linha digitável oficial', () => {
    expect(mensagemBoletoPix({ ...dados, boletoUrl: '', linhaDigitavel: 'LINHA-DE-TESTE' })).toContain('LINHA-DE-TESTE');
  });
  it('só PIX permanece puro', () => expect(partesMensagemPagamento(pix, assinar)).toEqual([pix]));
  it('envia boleto e depois PIX, aguardando cada resposta', async () => {
    const partes = partesMensagemPagamento(mensagemBoletoPix(dados), assinar);
    const ordem: string[] = [];
    const r = await enviarPartesSequenciais(partes, async (t) => { ordem.push('inicio:'+t); await Promise.resolve(); ordem.push('fim:'+t); });
    expect(ordem).toEqual(['inicio:'+partes[0], 'fim:'+partes[0], 'inicio:'+pix, 'fim:'+pix]);
    expect(r.pendentes).toEqual([]);
  });
  it('falha no boleto não envia PIX e conserva as duas partes', async () => {
    const chamadas: string[] = [];
    const r = await enviarPartesSequenciais(['boleto', pix], async t => { chamadas.push(t); throw new Error('Falha de teste'); });
    expect(chamadas).toEqual(['boleto']); expect(r.pendentes).toEqual(['boleto', pix]);
  });
  it('falha no PIX retoma somente o PIX sem repetir o boleto', async () => {
    const chamadas: string[] = [];
    const r = await enviarPartesSequenciais(['boleto', pix], async t => { chamadas.push(t); if (t === pix) throw new Error('Falha de teste'); });
    expect(r.pendentes).toEqual([pix]);
    await enviarPartesSequenciais(r.pendentes, async t => { chamadas.push(t); });
    expect(chamadas).toEqual(['boleto', pix, pix]);
  });
});
