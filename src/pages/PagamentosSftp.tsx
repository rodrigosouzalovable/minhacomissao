import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, FileSpreadsheet, Loader2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUserRole } from '@/hooks/useUserRole';
import { CARTEIRAS_SFTP, type ResumoSftp } from '@/lib/sftpRelatorio';
import { ehAcessoSomenteExtratorAmaral } from '@/lib/acessoAmaral';
import { useUserPermissions } from '@/hooks/useUserPermissions';
import SftpUme from './SftpUme';

const dinheiro = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export default function PagamentosSftp() {
  const { isAdmin, loading } = useUserRole();
  const { equipeUme, isLoading: permissoesCarregando } = useUserPermissions();
  const somenteAmaral = ehAcessoSomenteExtratorAmaral(equipeUme);
  const [params, setParams] = useSearchParams();
  const aba = isAdmin && !somenteAmaral && params.get('aba') !== 'extrator' ? 'baixa' : 'extrator';
  const [resumo, setResumo] = useState<ResumoSftp | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [progresso, setProgresso] = useState('');
  const [erro, setErro] = useState('');
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [filtrado, setFiltrado] = useState(false);
  const [periodoAplicado, setPeriodoAplicado] = useState({ inicio: '', fim: '' });
  const worker = useRef<Worker | null>(null);

  useEffect(() => {
    const w = new Worker(new URL('../lib/sftpRelatorio.worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    w.onmessage = ({ data }) => {
      if (data.tipo === 'progresso') setProgresso(`${data.nome}: ${data.percentual}%`);
      if (data.tipo === 'resumo') { setResumo(data.resumo); setOcupado(false); setProgresso(''); }
      if (data.tipo === 'erro') { setErro(data.mensagem); setOcupado(false); setProgresso(''); }
      if (data.tipo === 'excel') {
        const url = URL.createObjectURL(new Blob([data.bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
        const a = document.createElement('a'); a.href = url; a.download = 'pagamentos_sftp.xlsx'; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setOcupado(false); setProgresso(''); toast.success('Excel preparado para download.');
      }
    };
    w.onerror = () => { setErro('Não foi possível processar os arquivos. Tente um arquivo por vez.'); setOcupado(false); };
    return () => { w.terminate(); worker.current = null; };
  }, []);

  const importar = (arquivos: FileList | null) => {
    if (!arquivos?.length || ocupado) return;
    setResumo(null); setErro(''); setOcupado(true); setFiltrado(false); setInicio(''); setFim(''); setPeriodoAplicado({ inicio: '', fim: '' });
    setProgresso('Lendo os arquivos…');
    worker.current?.postMessage({ acao: 'ler', arquivos: Array.from(arquivos), somenteAmaral });
  };
  const filtrar = () => {
    if (inicio && fim && inicio > fim) { setErro('A data inicial deve ser anterior ou igual à final.'); return; }
    setErro(''); setOcupado(true); setFiltrado(true); setPeriodoAplicado({ inicio, fim });
    worker.current?.postMessage({ acao: 'filtrar', inicio, fim });
  };
  const exportar = (completo: boolean) => {
    setErro(''); setOcupado(true); setProgresso('Preparando o Excel. Arquivos grandes podem levar alguns minutos…');
    worker.current?.postMessage({ acao: 'exportar', completo, inicio: periodoAplicado.inicio, fim: periodoAplicado.fim });
  };

  if (loading || permissoesCarregando) return <AppLayout><p className="p-6">Carregando permissões…</p></AppLayout>;
  return <AppLayout>
    <div className="space-y-6 p-4 md:p-6">
      <header><h1 className="text-2xl font-bold">{somenteAmaral ? 'Extrator de pagamentos / Amaral' : 'Pagamentos SFTP'}</h1>
        <p className="text-sm text-muted-foreground">{somenteAmaral ? 'UME, Odres Cred e Aiva · relatórios da equipe Amaral.' : 'UME e Odres Cred · baixa dos acordos e relatórios de pagamentos.'}</p></header>
      <Tabs value={aba} onValueChange={(v) => setParams((p) => { p.set('aba', v); return p; })}>
        {!somenteAmaral && <TabsList>{isAdmin && <TabsTrigger value="baixa">Baixa dos meus acordos</TabsTrigger>}
          <TabsTrigger value="extrator">Extrator de pagamentos / Amaral</TabsTrigger></TabsList>}
        {isAdmin && !somenteAmaral && <TabsContent value="baixa"><SftpUme embedded /></TabsContent>}
        <TabsContent value="extrator" className="space-y-5">
          <Card><CardHeader><CardTitle className="flex items-center gap-2"><FileSpreadsheet className="h-5 w-5" />Importar e separar pagamentos</CardTitle>
            <CardDescription>Selecione os arquivos .csv do SFTP da UME/Aiva e da Odres. Esta opção não altera nenhum acordo.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <label htmlFor="sftp-extrator" className="flex items-center gap-2 text-sm font-medium"><Upload className="h-4 w-4" />Arquivos SFTP para relatório</label>
              <Input id="sftp-extrator" type="file" multiple accept=".csv,.txt" disabled={ocupado} onChange={(e) => { importar(e.target.files); e.target.value = ''; }} />
              <p className="text-xs text-muted-foreground">Até 6 arquivos e 150 MB no total. Leitura no seu computador, sem enviar os arquivos para outra empresa. Ao sair desta página, importe novamente.</p>
              {ocupado && <p role="status" className="flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" />{progresso || 'Processando…'}</p>}
              {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
            </CardContent></Card>
          {resumo && <>
            <div className="rounded-lg border p-4 text-sm"><p className="font-medium">Arquivos lidos</p>
              {resumo.arquivos.map((nome, i) => <p key={`${i}-${nome}`} className="break-all text-muted-foreground">{nome}</p>)}
              <p className="mt-2">{resumo.carteiras.map((c) => `${CARTEIRAS_SFTP[c].equipe} · ${CARTEIRAS_SFTP[c].credor} (${c})`).join(' / ')}</p></div>
            <Card><CardContent className="flex flex-wrap items-end gap-3 pt-5">
              <label className="space-y-1 text-sm">Pagamento a partir de<Input type="date" aria-label="Pagamento a partir de" value={inicio} disabled={ocupado} onChange={(e) => { setInicio(e.target.value); setFiltrado(false); }} /></label>
              <label className="space-y-1 text-sm">Pagamento até<Input type="date" aria-label="Pagamento até" value={fim} disabled={ocupado} onChange={(e) => { setFim(e.target.value); setFiltrado(false); }} /></label>
              <Button variant="outline" disabled={ocupado} onClick={filtrar}>Aplicar período</Button>
              <Button variant="ghost" disabled={ocupado} onClick={() => { setInicio(''); setFim(''); setFiltrado(false); setPeriodoAplicado({ inicio: '', fim: '' }); setOcupado(true); worker.current?.postMessage({ acao: 'filtrar' }); }}><X className="mr-1 h-4 w-4" />Limpar período</Button>
              <p className="w-full text-xs text-muted-foreground">{filtrado ? 'Período aplicado aos pagamentos.' : 'Clique em Aplicar período para atualizar a prévia e o Excel.'} Período em uso: {periodoAplicado.inicio || 'sem início'} a {periodoAplicado.fim || 'sem fim'}. Parcelas em aberto mostram a posição do arquivo, não um histórico do período.</p>
            </CardContent></Card>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[[resumo.pagamentos.toLocaleString('pt-BR'), 'Pagamentos identificados'], [dinheiro(resumo.valorPago), 'Valor efetivamente pago'], [resumo.clientesPagos.toLocaleString('pt-BR'), 'Clientes com pagamento'], [resumo.emAberto.toLocaleString('pt-BR'), 'Parcelas sem pagamento identificado']].map(([valor, titulo]) => <Card key={titulo}><CardContent className="pt-5"><p className="text-2xl font-semibold">{valor}</p><p className="text-xs text-muted-foreground">{titulo}</p></CardContent></Card>)}
            </div>
            <Card><CardHeader><CardTitle>Baixar relatórios</CardTitle><CardDescription>CPF como texto, nome, credor, contrato, valor da parcela, valor pago, data efetiva e vencimento original.</CardDescription></CardHeader>
              <CardContent className="space-y-3"><div className="flex flex-wrap gap-3">
                <Button disabled={ocupado || resumo.pagamentos === 0} onClick={() => exportar(false)}><Download className="mr-2 h-4 w-4" />Baixar Excel de pagos</Button>
                <Button variant="outline" disabled={ocupado} onClick={() => exportar(true)}><Download className="mr-2 h-4 w-4" />Baixar Excel completo</Button></div>
                <p className="text-sm text-muted-foreground">O completo separa pagos, parcelas sem pagamento identificado e {resumo.baixasSemData.toLocaleString('pt-BR')} baixas sem data. Ausência de pagamento no arquivo não comprova que o cliente não pagou. Um cliente pode ter parcelas pagas e abertas.</p>
                {(resumo.ignorados > 0 || resumo.duplicados > 0) && <p className="text-xs text-muted-foreground">{resumo.ignorados} registros de pagamento incompletos ignorados · {resumo.duplicados} pagamentos repetidos deduplicados.</p>}
              </CardContent></Card>
            <Card><CardHeader><CardTitle>Prévia dos pagos</CardTitle><CardDescription>Primeiros 30 registros. O Excel inclui todos os registros do período aplicado.</CardDescription></CardHeader>
              <CardContent><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b">{['CPF', 'Nome', 'Credor', 'Valor da parcela', 'Valor pago', 'Data do pagamento'].map((c) => <th key={c} className="p-2">{c}</th>)}</tr></thead>
                <tbody>{resumo.amostra.map((linha, i) => <tr key={i} className="border-b">{['CPF', 'Nome', 'Credor', 'Valor da parcela', 'Valor pago', 'Data do pagamento'].map((c) => <td key={c} className="p-2">{c.startsWith('Valor') && typeof linha[c] === 'number' ? dinheiro(linha[c] as number) : linha[c]}</td>)}</tr>)}</tbody></table>
                {!resumo.amostra.length && <p className="py-4 text-sm text-muted-foreground">Nenhum pagamento identificado neste período.</p>}</div></CardContent></Card>
          </>}
        </TabsContent>
      </Tabs>
    </div>
  </AppLayout>;
}