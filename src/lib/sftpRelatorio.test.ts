import { describe, expect, it } from 'vitest';
import { lerArquivoSftp } from './umeSftpCsv';
import { lerRelatorioSftp, RelatorioSftp } from './sftpRelatorio';

const texto = [
  '00;17/12/2026;209701249',
  '01;123;1;01234567890;Cliente Teste',
  '06;123;01234567890;contrato;parcela1;14/12/2026;100',
  '06;123;01234567890;contrato;parcela2;14/01/2027;100',
  '08;123;01234567890;x;17/12/2026;101.25;parcela1;contrato;14/12/2026;100',
  '22;123;01234567890;contrato;x;parcela3;14/02/2027;100;;;;;100',
].join('\n');
const criar = () => { const r = new RelatorioSftp(); r.adicionar(lerArquivoSftp(texto), '209701249'); return r; };

describe('relatório de pagamentos SFTP', () => {
  it('exporta CPF texto, parcela e valor pago distintos, nome e data efetiva', () => {
    expect([...criar().linhas('pagos')][0]).toMatchObject({ CPF: '01234567890', Nome: 'Cliente Teste',
      'Valor da parcela': 100, 'Valor pago': 101.25, 'Data do pagamento': '17/12/2026',
      'Vencimento original': '14/12/2026', Equipe: 'Amaral' });
  });
  it('não transforma baixa 22 sem data em pagamento confirmado', () => {
    expect(criar().resumo()).toMatchObject({ pagamentos: 1, baixasSemData: 1 });
    expect([...criar().linhas('baixas')][0].Situação).toContain('sem data');
  });
  it('mantém outra parcela aberta do mesmo CPF e retira somente a paga', () => {
    expect([...criar().linhas('abertas')].map((l) => l.Parcela)).toEqual(['parcela2']);
  });
  it('deduplica pagamentos repetidos nos arquivos da mesma carteira', () => {
    const r = criar(); r.adicionar(lerArquivoSftp(texto), '209701249');
    expect(r.resumo()).toMatchObject({ pagamentos: 1, valorPago: 101.25, duplicados: 1 });
  });
  it('não mistura CPFs ou parcelas iguais de carteiras diferentes', () => {
    const r = criar(); r.adicionar(lerArquivoSftp(texto), '201887125');
    expect(r.resumo()).toMatchObject({ pagamentos: 2, clientesPagos: 2, emAberto: 2 });
  });
  it('filtra pela data do pagamento, incluindo as duas bordas', () => {
    expect(criar().resumo('2026-12-17', '2026-12-17').pagamentos).toBe(1);
    expect(criar().resumo('2026-12-18').pagamentos).toBe(0);
    expect(criar().resumo('', '2026-12-16').pagamentos).toBe(0);
  });
  it('ignora pagamento sem data efetiva em vez de inventar a data do lote', () => {
    const r = new RelatorioSftp(); r.adicionar(lerArquivoSftp(texto.replace('x;17/12/2026;101.25', 'x;;101.25')), '209701249');
    expect(r.resumo()).toMatchObject({ pagamentos: 0, ignorados: 1 });
  });
  it('recusa carteiras desconhecidas', () => {
    expect(() => criar().adicionar(lerArquivoSftp(texto), 'outra')).toThrow('Carteira não reconhecida');
  });
  it('recusa arquivos do administrador no extrator restrito da Amaral', () => {
    const r = new RelatorioSftp(true);
    for (const carteira of ['201845262', '217490215']) {
      expect(() => r.adicionar(lerArquivoSftp(texto.replace('209701249', carteira)), carteira)).toThrow('carteira do administrador');
    }
    expect(r.resumo().pagamentos).toBe(0);
  });
  it('mantém as carteiras do administrador disponíveis no extrator irrestrito', () => {
    const r = new RelatorioSftp(false);
    r.adicionar(lerArquivoSftp(texto.replace('209701249', '201845262')), '201845262');
    expect(r.resumo().pagamentos).toBe(1);
  });
  it('lê arquivo em blocos com a última linha sem quebra', async () => {
    const r = new RelatorioSftp(); await lerRelatorioSftp(new Blob([texto]), 'teste.csv', r);
    expect(r.resumo()).toMatchObject({ arquivos: ['teste.csv'], pagamentos: 1, emAberto: 1 });
  });
  it('recusa arquivo fora do layout e extensões inválidas', async () => {
    await expect(lerRelatorioSftp(new Blob(['CPF;Valor']), 'teste.csv', new RelatorioSftp())).rejects.toThrow('cabeçalho');
    await expect(lerRelatorioSftp(new Blob([texto]), 'teste.xlsx', new RelatorioSftp())).rejects.toThrow('.csv');
  });
  it('recusa duas carteiras no mesmo bloco em vez de atribuir tudo à última', async () => {
    const misturado = texto + '\n' + texto.replace('209701249', '201887125');
    await expect(lerRelatorioSftp(new Blob([misturado]), 'misturado.csv', new RelatorioSftp())).rejects.toThrow('mais de uma carteira');
  });
});