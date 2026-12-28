import { useEffect, useState } from 'react';
import { useTetoUmeEquipe } from '@/hooks/useTetoUmeEquipe';
import { filtrarParcelasPorTeto } from '@/lib/umeTetoEquipe';
import { invokeErrorMessage } from '@/lib/invokeErrorMessage';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, RefreshCw, Copy, Send, Barcode, Settings2, ChevronDown, ChevronUp, AlarmClock, FileCheck2 } from 'lucide-react';
import { toast } from 'sonner';
import { Textarea } from '@/components/ui/textarea';
import { preencherModelo, estenderParcelasUme, carregarOpcoes, opcoesDeJson, filtrarTextoPadrao, finalizarMensagemProposta, modeloDoCredor, CREDORES_PROPOSTA, type CredorProposta, type ModeloCredor, type DadosProposta, type OpcoesProposta } from '@/lib/umePropostaModelo';
import { ConfigurarModeloUmeDialog } from './ConfigurarModeloUmeDialog';
import { UmeLoginBox, type SessaoUmeAtendente } from './UmeLoginBox';
import { identificarCredorPorCpf } from '@/lib/credorPorCpf';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AcordoUmeApiDialog } from './AcordoUmeApiDialog';
import { AbrirAcordoCliente } from './AbrirAcordoCliente';
import { opcoesLancamentoSemJurosUme, propostaDaCalculadora } from '@/lib/umeAcordoApi';
import type { PropostaPortal } from '@/lib/umePropostaPortal';

interface ParcelaAtualizada {
  boleto: BoletoUme;
  atrasada: boolean;
  nome: string;
  origem?: 'acordo' | 'compra_original';
  contrato?: string | null;
  parcela: { numero: number; total: number; valorOriginal: number | null; vencimentoOriginal: string | null };
}

function textoParcelaAtualizada(p: ParcelaAtualizada) {
  const primeiro = (p.nome || '').split(' ')[0];
  return [
    `Olá${primeiro ? `, ${primeiro}` : ''}! Segue a sua *${p.origem === 'compra_original' ? `parcela em aberto da sua compra${p.contrato ? ` (contrato ${p.contrato})` : ''}` : `parcela ${p.parcela.numero} de ${p.parcela.total}`}*${p.atrasada ? ' atualizada' : ''} para pagamento:`,
    '',
    `💰 *Valor:* ${fmt(p.boleto.valor)}`,
    `📅 *Vencimento:* ${fmtData(p.boleto.vencimento)}`,
    '',
    p.boleto.pixCode ? `🔑 *PIX copia e cola:*\n${p.boleto.pixCode}` : null,
    p.boleto.invoiceUrl ? `\n📄 *Boleto (PDF):* ${p.boleto.invoiceUrl}` : null,
    '',
    'Qualquer dúvida, estou à disposição!',
  ].filter((l) => l !== null).join('\n');
}

const NOME_TABELA = { padrao: 'Tabela Padrão', especial: 'Desconto Especial', sem_juros_10: 'Sem Juros + 10%' } as const;

function dadosProposta(c: Consulta, tabela: 'padrao' | 'especial' | 'sem_juros_10', teto: number): DadosProposta | null {
  const t = tabelaDe(c, tabela, teto);
  if (!t) return null;
  return {
    nome: c.nome, cpf: formatCpf(soDigitos(c.cpf)), diasAtraso: c.diasAtraso, fase: c.fase,
    totalSemJuros: c.valorSemJuros, totalComJuros: c.valorComJuros,
    totalProposta: tabela === 'sem_juros_10' ? c.valorSemJuros : (c.valorComJuros ?? c.valorSemJuros ?? null),
    avista: t.parcelas.find((p) => p.parcelas === 1)?.valorParcela ?? null,
    parcelas: t.parcelas, tabela: NOME_TABELA[tabela],
  };
}

interface BoletoUme {
  invoiceId: string;
  valor: number | null;
  vencimento: string;
  pixCode: string;
  invoiceUrl: string;
  pixQrCodeUrl: string;
  ambiente: 'dev' | 'prd';
}

const dataParaInput = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const vencimentoPadrao = () => {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return dataParaInput(d);
};
const fmtData = (iso: string) => {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
};

function textoBoleto(b: BoletoUme, nome: string) {
  const primeiro = (nome || '').split(' ')[0];
  return [
    `Olá${primeiro ? `, ${primeiro}` : ''}! Segue seu boleto para pagamento:`,
    '',
    `💰 *Valor:* ${fmt(b.valor)}`,
    `📅 *Vencimento:* ${fmtData(b.vencimento)}`,
    '',
    b.pixCode ? `🔑 *PIX copia e cola:*\n${b.pixCode}` : null,
    b.invoiceUrl ? `\n📄 *Boleto (PDF):* ${b.invoiceUrl}` : null,
    '',
    'Qualquer dúvida, estou à disposição!',
  ].filter((l) => l !== null).join('\n');
}

interface Parcela { parcelas: number; valorParcela: number }
interface Tabela { parcelas: Parcela[]; totalAte3x: number | null; total4xMais: number | null }
interface Consulta {
  encontrado: boolean;
  cpf: string;
  borrowerId: string;
  telefone: string;
  nome: string;
  diasAtraso: number | null;
  fase: string;
  limiteTotal: number | null;
  valorSemJuros: number | null;
  valorComJuros: number | null;
  padrao: Tabela;
  especial: Tabela;
  perfil?: 'essencial' | 'completo';
}

const fmt = (v: number | null | undefined) =>
  v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 2 });

const soDigitos = (v: string) => (v || '').replace(/\D/g, '');
const formatCpf = (d: string) =>
  d.length === 11 ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : d;

type TabelaKey = 'padrao' | 'especial' | 'sem_juros_10';

const PARCELAS_SEM_JUROS_10 = [1, 2, 4, 6, 8, 10, 12, 14, 16, 18];

const round2 = (v: number) => Math.round(v * 100) / 100;

function baseSemJuros10(c: Consulta): number | null {
  return c.valorSemJuros == null ? null : round2(c.valorSemJuros * 1.1);
}

function tabelaSemJuros10(c: Consulta): Tabela | null {
  const base = baseSemJuros10(c);
  if (base == null || c.valorSemJuros == null) return null;
  return {
    parcelas: PARCELAS_SEM_JUROS_10.map((n) => ({
      parcelas: n,
      valorParcela: n === 1 ? round2(c.valorSemJuros) : round2(base / n),
    })),
    totalAte3x: null,
    total4xMais: null,
  };
}

function tabelaDe(c: Consulta, tabela: TabelaKey, teto: number): Tabela | null {
  const base = tabelaDeSemTeto(c, tabela);
  if (!base) return base;
  return { ...base, parcelas: filtrarParcelasPorTeto(base.parcelas, teto) };
}

function tabelaDeSemTeto(c: Consulta, tabela: TabelaKey): Tabela | null {
  if (tabela === 'sem_juros_10') return tabelaSemJuros10(c);
  const t = tabela === 'especial' ? c.especial : c.padrao;
  if (!t || t.parcelas.length === 0) return t;
  return { ...t, parcelas: estenderParcelasUme(t.parcelas, t.total4xMais) };
}

/** Tabela só é utilizável quando tem ao menos uma parcela com valor. */
function tabelaComParcelas(c: Consulta, tabela: TabelaKey, teto: number): Tabela | null {
  const t = tabelaDe(c, tabela, teto);
  return t && t.parcelas.length > 0 ? t : null;
}

function textoProposta(c: Consulta, tabela: TabelaKey, teto: number) {
  const t = tabelaDe(c, tabela, teto);
  if (!t) return '';

  const avista = t.parcelas.find((p) => p.parcelas === 1)?.valorParcela ?? null;
  const total = tabela === 'sem_juros_10' ? c.valorSemJuros : (c.valorComJuros ?? c.valorSemJuros ?? null);
  const opcoes = t.parcelas.filter((p) => p.parcelas >= 2 && p.parcelas % 2 === 0 && p.valorParcela >= 100);
  const nome = (c.nome || '').split(' ')[0];
  return [
    `Olá${nome ? `, ${nome}` : ''}! Localizei seu débito${total ? ` no valor total de ${fmt(total)}` : ''}.`,
    '',
    `💵 *À vista:* ${fmt(avista)}`,
    opcoes.length ? '' : null,
    opcoes.length ? '📄 *Parcelado:*' : null,
    ...opcoes.map((p) => `• ${p.parcelas}x de ${fmt(p.valorParcela)}`),
    opcoes.length ? '' : null,
    opcoes.length ? '✅ São parcelas MENSAIS, não quinzenais.' : null,
    '',
    '*Qual opção fica melhor para você?*',
  ].filter((l) => l !== null).join('\n');
}

export function ConsultaUmeDialog({
  open,
  onOpenChange,
  cpfInicial,
  onEnviar,
  conversaId = null,
  folderId = null,
  podeDefinirTeto = false,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  cpfInicial?: string | null;
  onEnviar?: (texto: string) => void;
  conversaId?: string | null;
  folderId?: string | null;
  podeDefinirTeto?: boolean;
}) {
  void folderId;
  void podeDefinirTeto; // Server authorization is authoritative for both entry points.
  const configTeto = useTetoUmeEquipe(open);
  const teto = configTeto.data?.max_parcelas ?? 0;
  const tetoEquipe = configTeto.data?.max_parcelas_equipe ?? teto;
  const tetoPronto = !!configTeto.data && !configTeto.isError;
  const podeEditarTeto = tetoPronto && configTeto.data?.pode_editar === true;
  const [tetoEdit, setTetoEdit] = useState('');
  const salvandoTeto = configTeto.salvar.isPending;
  useEffect(() => { setTetoEdit(tetoEquipe ? String(tetoEquipe) : ''); }, [tetoEquipe]);
  const salvarTeto = async () => {
    const n = Number(tetoEdit);
    if (!Number.isInteger(n) || n < 1 || n > 18) { toast.error('Informe um número entre 1 e 18'); return; }
    try {
      await configTeto.salvar.mutateAsync(n);
      toast.success(`Máximo de ${n}x definido — vale somente para sua equipe`);
    } catch {
      toast.error('Não foi possível salvar o limite da sua equipe');
    }
  };
  const [cpf, setCpf] = useState('');
  const [sessaoUme, setSessaoUme] = useState<SessaoUmeAtendente | null>(null);
  const semLogin = !sessaoUme;
  const exigirLogin = () => { if (semLogin) { toast.error('Faça login na UME para enviar.'); return true; } return false; };
  const tratarLogin = (d: any) => { if (d?.error === 'login_ume') setSessaoUme(null); };
  const [loading, setLoading] = useState(false);
  const [consulta, setConsulta] = useState<Consulta | null>(null);
  const [tabela, setTabela] = useState<TabelaKey>('padrao');
  const [erro, setErro] = useState('');
  const [loadingTabelas, setLoadingTabelas] = useState(false);
  const [boleto, setBoleto] = useState<BoletoUme | null>(null);
  const [boletoLoading, setBoletoLoading] = useState(false);
  const [vencimentoBoleto, setVencimentoBoleto] = useState(vencimentoPadrao);
  const [configOpen, setConfigOpen] = useState(false);
  const [acordoOpen, setAcordoOpen] = useState(false);
  const [propostaAcordo, setPropostaAcordo] = useState<PropostaPortal | null>(null);
  const [parcelasAcordo, setParcelasAcordo] = useState<number | null>(null);
  const [credor, setCredor] = useState<CredorProposta>('ume');
  const [modelos, setModelos] = useState<Partial<Record<CredorProposta, ModeloCredor>>>({});
  const { texto: modelo, opcoes } = modeloDoCredor(modelos, credor);
  const setModelo = (t: string | null) => setModelos((m) => ({ ...m, [credor]: { ...modeloDoCredor(m, credor), texto: t } }));
  const setOpcoes = (o: OpcoesProposta) => setModelos((m) => ({ ...m, [credor]: { ...modeloDoCredor(m, credor), opcoes: o } }));

  useEffect(() => {
    if (!open) return;
    let ativo = true;
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const local = carregarOpcoes(u.user.id);
      const { data } = await supabase.from('ume_proposta_modelos').select('texto, opcoes, credor').eq('user_id', u.user.id);
      if (!ativo) return;
      const mapa: Partial<Record<CredorProposta, ModeloCredor>> = { ume: { texto: null, opcoes: local } };
      for (const r of (data || []) as any[]) {
        mapa[r.credor as CredorProposta] = { texto: r.texto || null, opcoes: opcoesDeJson(r.opcoes) ?? (r.credor === 'ume' ? local : carregarOpcoes(null)) };
      }
      setModelos(mapa);
    })();
    return () => { ativo = false; };
  }, [open]);

  const textoFinal = (c: Consulta) => {
    const d = modelo ? dadosProposta(c, tabela, teto) : null;
    return finalizarMensagemProposta(d && modelo ? preencherModelo(modelo, d, opcoes) : filtrarTextoPadrao(textoProposta(c, tabela, teto), opcoes));
  };

  const [previa, setPrevia] = useState('');
  const [previaAberta, setPreviaAberta] = useState(false);
  const [parcelaLoading, setParcelaLoading] = useState(false);
  const [parcelaAtual, setParcelaAtual] = useState<ParcelaAtualizada | null>(null);
  const [textoParcela, setTextoParcela] = useState('');

  const [vencParcela, setVencParcela] = useState('');
  const [dataUme, setDataUme] = useState<{ pedida: string; devolvida: string } | null>(null);
  const [aceitouData, setAceitouData] = useState(false);
  const atualizarParcelaAtraso = async (vencimento?: string) => {
    const digitos = soDigitos(cpf);
    if (digitos.length !== 11) { toast.error('Informe um CPF com 11 dígitos'); return; }
    if (exigirLogin()) return;
    setParcelaLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('ume-parcela-atraso', { body: vencimento ? { cpf: digitos, vencimento, conversaId } : { cpf: digitos, conversaId } });
      if (error) throw error;
      if (!(data as any)?.success) { tratarLogin(data); throw new Error((data as any)?.message || 'Falha ao atualizar a parcela'); }
      const p = data as ParcelaAtualizada;
      setParcelaAtual(p);
      setVencParcela(String(p.boleto.vencimento || '').slice(0, 10));
      setTextoParcela(textoParcelaAtualizada(p));
      const devolvido = String(p.boleto.vencimento || '').slice(0, 10);
      setAceitouData(false);
      setDataUme(vencimento && devolvido !== vencimento ? { pedida: vencimento, devolvida: devolvido } : null);
      if (vencimento && devolvido !== vencimento) toast.warning(`A UME gerou a cobrança para ${fmtData(devolvido)}, não para ${fmtData(vencimento)}. Confira antes de enviar.`);
      else if (vencimento) toast.success('Valor recalculado pela UME para a nova data');
      if ((p.boleto as { contaEmpresa?: boolean }).contaEmpresa) toast.info("A UME não liberou o mesmo dia no seu login; o boleto de hoje foi emitido pela conta da empresa.");
    } catch (e) {
      toast.error(String((e as Error)?.message || e));
    } finally {
      setParcelaLoading(false);
    }
  };
  const vencGerado = String(parcelaAtual?.boleto.vencimento || '').slice(0, 10);
  const dataPendente = !!parcelaAtual && !!vencParcela && vencParcela !== vencGerado;
  useEffect(() => {
    if (!dataPendente || parcelaLoading) return;
    const t = setTimeout(() => void atualizarParcelaAtraso(vencParcela), 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vencParcela, vencGerado]);
  useEffect(() => {
    if (consulta) setPrevia(textoFinal(consulta));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consulta, tabela, modelos, credor, teto]);

  const gerarBoleto = async () => {
    const digitos = soDigitos(cpf);
    if (digitos.length !== 11) {
      toast.error('Informe um CPF com 11 dígitos');
      return;
    }
    if (exigirLogin()) return;
    setBoletoLoading(true);
    setBoleto(null);
    try {
      const { data, error } = await supabase.functions.invoke('ume-boleto', {
        body: { acao: 'gerar', cpf: digitos, vencimento: vencimentoBoleto, origem: 'atendente', conversaId },
      });
      if (error) throw error;
      if (!(data as any)?.success) {
        tratarLogin(data);
        throw new Error((data as any)?.message || (data as any)?.error || 'Falha ao gerar o boleto');
      }
      setBoleto((data as any).boleto as BoletoUme);
      toast.success('Boleto gerado pela API oficial da UME');
    } catch (e) {
      toast.error(String((e as Error)?.message || e));
    } finally {
      setBoletoLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const inicial = soDigitos(cpfInicial || '');
    setCpf(inicial);
    setConsulta(null);
    setErro('');
    setAcordoOpen(false);
    setPropostaAcordo(null);
    setCredor('ume');
    if (inicial.length === 11 && tetoPronto) {
      void consultar(inicial, false);
      void identificarCredorPorCpf(inicial).then((r) => { if (r?.tipo === 'unico' && r.empresa === 'odres_cred') setCredor('odres_cred'); });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cpfInicial, tetoPronto]);

  const consultar = async (valor: string, forcar: boolean, perfil: 'essencial' | 'completo' = 'essencial') => {
    if (!tetoPronto) return;
    const digitos = soDigitos(valor);
    if (digitos.length !== 11) {
      toast.error('Informe um CPF com 11 dígitos');
      return;
    }
    setLoading(true);
    setErro('');
    try {
      const { data, error } = await supabase.functions.invoke('consultar-ume-desconto', {
        body: { cpf: digitos, forcar, perfil, conversaId },
      });
      if (error) throw error;
      if ((data as any)?.error === 'layout_ume_mudou') {
        setErro('O layout do relatório da UME mudou. O administrador já foi avisado.');
        setConsulta(null);
        return;
      }
      if (!(data as any)?.success) {
        const mensagem = (data as any)?.error === 'ume_timeout'
          ? 'A consulta da UME demorou mais que o esperado. Tente novamente.'
          : ((data as any)?.message || (data as any)?.error || 'Falha na consulta');
        throw new Error(mensagem);
      }
      const c = (data as any).consulta as Consulta;
      const preferida = (data as any).tabelaPadraoConfig as TabelaKey | undefined;
      // Se a tabela configurada não pode ser calculada (sem "total sem juros"),
      // cai para a tabela padrão em vez de deixar a calculadora em branco.
      const escolhida: TabelaKey = preferida && tabelaComParcelas(c, preferida, teto)
        ? preferida
        : tabelaComParcelas(c, 'padrao', teto) ? 'padrao' : 'especial';
      // No perfil essencial as tabelas Padrão/Especial não vêm na resposta;
      // se a escolhida precisa delas e veio vazia, refaz a consulta completa.
      if (
        c.encontrado &&
        c.perfil === 'essencial' &&
        escolhida !== 'sem_juros_10' &&
        !tabelaComParcelas(c, escolhida, teto)
      ) {
        await consultar(digitos, forcar, 'completo');
        return;
      }
      setTabela(escolhida);
      setConsulta(c);
      if (!c.encontrado) setErro('CPF não localizado na base da UME.');

    } catch (e) {
      setErro(await invokeErrorMessage(e, {
        preferMessage: true,
        fallback: 'Não foi possível consultar a UME agora. Tente novamente.',
      }));
      setConsulta(null);
    } finally {
      setLoading(false);
    }
  };

  const selecionarTabela = async (proxima: TabelaKey) => {
    if (proxima === 'sem_juros_10' || consulta?.perfil !== 'essencial') {
      setTabela(proxima);
      return;
    }
    setLoadingTabelas(true);
    try {
      await consultar(cpf, false, 'completo');
      setTabela(proxima);
    } finally {
      setLoadingTabelas(false);
    }
  };

  const t = consulta && tetoPronto ? tabelaComParcelas(consulta, tabela, teto) : null;
  const base10 = consulta ? baseSemJuros10(consulta) : null;
  const opcoesAcordo = tabela === 'sem_juros_10' && t
    ? opcoesLancamentoSemJurosUme(consulta.valorSemJuros, teto)
    : (t?.parcelas ?? []).filter((p) => p.parcelas === 1 || p.valorParcela >= 100);
  const numeroAcordo = opcoesAcordo.some((p) => p.parcelas === parcelasAcordo) ? parcelasAcordo! : opcoesAcordo[0]?.parcelas ?? null;
  const opcaoAcordo = opcoesAcordo.find((p) => p.parcelas === numeroAcordo) ?? null;
  const totalAcordo = consulta && opcaoAcordo
    ? tabela === 'sem_juros_10'
      ? opcaoAcordo.parcelas === 1 ? consulta.valorSemJuros : base10
      : (opcaoAcordo.parcelas <= 3 ? t?.totalAte3x : t?.total4xMais) ?? round2(opcaoAcordo.valorParcela * opcaoAcordo.parcelas)
    : null;
  const abrirLancamento = () => {
    if (!consulta || !opcaoAcordo || totalAcordo == null) return;
    setPropostaAcordo(propostaDaCalculadora({
      cpf: consulta.cpf,
      credor,
      opcao: { parcelas: opcaoAcordo.parcelas, valorParcela: opcaoAcordo.valorParcela, total: totalAcordo },
    }));
    setAcordoOpen(true);
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Consulta UME — calculadora de desconto</DialogTitle>
        </DialogHeader>
        <AbrirAcordoCliente open={open} cpf={soDigitos(cpf) === soDigitos(consulta?.cpf || cpfInicial || '') ? cpf : ''} />
        {podeEditarTeto ? (
          <div className="flex flex-wrap items-center gap-2 rounded-md border p-2 text-sm">
            <span className="font-medium">Máximo de parcelas (sua equipe):</span>
            <Input aria-label="Máximo de parcelas da sua equipe" type="number" min={1} max={18} value={tetoEdit} onChange={(e) => setTetoEdit(e.target.value)} className="h-8 w-20" />
            <span className="text-muted-foreground">x</span>
            <Button size="sm" variant="outline" disabled={salvandoTeto || Number(tetoEdit) === tetoEquipe} onClick={() => void salvarTeto()}>
              {salvandoTeto ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar'}
            </Button>
            <span className="text-xs text-muted-foreground">Vale para todas as caixas da sua equipe, sem alterar a outra operação.{teto < tetoEquipe ? ` Seu envio manual fica limitado a ${teto}x.` : ''}</span>
          </div>
        ) : tetoPronto ? (
          <p className="text-xs text-muted-foreground">Parcelamento disponível para você: até {teto}x.</p>
        ) : null}

        {!tetoPronto && <p className="text-sm text-muted-foreground">{configTeto.isError ? 'Não foi possível carregar o limite da sua equipe.' : 'Carregando limite da sua equipe…'}</p>}
        {configTeto.isError && <Button variant="outline" onClick={() => void configTeto.refetch()}>Tentar carregar limite novamente</Button>}
        <UmeLoginBox open={open} sessao={sessaoUme} onSessao={setSessaoUme} />

        <div className="flex items-center gap-2">
          <Input
            aria-label="CPF para consulta UME"
            value={formatCpf(soDigitos(cpf))}
            onChange={(e) => setCpf(soDigitos(e.target.value).slice(0, 11))}
            onKeyDown={(e) => { if (e.key === 'Enter') void consultar(cpf, false); }}
            placeholder="000.000.000-00"
            className="max-w-[190px]"
          />
          <Button onClick={() => void consultar(cpf, false)} disabled={loading || !tetoPronto}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span className="ml-2">Consultar</span>
          </Button>
          {consulta?.encontrado && (
            <Button variant="outline" onClick={() => void consultar(cpf, true)} disabled={loading || !tetoPronto} title="Atualizar ignorando o cache">
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}
        </div>

        {erro && <div className="rounded border border-destructive/40 bg-destructive/10 p-3 text-sm">{erro}</div>}

        {consulta?.encontrado && !t && (
          <div className="space-y-3 rounded border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            <p>
              A tabela <strong>{tabela === 'sem_juros_10' ? 'Sem Juros + 10%' : tabela === 'especial' ? 'Desconto Especial' : 'Padrão'}</strong> não
              pode ser calculada para este CPF (a UME não devolveu os valores necessários). Escolha outra tabela abaixo.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => void selecionarTabela('padrao')}>Tabela Padrão</Button>
              <Button size="sm" variant="outline" onClick={() => void selecionarTabela('especial')}>Desconto Especial</Button>
              <Button size="sm" variant="outline" disabled={base10 == null} onClick={() => setTabela('sem_juros_10')}>Sem Juros + 10%</Button>
            </div>
          </div>
        )}

        {consulta?.encontrado && t && (

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 text-sm">
              <div><div className="text-xs text-muted-foreground">Nome</div><div className="font-medium">{consulta.nome || '—'}</div></div>
              <div><div className="text-xs text-muted-foreground">ID</div><div className="font-medium">{consulta.borrowerId || '—'}</div></div>
              <div><div className="text-xs text-muted-foreground">Telefone</div><div className="font-medium">{consulta.telefone || '—'}</div></div>
              <div><div className="text-xs text-muted-foreground">Atraso</div><div className="font-medium">{consulta.diasAtraso ?? '—'} dias</div></div>
              <div className="col-span-2"><div className="text-xs text-muted-foreground">Fase</div><div className="font-medium">{consulta.fase || '—'}</div></div>
              <div><div className="text-xs text-muted-foreground">Limite total</div><div className="font-medium">{fmt(consulta.limiteTotal)}</div></div>
              <div><div className="text-xs text-muted-foreground">Total sem juros</div><div className="font-medium">{fmt(consulta.valorSemJuros)}</div></div>
              <div><div className="text-xs text-muted-foreground">Total com juros</div><div className="font-medium">{fmt(consulta.valorComJuros)}</div></div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Button size="sm" variant={tabela === 'padrao' ? 'default' : 'outline'} disabled={loadingTabelas} onClick={() => void selecionarTabela('padrao')}>Tabela Padrão</Button>
              <Button size="sm" variant={tabela === 'especial' ? 'default' : 'outline'} disabled={loadingTabelas} onClick={() => void selecionarTabela('especial')}>Desconto Especial</Button>
              <Button
                size="sm"
                variant={tabela === 'sem_juros_10' ? 'default' : 'outline'}
                onClick={() => setTabela('sem_juros_10')}
                disabled={base10 == null}
                title={base10 == null ? 'Total sem juros indisponível' : undefined}
              >
                Sem Juros + 10%
              </Button>
              {loadingTabelas && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-label="Carregando tabela" />}
            </div>

            <div className="rounded border">
              <div className="flex items-center justify-between border-b px-3 py-2 text-sm">
                <span className="font-medium">Parcelamento</span>
                <span className="flex gap-2 text-xs text-muted-foreground">
                  {tabela === 'sem_juros_10' ? (
                    <Badge variant="secondary">Total com +10%: {fmt(base10)}</Badge>
                  ) : (
                    <>
                      <Badge variant="secondary">Até 3x: {fmt(t?.totalAte3x)}</Badge>
                      <Badge variant="secondary">4x ou mais: {fmt(t?.total4xMais)}</Badge>
                    </>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-1 p-3 text-sm sm:grid-cols-3">
                {t.parcelas.map((p) => (
                  <div key={p.parcelas} className="flex justify-between">
                    <span className={p.parcelas === 1 ? 'font-semibold' : ''}>{p.parcelas === 1 ? 'À vista' : `${p.parcelas}x`}</span>
                    <span className={p.valorParcela < 100 && p.parcelas > 1 ? 'text-muted-foreground line-through' : 'font-medium'}>{fmt(p.valorParcela)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">Credor da proposta:</span>
                {CREDORES_PROPOSTA.map((c) => (
                  <Button key={c.valor} size="sm" className="h-7" variant={credor === c.valor ? 'default' : 'outline'} aria-pressed={credor === c.valor} onClick={() => setCredor(c.valor)}>{c.nome}</Button>
                ))}
              </div>
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2" aria-expanded={previaAberta} onClick={() => setPreviaAberta((v) => !v)}>
                {previaAberta ? <ChevronUp className="mr-1 h-4 w-4" /> : <ChevronDown className="mr-1 h-4 w-4" />}
                {previaAberta ? 'Ocultar prévia da mensagem' : 'Ver prévia da mensagem'}
              </Button>
              {previaAberta && (
                <>
                  <Textarea rows={8} value={previa} onChange={(e) => setPrevia(e.target.value)} aria-label="Prévia da mensagem" />
                  <p className="text-xs text-muted-foreground">É exatamente isso que será enviado. Você pode ajustar antes de enviar.</p>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-end gap-2 rounded border p-3">
              <div className="space-y-1">
                <Label className="text-xs">Opção para lançar</Label>
                <Select value={numeroAcordo ? String(numeroAcordo) : ''} onValueChange={(v) => setParcelasAcordo(Number(v))}>
                  <SelectTrigger className="w-[170px]" aria-label="Opção para lançar"><SelectValue placeholder="Escolha as parcelas" /></SelectTrigger>
                  <SelectContent>{opcoesAcordo.map((p) => <SelectItem key={p.parcelas} value={String(p.parcelas)}>{p.parcelas === 1 ? `À vista — ${fmt(p.valorParcela)}` : `${p.parcelas}x de ${fmt(p.valorParcela)}`}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <Button onClick={abrirLancamento} disabled={!opcaoAcordo || totalAcordo == null}>
                <FileCheck2 className="mr-2 h-4 w-4" /> Lançar acordo pela API
              </Button>
              <p className="w-full text-xs text-muted-foreground">Simulação e confirmação obrigatórias. Nenhum acordo, boleto ou mensagem é feito automaticamente.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(previa);
                  toast.success('Proposta copiada');
                }}
              >
                <Copy className="mr-2 h-4 w-4" /> Copiar proposta
              </Button>
              {onEnviar && (
                <Button
                  disabled={semLogin}
                  title={semLogin ? 'Faça login na UME para enviar' : undefined}
                  onClick={() => {
                    if (exigirLogin()) return;
                    if (!previa.trim()) { toast.error('A mensagem está vazia'); return; }
                    onEnviar(previa);
                    onOpenChange(false);
                  }}
                >
                  <Send className="mr-2 h-4 w-4" /> Enviar na conversa
                </Button>
              )}
              <Button variant="outline" size="icon" title="Configurar mensagem" aria-label="Configurar mensagem" onClick={() => setConfigOpen(true)}>
                <Settings2 className="h-4 w-4" />
              </Button>
              <Button variant="outline" title="Enviar parcela em atraso ou a próxima a vencer (API UME)" onClick={() => void atualizarParcelaAtraso()} disabled={parcelaLoading || semLogin}>
                {parcelaLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <AlarmClock className="mr-2 h-4 w-4" />}
                Parcela (atraso / a vencer)
              </Button>
              <AlertDialog open={!!parcelaAtual} onOpenChange={(v) => { if (!v) setParcelaAtual(null); }}>
                <AlertDialogContent className="max-w-lg">
                  <AlertDialogHeader>
                    <AlertDialogTitle>{parcelaAtual?.origem === 'compra_original' ? `Aprovar envio — compra original${parcelaAtual?.contrato ? ` (contrato ${parcelaAtual.contrato})` : ''}` : `Aprovar envio da parcela ${parcelaAtual?.parcela.numero} de ${parcelaAtual?.parcela.total}`}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {parcelaAtual?.atrasada ? 'Parcela em atraso, atualizada pela UME.' : 'Próxima parcela a vencer.'}
                      {parcelaAtual?.parcela.vencimentoOriginal ? <>{' '}Original: {fmt(parcelaAtual?.parcela.valorOriginal)} em {fmtData(String(parcelaAtual.parcela.vencimentoOriginal))}.</> : ' Valor calculado direto pela UME.'}
                      {parcelaAtual?.boleto.ambiente === 'dev' ? ' (ambiente de testes)' : ''}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  {parcelaAtual && (
                    <div className="grid grid-cols-2 gap-3 rounded border p-3 text-sm">
                      <div><span className="text-xs text-muted-foreground">Valor real do boleto/PIX</span><div className="text-lg font-semibold">{fmt(parcelaAtual.boleto.valor)}</div></div>
                      <div><span className="text-xs text-muted-foreground">Vencimento</span><div className="text-lg font-semibold">{fmtData(parcelaAtual.boleto.vencimento)}</div></div>
                      <div className="col-span-2 flex flex-wrap items-end gap-2">
                        <div><span className="text-xs text-muted-foreground">Alterar vencimento</span>
                          <Input type="date" value={vencParcela} min={dataParaInput(new Date())} onChange={(e) => setVencParcela(e.target.value)} className="w-[160px]" aria-label="Nova data de vencimento" /></div>
                        <Button size="sm" variant="outline" disabled={parcelaLoading || !vencParcela || vencParcela === String(parcelaAtual.boleto.vencimento).slice(0, 10)} onClick={() => void atualizarParcelaAtraso(vencParcela)}>
                          {parcelaLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />} Recalcular
                        </Button>
                      </div>
                      {(dataPendente || parcelaLoading) && <p className="col-span-2 text-xs text-destructive">Gerando a cobrança para a nova data. O envio fica liberado quando o valor e o PIX forem atualizados.</p>}
                      {dataUme && !dataPendente && !parcelaLoading && (
                        <label className="col-span-2 flex items-start gap-2 rounded border border-destructive/50 p-2 text-xs text-destructive">
                          <input type="checkbox" className="mt-0.5" checked={aceitouData} onChange={(e) => setAceitouData(e.target.checked)} />
                          <span>A UME só liberou esta cobrança para {fmtData(dataUme.devolvida)}, não para {fmtData(dataUme.pedida)}. Marque para enviar mesmo assim nessa data.</span>
                        </label>
                      )}
                      {parcelaAtual.boleto.invoiceUrl && <a className="col-span-2 text-primary underline" href={parcelaAtual.boleto.invoiceUrl} target="_blank" rel="noreferrer">Abrir boleto (PDF)</a>}
                    </div>
                  )}
                  <Textarea rows={10} value={textoParcela} onChange={(e) => setTextoParcela(e.target.value)} aria-label="Mensagem da parcela" />
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <Button variant="outline" onClick={() => { void navigator.clipboard.writeText(textoParcela); toast.success('Mensagem copiada'); }}>
                      <Copy className="mr-2 h-4 w-4" /> Copiar
                    </Button>
                    {onEnviar && (
                      <AlertDialogAction disabled={dataPendente || parcelaLoading || semLogin || (!!dataUme && !aceitouData)} onClick={(e) => {
                        if (dataPendente || parcelaLoading || (dataUme && !aceitouData)) { e.preventDefault(); return; }
                        if (!textoParcela.trim()) return;
                        onEnviar(textoParcela);
                        setParcelaAtual(null);
                        onOpenChange(false);
                      }}>
                        <Send className="mr-2 h-4 w-4" /> Confirmar e enviar
                      </AlertDialogAction>
                    )}
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <ConfigurarModeloUmeDialog
                open={configOpen}
                onOpenChange={setConfigOpen}
                dados={dadosProposta(consulta, tabela, teto)}
                modeloAtual={modelo}
                textoPadrao={textoProposta(consulta, tabela, teto)}
                onSalvo={setModelo}
                opcoesAtuais={opcoes}
                onOpcoesSalvas={setOpcoes}
                credor={credor}
                onCredorChange={setCredor}
              />
            </div>
            <div className="space-y-3 rounded border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">Boleto + PIX (API oficial UME)</span>
                <Input
                  type="date"
                  value={vencimentoBoleto}
                  min={dataParaInput(new Date())}
                  onChange={(e) => setVencimentoBoleto(e.target.value)}
                  className="w-[150px]"
                />
                <Button size="sm" variant="outline" onClick={() => void gerarBoleto()} disabled={boletoLoading || semLogin}>
                  {boletoLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Barcode className="mr-2 h-4 w-4" />}
                  Gerar boleto + PIX
                </Button>
              </div>

              {boleto && (
                <div className="space-y-2 text-sm">
                  <div className="flex flex-wrap gap-4">
                    <div><span className="text-xs text-muted-foreground">Valor</span><div className="font-medium">{fmt(boleto.valor)}</div></div>
                    <div><span className="text-xs text-muted-foreground">Vencimento</span><div className="font-medium">{fmtData(boleto.vencimento)}</div></div>
                    {boleto.ambiente === 'dev' && <Badge variant="secondary">ambiente de testes</Badge>}
                  </div>
                  {boleto.pixCode && (
                    <div className="flex items-start gap-2">
                      <code className="max-h-20 flex-1 overflow-y-auto break-all rounded bg-muted p-2 text-xs">{boleto.pixCode}</code>
                      <Button size="sm" variant="outline" onClick={() => { void navigator.clipboard.writeText(boleto.pixCode); toast.success('PIX copiado'); }}>
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  {boleto.invoiceUrl && (
                    <div className="flex items-center gap-2">
                      <code className="flex-1 truncate rounded bg-muted p-2 text-xs">{boleto.invoiceUrl}</code>
                      <Button size="sm" variant="outline" onClick={() => { void navigator.clipboard.writeText(boleto.invoiceUrl); toast.success('Link copiado'); }}>
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  {onEnviar && (
                    <Button size="sm" disabled={semLogin} onClick={() => { if (exigirLogin()) return; onEnviar(textoBoleto(boleto, consulta?.nome || '')); onOpenChange(false); }}>
                      <Send className="mr-2 h-4 w-4" /> Enviar boleto na conversa
                    </Button>
                  )}
                </div>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Parcelas abaixo de R$ 100 aparecem riscadas e não são oferecidas ao cliente.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
    {propostaAcordo && (
      <AcordoUmeApiDialog
        open={acordoOpen}
        onOpenChange={setAcordoOpen}
        cpfInicial={consulta?.cpf ?? cpf}
        proposta={propostaAcordo}
        nomeContato={consulta?.nome ?? null}
        telefoneContato={consulta?.telefone ?? null}
        conversaId={conversaId}
        onEnviar={onEnviar}
      />
    )}
    </>
  );
}
