import { lerRelatorioSftp, RelatorioSftp } from './sftpRelatorio';

let relatorio: RelatorioSftp | null = null;
self.onmessage = async ({ data }) => {
  try {
    if (data.acao === 'ler') {
      relatorio = null;
      const novo = new RelatorioSftp(data.somenteAmaral === true);
      const arquivos = data.arquivos as File[];
      if (!arquivos.length || arquivos.length > 6 || arquivos.reduce((s, f) => s + f.size, 0) > 150 * 1024 * 1024) {
        throw new Error('Selecione até seis arquivos, somando no máximo 150 MB.');
      }
      for (const arquivo of arquivos) await lerRelatorioSftp(arquivo, arquivo.name, novo,
        (bytes) => self.postMessage({ tipo: 'progresso', nome: arquivo.name, percentual: Math.round(bytes / arquivo.size * 100) }));
      relatorio = novo;
      self.postMessage({ tipo: 'resumo', resumo: novo.resumo() });
    } else if (data.acao === 'filtrar') {
      if (!relatorio) throw new Error('Importe os arquivos primeiro.');
      self.postMessage({ tipo: 'resumo', resumo: relatorio.resumo(data.inicio, data.fim) });
    } else if (data.acao === 'exportar') {
      if (!relatorio) throw new Error('Importe os arquivos primeiro.');
      const XLSX = await import('xlsx');
      const wb = XLSX.utils.book_new();
      const tipos = data.completo ? ['pagos', 'abertas', 'baixas'] as const : ['pagos'] as const;
      const nomes = { pagos: 'Pagos', abertas: 'Sem pagamento identificado', baixas: 'Baixas sem data' };
      for (const tipo of tipos) {
        const ws = XLSX.utils.aoa_to_sheet([]);
        let lote: Record<string, string | number>[] = [], primeira = true;
        const adicionar = () => {
          if (!lote.length) return;
          XLSX.utils.sheet_add_json(ws, lote, { origin: primeira ? 0 : -1, skipHeader: !primeira });
          primeira = false; lote = [];
        };
        for (const linha of relatorio.linhas(tipo, data.inicio, data.fim)) {
          lote.push(linha); if (lote.length === 5000) adicionar();
        }
        adicionar();
        if (primeira) XLSX.utils.sheet_add_aoa(ws, [['Nenhum registro neste relatório']]);
        ws['!cols'] = Array.from({ length: 13 }, () => ({ wch: 22 }));
        XLSX.utils.book_append_sheet(wb, ws, nomes[tipo]);
      }
      const bytes = XLSX.write(wb, { type: 'array', bookType: 'xlsx', compression: true }) as ArrayBuffer;
      self.postMessage({ tipo: 'excel', bytes }, { transfer: [bytes] });
    }
  } catch (erro) {
    self.postMessage({ tipo: 'erro', mensagem: erro instanceof Error ? erro.message : 'Falha na leitura do arquivo.' });
  }
};