import { lerArquivoSftp, type ArquivoSftpLido, type BaixaSftp, type ParcelaSftp } from './umeSftpCsv';
import { validarCarteiraExtrator } from './acessoAmaral';

export const CARTEIRAS_SFTP: Record<string, { credor: string; equipe: string }> = {
  '201845262': { credor: 'UME', equipe: 'Souza e Ribeiro' },
  '217490215': { credor: 'Odres Cred', equipe: 'Souza e Ribeiro' },
  '209701249': { credor: 'UME / Aiva', equipe: 'Amaral' },
  '201887125': { credor: 'Odres Cred', equipe: 'Amaral' },
};
export type LinhaRelatorio = Record<string, string | number>;
export type ResumoSftp = {
  arquivos: string[]; carteiras: string[]; pagamentos: number; clientesPagos: number;
  valorPago: number; emAberto: number; baixasSemData: number; ignorados: number;
  duplicados: number; amostra: LinhaRelatorio[];
};
const cpf = (v: string) => v.replace(/\D/g, '').padStart(11, '0');
const data = (v: string | null) => v ? v.split('-').reverse().join('/') : '';

export class RelatorioSftp {
  constructor(private readonly somenteAmaral = false) {}

  arquivos: string[] = [];
  carteiras = new Set<string>();
  nomes = new Map<string, string>();
  pagos = new Map<string, { carteira: string; baixa: BaixaSftp }>();
  abertas = new Map<string, { carteira: string; parcela: ParcelaSftp }>();
  baixas = new Map<string, { carteira: string; baixa: BaixaSftp }>();
  ignorados = 0;
  duplicados = 0;

  adicionar(lido: ArquivoSftpLido, carteira: string) {
    if (!CARTEIRAS_SFTP[carteira]) throw new Error('Carteira não reconhecida. Use arquivos SFTP UME/Odres das carteiras cadastradas.');
    validarCarteiraExtrator(carteira, this.somenteAmaral);
    this.carteiras.add(carteira);
    for (const c of lido.clientes) this.nomes.set(`${carteira}|${cpf(c.cpf)}`, c.nome ?? '');
    for (const b of lido.baixas) {
      if (!/^\d{11}$/.test(cpf(b.cpf))) { this.ignorados++; continue; }
      const chave = [carteira, cpf(b.cpf), b.contrato, b.parcela_ref, b.vencimento, b.data_pagamento, b.valor_pago].join('|');
      if (b.tipo === '08' && b.data_pagamento && b.valor_pago !== null && b.valor_pago > 0) {
        if (this.pagos.has(chave)) this.duplicados++;
        this.pagos.set(chave, { carteira, baixa: b });
      } else if (b.tipo === '22') this.baixas.set(chave, { carteira, baixa: b });
      else this.ignorados++;
    }
    for (const p of lido.parcelas) {
      if (!/^\d{11}$/.test(cpf(p.cpf))) { this.ignorados++; continue; }
      this.abertas.set(`${carteira}|${p.installment_id}`, { carteira, parcela: p });
    }
    if (this.pagos.size + this.abertas.size + this.baixas.size > 900000) {
      throw new Error('Há mais de 900 mil registros. Separe os arquivos em grupos menores.');
    }
  }

  private base(carteira: string, documento: string): LinhaRelatorio {
    return { CPF: cpf(documento), Nome: this.nomes.get(`${carteira}|${cpf(documento)}`) ?? '',
      Credor: CARTEIRAS_SFTP[carteira].credor, Equipe: CARTEIRAS_SFTP[carteira].equipe, Carteira: carteira };
  }

  linhaPago(carteira: string, b: BaixaSftp): LinhaRelatorio {
    return { ...this.base(carteira, b.cpf), Contrato: b.contrato ?? '', Parcela: b.parcela_ref ?? '',
      'Valor da parcela': b.valor ?? '', 'Valor pago': b.valor_pago ?? '',
      'Data do pagamento': data(b.data_pagamento), 'Vencimento original': data(b.vencimento), Situação: 'Pagamento identificado' };
  }

  *linhas(tipo: 'pagos' | 'abertas' | 'baixas', inicio = '', fim = ''): Generator<LinhaRelatorio> {
    if (tipo === 'pagos') {
      for (const { carteira, baixa } of this.pagos.values()) {
        if (inicio && baixa.data_pagamento! < inicio || fim && baixa.data_pagamento! > fim) continue;
        yield this.linhaPago(carteira, baixa);
      }
    } else if (tipo === 'baixas') {
      for (const { carteira, baixa: b } of this.baixas.values()) yield { ...this.base(carteira, b.cpf),
        Contrato: b.contrato ?? '', Parcela: b.parcela_ref ?? '', 'Vencimento original': data(b.vencimento),
        Valor: b.valor ?? '', Situação: 'Baixa sem data de pagamento — conferir no backoffice' };
    } else {
      // Um CPF pode ter pagamentos e outras parcelas abertas: comparar a parcela exata, não o CPF inteiro.
      const quitadas = new Set<string>();
      for (const { carteira, baixa: b } of [...this.pagos.values(), ...this.baixas.values()]) {
        if (b.parcela_ref) quitadas.add(`${carteira}|id|${b.parcela_ref}`);
        if (b.contrato && b.vencimento && b.valor !== null) quitadas.add(`${carteira}|${cpf(b.cpf)}|${b.contrato}|${b.vencimento}|${b.valor}`);
      }
      for (const { carteira, parcela: p } of this.abertas.values()) {
        if (quitadas.has(`${carteira}|id|${p.installment_id}`) || quitadas.has(`${carteira}|${cpf(p.cpf)}|${p.contrato}|${p.vencimento}|${p.valor}`)) continue;
        yield { ...this.base(carteira, p.cpf), Contrato: p.contrato ?? '', Parcela: p.installment_id,
          'Valor da parcela': p.valor ?? '', Vencimento: data(p.vencimento), Situação: 'Sem pagamento identificado nesta parcela no arquivo' };
      }
    }
  }

  resumo(inicio = '', fim = ''): ResumoSftp {
    let pagamentos = 0, valorPago = 0, emAberto = 0;
    const clientes = new Set<string>(), amostra: LinhaRelatorio[] = [];
    for (const linha of this.linhas('pagos', inicio, fim)) {
      pagamentos++; valorPago += Number(linha['Valor pago']); clientes.add(`${linha.Carteira}|${linha.CPF}`);
      if (amostra.length < 30) amostra.push(linha);
    }
    for (const _ of this.linhas('abertas')) emAberto++;
    return { arquivos: this.arquivos, carteiras: [...this.carteiras], pagamentos, clientesPagos: clientes.size,
      valorPago: Math.round(valorPago * 100) / 100, emAberto, baixasSemData: this.baixas.size,
      ignorados: this.ignorados, duplicados: this.duplicados, amostra };
  }
}

// Leitura em blocos: nunca conserva o texto completo dos arquivos grandes.
export async function lerRelatorioSftp(arquivo: Blob, nome: string, relatorio: RelatorioSftp, progresso?: (bytes: number) => void) {
  if (!/\.(csv|txt)$/i.test(nome)) throw new Error('Selecione arquivos .csv ou .txt do SFTP.');
  const decoder = new TextDecoder('windows-1252');
  let restante = '', carteira = '', cabecalho = false;
  const processar = (texto: string) => {
    // O leitor legado conserva só o último cabeçalho: validar cada um antes de agregar.
    for (const linha of texto.split(/\r?\n/)) {
      const campos = linha.replace(/^\uFEFF/, '').split(';');
      if (campos[0] !== '00') continue;
      const novaCarteira = (campos[2] ?? '').trim();
      if (carteira && novaCarteira !== carteira) throw new Error('O arquivo contém mais de uma carteira.');
      carteira = novaCarteira;
    }
    const lido = lerArquivoSftp(texto.replace(/^\uFEFF/, ''));
    if (lido.carteira) {
      if (cabecalho && carteira !== lido.carteira) throw new Error('O arquivo contém mais de uma carteira.');
      carteira = lido.carteira; cabecalho = !!lido.dataLote;
    }
    if (!cabecalho || !carteira) throw new Error('Arquivo fora do layout SFTP UME/Odres: cabeçalho 00 não encontrado.');
    relatorio.adicionar(lido, carteira);
  };
  const bloco = 1024 * 1024;
  for (let offset = 0; offset < arquivo.size; offset += bloco) {
    restante += decoder.decode(await arquivo.slice(offset, offset + bloco).arrayBuffer(), { stream: true });
    const ultimo = restante.lastIndexOf('\n');
    if (ultimo >= 0) { processar(restante.slice(0, ultimo + 1)); restante = restante.slice(ultimo + 1); }
    progresso?.(Math.min(offset + bloco, arquivo.size));
  }
  restante += decoder.decode();
  if (restante.trim()) processar(restante);
  if (!cabecalho) throw new Error('Arquivo vazio ou sem cabeçalho SFTP.');
  relatorio.arquivos.push(nome);
}