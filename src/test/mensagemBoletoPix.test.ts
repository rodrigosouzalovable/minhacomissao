import { describe, expect, it } from 'vitest';
import { mensagemBoletoPix, partesMensagemPagamento, enviarPartesSequenciais } from '@/lib/mensagemBoletoPix';
const pix = '00020101021226800014br.gov.bcb.pix2550exemplo.invalid/cobranca/TESTE1235204000053039865802BR5920CLIENTE TESTE SOUZA 6007GOIANIA6304ABCD';
const dados = { nome: 'ANA SOUZA', parcelas: 3, valorParcela: 122.83, ultimaParcela: 122.84, total: 368.5, vencimento: '2026-12-21', vencimentos: ['2026-12-21', '2027-01-21', '2027-02-21'], valorBoleto: 122.83, pix, boletoUrl: 'https://example.invalid/boleto', empresa: 'odres_cred' };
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
  it.each([
    ['odres_cred', 'https://meusacordos.com.br/odrescred'],
    ['mundo_da_moda', 'https://meusacordos.com.br/ume'],
  ])('indica somente o portal de negociação do credor %s', (empresa, portal) => {
    const texto = mensagemBoletoPix({ ...dados, empresa });
    expect(texto).toContain(`Você também pode acompanhar seu acordo pelo nosso portal de negociação: ${portal}`);
    expect(texto).not.toContain('App UME');
    expect(texto).not.toContain('clientes.odrescred.com.br');
  });
  it('lista todos os próximos vencimentos da segunda à última parcela', () => {
    const vencimentos = ['2026-12-23', '2027-01-23', '2027-02-23', '2027-03-23', '2027-04-23', '2027-05-23', '2027-06-23', '2027-07-23', '2027-08-23', '2027-09-23'];
    const texto = mensagemBoletoPix({ ...dados, parcelas: 10, vencimento: vencimentos[0], vencimentos });
    expect(texto).toContain('Próximos vencimentos:');
    const linhasEsperadas = [
      '📅 *2º vencimento:* 23/01/2027', '📅 *3º vencimento:* 23/02/2027',
      '📅 *4º vencimento:* 23/03/2027', '📅 *5º vencimento:* 23/04/2027',
      '📅 *6º vencimento:* 23/05/2027', '📅 *7º vencimento:* 23/06/2027',
      '📅 *8º vencimento:* 23/07/2027', '📅 *9º vencimento:* 23/08/2027',
      '📅 *10º vencimento:* 23/09/2027',
    ];
    expect(linhasEsperadas.every((linha) => texto.includes(linha))).toBe(true);
    expect(texto.indexOf(linhasEsperadas[0])).toBeGreaterThan(texto.indexOf('💰 *Valor deste boleto:*'));
    expect(texto.indexOf(linhasEsperadas[8])).toBeLessThan(texto.indexOf('📄 *Boleto (PDF):*'));
  });
  it('preserva datas oficiais que não seguem a sequência mensal', () => {
    const texto = mensagemBoletoPix({ ...dados, vencimentos: ['2026-12-23', '2027-01-31', '2027-03-02'] });
    expect(texto).toContain('📅 *2º vencimento:* 31/01/2027');
    expect(texto).toContain('📅 *3º vencimento:* 02/03/2027');
  });
  it('não cria seção de próximos vencimentos para acordo à vista', () => {
    const texto = mensagemBoletoPix({ ...dados, parcelas: 1, vencimentos: ['2026-12-21'] });
    expect(texto).not.toContain('Próximos vencimentos:');
    expect(texto).not.toContain('2º vencimento');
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
