import { conferirBoletoUme } from '@/lib/umeBoletoConferencia';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Search, Play, CheckCircle2, Barcode, RefreshCw, Copy, FileCheck2 } from 'lucide-react';
import { toast } from 'sonner';
import type { PropostaPortal } from '@/lib/umePropostaPortal';
import { useQueryClient } from '@tanstack/react-query';
import { useUserRole } from '@/hooks/useUserRole';
import { calcularPercentualComissaoMundoDaModa } from '@/lib/comissao';
import { formatarTelefoneBr, somarMeses } from '@/components/inbox/meta/LancarAcordoConversa';
import { UmeLoginBox, type SessaoUmeAtendente } from '@/components/inbox/meta/UmeLoginBox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTetoUmeEquipe } from '@/hooks/useTetoUmeEquipe';
import { useDiasAtrasoSftp } from '@/hooks/useDiasAtrasoSftp';
import { chaveSimulacaoUme, pagamentosOficiaisUme } from '@/lib/umeAcordoApi';
import { invokeErrorMessage } from '@/lib/invokeErrorMessage';
import { FormalizarTermoDialog } from '@/components/acordos/FormalizarTermoDialog';
import type { Tables } from '@/integrations/supabase/types';

const soDigitos = (v: string) => (v || '').replace(/\D/g, '');
const formatCpf = (d: string) => d.length === 11 ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : d;
const round2 = (v: number) => Math.round(v * 100) / 100;
const fmt = (v: number | null | undefined) => v == null || !Number.isFinite(v) ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const numeroBR = (v: string) => { const n = Number((v || '').replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '')); return Number.isFinite(n) ? n : 0; };
const fmtData = (iso: string) => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : iso; };

type Empresa = 'mundo_da_moda' | 'odres_cred';
interface Carregado {
  cpf: string;
  cliente: { borrowerId: string; nome: string | null; carteira: string; dataLote: string; diasAtraso?: number | null };
  online?: boolean;
  parcelas: { installment_id: string; contrato: string | null; vencimento: string | null; valor: number | null }[];
  totalAberto: number;
}
interface Boleto { valor: number | null; vencimento: string; pixCode: string; invoiceUrl: string; barcode?: string; ambiente: string }

function resumoResultado(r: any): string {
  if (!r || typeof r !== 'object') return '';
  const lista = (Array.isArray(r) ? r : r.payments ?? r.renegotiatedInstallments ?? r.installments ?? r.parcelas) as any[] | undefined;
  const linhas: string[] = [];
  const total = r.totalAmount ?? r.totalValue ?? r.total ?? r.renegotiationTotalValue;
  if (total != null) linhas.push(`Total: ${fmt(Number(total))}`);
  if (Array.isArray(lista)) lista.slice(0, 30).forEach((p, i) => {
    const v = p.value ?? p.installmentValue ?? p.valor ?? p.amount;
    const d = p.dueDate ?? p.vencimento ?? p.paymentDueDate;
    linhas.push(`${i + 1}ª: ${v != null ? fmt(Number(v)) : '—'}${d ? ` em ${fmtData(String(d))}` : ''}`);
  });
  return linhas.join('\n');
}

export type AcordoEfetivado = { cpf: string; nome: string; total: number; parcelas: number; primeiroVencimento: string; observacao: string };

export function AcordoUmeApiDialog({ open, onOpenChange, cpfInicial, conversaId, onEnviar, proposta, nomeContato, telefoneContato, onEfetivado }: {
  open: boolean; onOpenChange: (v: boolean) => void; cpfInicial?: string | null; conversaId?: string | null; onEnviar?: (texto: string) => void;
  proposta?: PropostaPortal | null; nomeContato?: string | null; telefoneContato?: string | null; onEfetivado?: (a: AcordoEfetivado) => void;
}) {
  const qc = useQueryClient();
  const { isAdmin } = useUserRole();
  const configTeto = useTetoUmeEquipe(open);
  const teto = configTeto.data?.max_parcelas ?? 0;
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [operadorId, setOperadorId] = useState<string | null>(null);
  const [meuNome, setMeuNome] = useState('');
  const [operadores, setOperadores] = useState<Array<{ id: string; nome: string | null; email: string | null }>>([]);
  const [cpf, setCpf] = useState('');
  const [dados, setDados] = useState<Carregado | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [nParcelas, setNParcelas] = useState('18');
  const [totalAcordo, setTotalAcordo] = useState('');
  const [primeiroVenc, setPrimeiroVenc] = useState('');
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [telefoneConfirmado, setTelefoneConfirmado] = useState(false);
  const [dias, setDias] = useState('');
  const [erroAtraso, setErroAtraso] = useState('');
  const cpfAtual = useRef(cpf);
  cpfAtual.current = cpf;
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [simulacao, setSimulacao] = useState<any>(null);
  const [simulacaoChave, setSimulacaoChave] = useState('');
  const [efetivado, setEfetivado] = useState<any>(null);
  const [acordoLocalId, setAcordoLocalId] = useState<string | null>(null);
  const [boleto, setBoleto] = useState<Boleto | null>(null);
  const [boletoEnviado, setBoletoEnviado] = useState(false);
  const [ocupado, setOcupado] = useState<'' | 'simular' | 'efetivar' | 'registrar' | 'boleto'>('');
  const [erro, setErro] = useState('');
  const [sessaoUmeAt, setSessaoUmeAt] = useState<SessaoUmeAtendente | null>(null);
  const [termo, setTermo] = useState<{ acordo: Tables<'acordos'>; pagamentos: Tables<'pagamentos'>[] } | null>(null);
  const [termoOpen, setTermoOpen] = useState(false);
  const [termoInstancia, setTermoInstancia] = useState(0);
  const [termoOk, setTermoOk] = useState(false);
  const atrasoSftp = useDiasAtrasoSftp(cpf);

  useEffect(() => {
    if (!open) return;
    void supabase.auth.getUser().then(async ({ data }) => {
      const id = data.user?.id ?? null;
      setUsuarioId(id);
      setOperadorId((o) => o ?? id);
      if (id) {
        const { data: p } = await supabase.from('profiles').select('nome, email').eq('id', id).maybeSingle();
        setMeuNome((p as any)?.nome || (p as any)?.email || 'Você');
      }
    });
  }, [open]);
  useEffect(() => {
    if (!open || !isAdmin) return;
    void supabase.from('profiles').select('id, nome, email').eq('ativo', true).order('nome').then(({ data }) => setOperadores((data as any) || []));
  }, [open, isAdmin]);

  useEffect(() => {
    if (!open) return;
    const c = soDigitos(proposta?.cpf || cpfInicial || '');
    setCpf(c); setDados(null); setSimulacao(null); setSimulacaoChave(''); setEfetivado(null); setErro('');
    setAcordoLocalId(null); setBoleto(null); setBoletoEnviado(false); setTermo(null); setTermoOk(false);
    setNParcelas(proposta?.parcelas ? String(proposta.parcelas) : '18');
    setTotalAcordo(proposta?.total ? proposta.total.toFixed(2).replace('.', ',') : '');
    setPrimeiroVenc(proposta?.primeiroVencimento ?? '');
    setNome((nomeContato || '').toUpperCase());
    setTelefone(formatarTelefoneBr(telefoneContato || '')); setTelefoneConfirmado(false); setDias('');
    setEmpresa(proposta?.credor === 'odres_cred' ? 'odres_cred' : proposta?.credor === 'mundo_da_moda' ? 'mundo_da_moda' : null);
    if (c.length === 11) void carregar(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cpfInicial, JSON.stringify(proposta ?? null)]);

  useEffect(() => {
    setDias('');
    setErroAtraso('');
  }, [cpf]);

  useEffect(() => {
    if (!open || carregando || atrasoSftp.isFetching) return;
    const detectado = atrasoSftp.data != null ? String(atrasoSftp.data) : '';
    setDias((atual) => isAdmin ? atual || detectado || (dados?.cpf === cpf && dados.cliente.diasAtraso ? String(dados.cliente.diasAtraso) : '') : detectado);
  }, [open, carregando, atrasoSftp.data, atrasoSftp.dataUpdatedAt, atrasoSftp.isFetching, isAdmin, dados?.cpf, dados?.cliente.diasAtraso, cpf]);

  const atualizarAtraso = async () => {
    const solicitado = cpf;
    setErroAtraso('');
    const resultado = await atrasoSftp.refetch();
    if (cpfAtual.current !== solicitado) return;
    if (resultado.error) {
      setErroAtraso('Não foi possível consultar os dias de atraso. Tente atualizar novamente.');
      return;
    }
    if (resultado.data == null) {
      setErroAtraso('Não há vencimento em atraso identificado no SFTP. Isso não confirma quitação; consulte a situação na UME.');
      return;
    }
    setDias(String(resultado.data));
    toast.success('Dias de atraso atualizados');
  };

  const chamar = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('ume-acordo-api', { body: { conversaId: conversaId || null, ...body } });
    if (error) throw new Error(await invokeErrorMessage(error, { preferMessage: true, fallback: 'Falha ao falar com a UME.' }));
    if (!(data as any)?.success) throw new Error((data as any)?.message || (data as any)?.error || 'Falha');
    return data as any;
  };

  const carregar = async (c = cpf, forcar = false) => {
    if (soDigitos(c).length !== 11) { toast.error('Informe um CPF com 11 dígitos'); return; }
    setCarregando(true); setErro(''); setSimulacao(null); setSimulacaoChave(''); setEfetivado(null); setAcordoLocalId(null); setBoleto(null); setErroAtraso(''); setTermoOk(false); setTermo(null);
    try {
      const r = await chamar({ acao: 'carregar', cpf: soDigitos(c), forcar });
      if (cpfAtual.current !== soDigitos(c)) return;
      setDados({ ...r, cpf: soDigitos(c) });
      setNome(String(r.cliente.nome || nomeContato || '').toUpperCase());
      if (!proposta?.total) setTotalAcordo((atual) => atual || String(r.totalAberto).replace('.', ','));
      const conhecida = proposta?.credor === 'odres_cred' || r.cliente.carteira === '217490215' || /odres/i.test(r.cliente.carteira || '')
        ? 'odres_cred' : proposta?.credor === 'mundo_da_moda' || r.cliente.carteira === '201845262' || /^ume$/i.test(r.cliente.carteira || '') ? 'mundo_da_moda' : null;
      setEmpresa((atual) => atual ?? conhecida);
      if (r.pendente?.resultado) {
        setEfetivado(r.pendente.resultado);
        setNParcelas(String(r.pendente.parcelas));
        setTotalAcordo(String(r.pendente.total).replace('.', ','));
        setPrimeiroVenc(r.pendente.primeiroVencimento);
        setAcordoLocalId(r.pendente.acordoLocalId ?? null);
        setTermoOk(r.pendente.termoStatus === 'concluido');
        const registro = r.pendente.registro;
        if (registro) {
          setNome(String(registro.nome || '').toUpperCase());
          setTelefone(formatarTelefoneBr(String(registro.telefone || '')));
          setEmpresa(registro.empresa === 'odres_cred' ? 'odres_cred' : 'mundo_da_moda');
          setOperadorId(registro.operadorId ?? usuarioId);
          setDias(String(registro.diasAtraso || ''));
          setTelefoneConfirmado(registro.telefoneConfirmado === true);
        }
        toast.info(r.pendente.acordoLocalId ? 'Acordo oficial recuperado; o registro local já existe' : 'Efetivação oficial recuperada; conclua o registro local sem efetivar novamente');
      }
    } catch (e) { setDados(null); setErro(String((e as Error)?.message || e)); }
    finally { setCarregando(false); }
  };

  const n = Math.round(numeroBR(nParcelas));
  const vTotal = numeroBR(totalAcordo);
  const diferenca = dados ? round2(dados.totalAberto - vTotal) : 0;
  const desconto = Math.max(0, diferenca);
  const acrescimo = Math.max(0, -diferenca);
  const centavos = Math.round(vTotal * 100);
  const parcelaBase = n > 0 ? Math.floor(centavos / n) / 100 : 0;
  const ultimaParcela = n > 0 ? round2((centavos - Math.floor(centavos / n) * (n - 1)) / 100) : 0;
  const parcela = parcelaBase;
  const diasN = Number.parseInt(dias, 10);
  const telDig = soDigitos(telefone);
  const atrasoValido = isAdmin || (!atrasoSftp.isFetching && atrasoSftp.data != null && diasN === atrasoSftp.data);
  const dadosLocaisProntos = nome.trim().length >= 3 && telDig.length >= 10 && telefoneConfirmado && !!empresa && !!operadorId
    && Number.isInteger(diasN) && diasN > 0 && atrasoValido;
  const pode = !!dados && !!configTeto.data && n >= 1 && n <= teto && vTotal > 0
    && /^\d{4}-\d{2}-\d{2}$/.test(primeiroVenc) && (n === 1 || parcela >= 100);
  const chaveAtual = chaveSimulacaoUme({ cpf, total: vTotal, parcelas: n, primeiroVencimento: primeiroVenc });
  const simulacaoValida = !!simulacao && simulacaoChave === chaveAtual;
  const bloquearEdicao = !!ocupado || !!efetivado;
  const bloquearDadosLocais = !!ocupado || !!acordoLocalId;

  const executar = async (acao: 'simular' | 'efetivar') => {
    if (!pode || !dadosLocaisProntos || !empresa) { setErro('Preencha os dados do acordo e confirme o telefone antes de continuar.'); return; }
    if (acao === 'efetivar' && !simulacaoValida) { setErro('A proposta mudou. Faça uma nova simulação antes de efetivar.'); return; }
    if (acao === 'efetivar' && !window.confirm(`Efetivar acordo REAL na UME: ${n}x de ${fmt(parcela)} (total ${fmt(vTotal)}), 1º vencimento ${fmtData(primeiroVenc)}?`)) return;
    const chaveSolicitada = chaveAtual;
    setOcupado(acao); setErro('');
    try {
      const r = await chamar({ acao, cpf: soDigitos(cpf), numeroParcelas: n, primeiroVencimento: primeiroVenc, desconto: 0, juros: 0, totalAlvo: round2(vTotal), confirmar: acao === 'efetivar', conversaId: conversaId || null,
        registro: { nome: nome.trim(), telefone: telDig, diasAtraso: diasN, empresa, operadorId, telefoneConfirmado: true },
      });
      if (acao === 'simular') {
        setSimulacao(r.resultado ?? {}); setSimulacaoChave(chaveSolicitada);
        toast.success('Simulação da UME recebida — confira antes de efetivar');
      } else {
        setEfetivado(r.resultado ?? {});
        toast.success(r.resultado?.lancadoPor?.umeLogin ? `Acordo efetivado na UME por ${r.resultado.lancadoPor.umeLogin}` : 'Acordo efetivado na UME');
        onEfetivado?.({ cpf: soDigitos(cpf), nome: nome || nomeContato || '', total: round2(vTotal), parcelas: n, primeiroVencimento: primeiroVenc, observacao: `acordo UME efetivado, ID UME ${dados?.cliente.borrowerId ?? ''}` });
        await registrarLocal(r.resultado ?? {});
      }
    } catch (e) { setErro(String((e as Error)?.message || e)); }
    finally { setOcupado(''); }
  };

  const abrirTermo = async (id: string) => {
    const [{ data: a, error: e1 }, { data: p, error: e2 }] = await Promise.all([
      supabase.from('acordos').select('*').eq('id', id).single(),
      supabase.from('pagamentos').select('*').eq('acordo_id', id).order('numero_parcela'),
    ]);
    if (e1 || e2 || !a) throw e1 || e2 || new Error('Acordo não encontrado');
    setTermoOk((a as any).termo_formalizacao_status === 'concluido');
    setTermoInstancia((atual) => atual + 1);
    setTermo({ acordo: a, pagamentos: p || [] }); setTermoOpen(true);
  };

  const registrarLocal = async (resultado = efetivado) => {
    if (!resultado || !empresa || !dadosLocaisProntos) return;
    const renegotiationId = String(resultado.renegotiationId ?? '');
    const payments = pagamentosOficiaisUme(resultado);
    if (!renegotiationId || payments.length !== n || payments.some((p, i) => p.number !== i + 1)) {
      setErro('A UME confirmou o acordo, mas não devolveu os identificadores de todas as parcelas. Nenhum registro local foi criado; solicite o backoffice sem efetivar novamente.');
      return;
    }
    setOcupado('registrar'); setErro('');
    try {
      const r = await chamar({
        acao: 'registrar', cpf: soDigitos(cpf), nome: nome.trim().toUpperCase(), telefone: telDig,
        total: round2(vTotal), parcelas: n, primeiroVencimento: primeiroVenc, diasAtraso: diasN, empresa,
        operadorId, renegotiationId, payments, conversaId: conversaId || null, origem: conversaId ? 'inbox' : 'calculadora',
      });
      setAcordoLocalId(r.acordoId);
      void qc.invalidateQueries();
      toast.success(r.jaExistia ? 'Acordo oficial já estava registrado; o cadastro foi reaberto sem duplicar' : 'Acordo lançado em Meus Acordos');
      await abrirTermo(r.acordoId);
    } catch (e) {
      setErro(`A efetivação da UME foi preservada. O registro local não foi concluído: ${String((e as Error)?.message || e)}. Você pode tentar salvar novamente sem efetivar outro acordo.`);
    } finally { setOcupado(''); }
  };

  const gerarBoletoOficial = async () => {
    if (!acordoLocalId || !efetivado) return;
    if (!termoOk) { setErro('Conclua a emissão do termo antes de gerar ou enviar a cobrança.'); return; }
    const pagamento1 = pagamentosOficiaisUme(efetivado).find((p) => p.number === 1);
    setOcupado('boleto'); setErro(''); setBoleto(null);
    try {
      const { data, error } = await supabase.functions.invoke('ume-boleto', { body: {
        acao: 'gerar', cpf: soDigitos(cpf), vencimento: primeiroVenc, origem: 'atendente', conversaId: conversaId || null,
        renegotiationId: String(efetivado.renegotiationId ?? ''), paymentId: pagamento1?.paymentId,
      } });
      if (error) throw new Error(await invokeErrorMessage(error, { preferMessage: true, fallback: 'Falha ao gerar boleto' }));
      if (!(data as any)?.success) throw new Error((data as any)?.message || (data as any)?.error || 'Falha ao gerar boleto');
      const bol = (data as any).boleto as Boleto;
      const divergencia = conferirBoletoUme({ valor: bol?.valor ?? null, vencimento: bol?.vencimento ?? null }, { valorParcela: parcela, vencimento: primeiroVenc });
      if (divergencia) { setErro(divergencia); toast.error('Boleto divergente — não liberado para envio'); return; }
      setBoleto(bol); toast.success('Boleto e PIX gerados; nada foi enviado automaticamente');
    } catch (e) { setErro(String((e as Error)?.message || e)); }
    finally { setOcupado(''); }
  };

  const textoEnvio = (bol: Boleto | null) => {
    const primeiro = (nome || '').split(' ')[0];
    return [
      `Olá${primeiro ? `, ${primeiro}` : ''}! Seu acordo foi formalizado: *${n}x de ${fmt(parcela)}* (total ${fmt(vTotal)}).`,
      '', `📅 *1º vencimento:* ${fmtData(bol?.vencimento || primeiroVenc)}`,
      bol?.valor ? `💰 *Valor deste boleto:* ${fmt(bol.valor)}` : null,
      bol?.pixCode ? `\n🔑 *PIX copia e cola:*\n${bol.pixCode}` : null,
      bol?.invoiceUrl ? `\n📄 *Boleto (PDF):*\n${bol.invoiceUrl}` : null,
      !bol?.invoiceUrl && bol?.barcode ? `\n📄 *Linha digitável do boleto:*\n${bol.barcode}` : null,
      empresa === 'odres_cred' ? '\nVocê também pode acompanhar seu acordo pelo site:\n🌐 https://clientes.odrescred.com.br/' : '\nVocê também pode acompanhar seu acordo pelo *App UME:*\n📲 Baixe o app: https://meusacordos.com.br/app-ume',
      '', 'Qualquer dúvida, estou à disposição!',
    ].filter((l) => l !== null).join('\n');
  };

  const lancarAcordoLegado = async () => {
    if (!usuarioId || !empresa) throw new Error('Sessão ou credor ausente');
    const pct = calcularPercentualComissaoMundoDaModa(diasN);
    const base = Math.floor(centavos / n);
    const valores = Array.from({ length: n }, (_, i) => (i === n - 1 ? centavos - base * (n - 1) : base) / 100);
    const pags = valores.map((v, i) => ({ numero_parcela: i + 1, data_prevista: somarMeses(primeiroVenc, i), valor_parcela: v, comissao_parcela: round2(v * pct / 100), status: 'pendente' as const }));
    const { data: acordo, error } = await supabase.from('acordos').insert({
      user_id: isAdmin && operadorId ? operadorId : usuarioId, cliente_nome: nome.trim().toUpperCase(), cliente_cpf: formatCpf(soDigitos(cpf)), cliente_telefone: telDig,
      valor_total: round2(vTotal), parcelas: n, valor_parcela: valores[0], data_primeiro_pagamento: primeiroVenc,
      dias_atraso: diasN, percentual_comissao: pct, comissao_total: round2(pags.reduce((s, p) => s + p.comissao_parcela, 0)),
      observacoes: `Acordo já efetivado no backoffice UME, ID UME ${dados?.cliente.borrowerId ?? ''}`,
      empresa, telefone_confirmado_em: new Date().toISOString(), telefone_confirmado_por: usuarioId,
      termo_formalizacao_status: 'pendente', termo_meta_contato_id: conversaId ?? null,
    } as any).select('id').single();
    if (error) throw error;
    const { error: e2 } = await supabase.from('pagamentos').insert(pags.map((p) => ({ ...p, acordo_id: acordo.id })));
    if (e2) throw e2;
    setAcordoLocalId(acordo.id); void qc.invalidateQueries(); await abrirTermo(acordo.id);
  };

  const gerarBoletoBackoffice = async () => {
    if (!onEnviar || !dadosLocaisProntos) return;
    setOcupado('boleto'); setErro(''); setBoleto(null);
    try {
      const { data, error } = await supabase.functions.invoke('ume-boleto', { body: { acao: 'gerar', cpf: soDigitos(cpf), vencimento: primeiroVenc, origem: 'atendente', conversaId: conversaId || null } });
      if (error) throw error;
      if (!(data as any)?.success) throw new Error((data as any)?.message || (data as any)?.error || 'Falha ao gerar boleto');
      const bol = (data as any).boleto as Boleto;
      const divergencia = conferirBoletoUme({ valor: bol?.valor ?? null, vencimento: bol?.vencimento ?? null }, { valorParcela: parcela, vencimento: primeiroVenc });
      if (divergencia) throw new Error(divergencia);
      onEnviar(textoEnvio(bol)); setBoleto(bol); setBoletoEnviado(true);
      await lancarAcordoLegado(); toast.success('Boleto enviado e acordo legado lançado');
    } catch (e) { setErro(String((e as Error)?.message || e)); }
    finally { setOcupado(''); }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Acordo UME / Odres pela API oficial</DialogTitle></DialogHeader>
          <UmeLoginBox open={open} sessao={sessaoUmeAt} onSessao={setSessaoUmeAt} />
          <div className="flex gap-2">
            <Input value={formatCpf(soDigitos(cpf))} onChange={(e) => setCpf(soDigitos(e.target.value).slice(0, 11))} className="max-w-[190px]" placeholder="000.000.000-00" disabled={bloquearEdicao} />
            <Button variant="outline" onClick={() => void carregar()} disabled={carregando || bloquearEdicao}><Search className="h-4 w-4" /><span className="ml-2">Buscar parcelas</span></Button>
            <Button variant="outline" onClick={() => void carregar(cpf, true)} disabled={carregando || bloquearEdicao} title="Consultar a UME novamente agora"><RefreshCw className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`} /><span className="ml-2">Atualizar</span></Button>
          </div>
          {erro && <div className="rounded border border-destructive/40 bg-destructive/10 p-3 text-sm whitespace-pre-wrap">{erro}</div>}
          {dados && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                <div><div className="text-xs text-muted-foreground">ID UME</div><div className="font-medium">{dados.cliente.borrowerId}</div></div>
                <div><div className="text-xs text-muted-foreground">Parcelas em aberto</div><div className="font-medium">{dados.parcelas.length}</div></div>
                <div><div className="text-xs text-muted-foreground">Total em aberto</div><div className="font-medium">{fmt(dados.totalAberto)}</div></div>
                <div><div className="text-xs text-muted-foreground">Limite da equipe</div><div className="font-medium">{teto ? `${teto}x` : '—'}</div></div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="space-y-1"><Label className="text-xs">Total do acordo</Label><Input aria-label="Total do acordo" value={totalAcordo} onChange={(e) => setTotalAcordo(e.target.value)} disabled={bloquearEdicao} /></div>
                <div className="space-y-1"><Label className="text-xs">Nº de parcelas</Label><Input aria-label="Nº de parcelas" value={nParcelas} onChange={(e) => setNParcelas(e.target.value.replace(/\D/g, '').slice(0, 2))} disabled={bloquearEdicao} /></div>
                <div className="space-y-1"><Label className="text-xs">1º vencimento</Label><Input aria-label="1º vencimento" type="date" value={primeiroVenc} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setPrimeiroVenc(e.target.value)} disabled={bloquearEdicao} /></div>
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <Badge variant="secondary">{n > 1 && ultimaParcela !== parcela ? `${n - 1}x de ${fmt(parcela)} + última de ${fmt(ultimaParcela)}` : `Parcela: ${fmt(parcela)}`}</Badge>
                {acrescimo > 0 ? <Badge variant="secondary">Acréscimo: {fmt(acrescimo)}</Badge> : <Badge variant="secondary">Desconto: {fmt(desconto)}</Badge>}
              </div>
              <p className="text-xs text-muted-foreground">À vista pelo principal; parcelado pelo principal +10%. A UME recalcula a dívida e o servidor confere o total antes de efetivar.</p>

              <div className="space-y-3 rounded border p-3">
                <div className="font-medium text-sm">Dados para Meus Acordos</div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1 sm:col-span-2"><Label className="text-xs">Nome do cliente</Label><Input aria-label="Nome do cliente" value={nome} onChange={(e) => setNome(e.target.value.toUpperCase())} disabled={bloquearDadosLocais} /></div>
                  <div className="space-y-1"><Label className="text-xs">Telefone</Label><Input aria-label="Telefone" value={telefone} maxLength={15} onChange={(e) => { setTelefone(formatarTelefoneBr(e.target.value)); setTelefoneConfirmado(false); }} disabled={bloquearDadosLocais} /></div>
                  <div className="space-y-1 sm:col-span-2"><Label className="text-xs">Credor</Label><div className="flex gap-2"><Button type="button" size="sm" variant={empresa === 'mundo_da_moda' ? 'default' : 'outline'} onClick={() => setEmpresa('mundo_da_moda')} disabled={bloquearDadosLocais}>UME</Button><Button type="button" size="sm" variant={empresa === 'odres_cred' ? 'default' : 'outline'} onClick={() => setEmpresa('odres_cred')} disabled={bloquearDadosLocais}>Odres Cred</Button></div></div>
                  <div className="space-y-1"><Label className="text-xs">Dias de atraso</Label><div className="flex gap-2"><Input aria-label="Dias de atraso" value={dias} disabled={!isAdmin || bloquearDadosLocais} onChange={(e) => setDias(e.target.value.replace(/\D/g, '').slice(0, 4))} /><Button type="button" variant="outline" size="icon" className="shrink-0" aria-label="Atualizar dias de atraso" title="Atualizar dias de atraso pelo SFTP" disabled={carregando || atrasoSftp.isFetching || bloquearDadosLocais || soDigitos(cpf).length !== 11} onClick={() => void atualizarAtraso()}><RefreshCw className={`h-4 w-4 ${atrasoSftp.isFetching ? 'animate-spin' : ''}`} /></Button></div>{erroAtraso && <p role="status" className="text-[11px] text-destructive">{erroAtraso}</p>}{!erroAtraso && atrasoSftp.isError && <p role="status" className="text-[11px] text-destructive">Falha ao consultar o atraso. Use o botão ao lado para tentar novamente.</p>}{!isAdmin && <p className="text-[11px] text-muted-foreground">Detectado na carteira; somente o administrador pode corrigir.</p>}</div>
                  <div className="space-y-1 sm:col-span-3"><Label className="text-xs">Lançar acordo para</Label>{isAdmin ? <Select value={operadorId ?? ''} onValueChange={setOperadorId} disabled={bloquearDadosLocais}><SelectTrigger><SelectValue placeholder="Selecione o operador" /></SelectTrigger><SelectContent>{operadores.map((o) => <SelectItem key={o.id} value={o.id}>{o.nome || o.email}</SelectItem>)}</SelectContent></Select> : <Input value={meuNome} disabled />}</div>
                </div>
                <label className="flex items-center gap-2 text-xs"><Checkbox checked={telefoneConfirmado} onCheckedChange={(v) => setTelefoneConfirmado(!!v)} disabled={bloquearDadosLocais} /> Confirmei que este telefone é do cliente</label>
              </div>

              {simulacao && <div className="space-y-1 rounded border p-3 text-sm"><div className="font-medium">Simulação devolvida pela UME</div><pre className="whitespace-pre-wrap text-xs text-muted-foreground">{resumoResultado(simulacao) || JSON.stringify(simulacao, null, 2).slice(0, 2000)}</pre>{!simulacaoValida && <p className="text-xs text-destructive">Os dados mudaram: simule novamente.</p>}</div>}
              {dados.online && !efetivado && <div className="space-y-2 rounded border p-3 text-sm"><p>Este CPF não veio no arquivo de parcelas de hoje. A simulação oficial precisa dessas parcelas; não é possível efetivar pela API sem os identificadores.</p><Button size="sm" variant="outline" disabled={!pode || !dadosLocaisProntos || !!ocupado || !onEnviar} onClick={() => { if (window.confirm(`Confirma que o acordo ${n}x (total ${fmt(vTotal)}) já foi efetivado no backoffice UME, com 1º vencimento ${fmtData(primeiroVenc)}?`)) { setEfetivado({ origem: 'backoffice' }); onEfetivado?.({ cpf: soDigitos(cpf), nome, total: round2(vTotal), parcelas: n, primeiroVencimento: primeiroVenc, observacao: `acordo efetivado no backoffice UME, ID UME ${dados.cliente.borrowerId}` }); } }}><CheckCircle2 className="mr-2 h-4 w-4" /> Acordo já efetivado no backoffice</Button>{!onEnviar && <p className="text-xs text-muted-foreground">Esse caminho legado exige uma conversa; a calculadora só efetiva novos acordos quando houver parcelas oficiais.</p>}</div>}
              {!dados.online && !efetivado && <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => void executar('simular')} disabled={!pode || !dadosLocaisProntos || !!ocupado}>{ocupado === 'simular' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />} Simular na UME</Button><Button onClick={() => void executar('efetivar')} disabled={!simulacaoValida || !pode || !dadosLocaisProntos || !!ocupado}><CheckCircle2 className="mr-2 h-4 w-4" /> Efetivar acordo</Button></div>}

              {efetivado && <div className="space-y-3 rounded border p-3 text-sm">
                <div className="font-medium">Acordo registrado na UME</div>
                {efetivado.origem !== 'backoffice' && <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap text-xs text-muted-foreground">{resumoResultado(efetivado) || JSON.stringify(efetivado, null, 2).slice(0, 1500)}</pre>}
                {efetivado.origem !== 'backoffice' && !acordoLocalId && <><Button size="sm" onClick={() => void registrarLocal()} disabled={!!ocupado || !dadosLocaisProntos}>{ocupado === 'registrar' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileCheck2 className="mr-2 h-4 w-4" />} Salvar em Meus Acordos e emitir o termo</Button><p role="status" className="text-xs text-muted-foreground">{ocupado === 'registrar' ? 'Salvando o acordo e preparando o termo. Aguarde para gerar o boleto.' : 'Para liberar o boleto e PIX, salve este acordo e conclua o envio ou download do termo. Não efetive outro acordo.'}</p></>}
                {acordoLocalId && <div className="flex flex-wrap items-center gap-2"><Badge>Salvo em Meus Acordos</Badge>{!termoOk && <Button size="sm" variant="secondary" onClick={() => void abrirTermo(acordoLocalId)}>Abrir emissão do termo</Button>}{termoOk && <span className="text-xs text-muted-foreground">Termo formalizado.</span>}</div>}
                {efetivado.origem !== 'backoffice' ? <Button size="sm" variant="outline" onClick={() => void gerarBoletoOficial()} disabled={!!ocupado || !acordoLocalId || !termoOk}>{ocupado === 'boleto' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Barcode className="mr-2 h-4 w-4" />} Gerar boleto e PIX da primeira parcela</Button> : !boletoEnviado && <Button size="sm" onClick={() => void gerarBoletoBackoffice()} disabled={!!ocupado || !onEnviar}><Barcode className="mr-2 h-4 w-4" /> Gerar, enviar e lançar acordo legado</Button>}
                {acordoLocalId && !termoOk && <p className="text-xs text-amber-700">A cobrança será liberada depois que o termo for enviado ou baixado e a formalização for concluída.</p>}
                {boleto && <div className="space-y-2 rounded border p-3"><div className="flex gap-4"><div><span className="text-xs text-muted-foreground">Valor</span><div className="font-medium">{fmt(boleto.valor)}</div></div><div><span className="text-xs text-muted-foreground">Vencimento</span><div className="font-medium">{fmtData(boleto.vencimento)}</div></div></div>{boleto.pixCode && <div className="flex items-start gap-2"><code className="max-h-20 flex-1 overflow-y-auto break-all rounded bg-muted p-2 text-xs">{boleto.pixCode}</code><Button size="sm" variant="outline" aria-label="Copiar PIX" onClick={() => { void navigator.clipboard.writeText(boleto.pixCode); toast.success('PIX copiado'); }}><Copy className="h-4 w-4" /></Button></div>}{boleto.invoiceUrl && <div className="flex items-center gap-2"><a className="flex-1 truncate text-primary underline" href={boleto.invoiceUrl} target="_blank" rel="noreferrer">Abrir boleto (PDF)</a><Button size="sm" variant="outline" aria-label="Copiar link do boleto" onClick={() => { void navigator.clipboard.writeText(boleto.invoiceUrl); toast.success('Link copiado'); }}><Copy className="h-4 w-4" /></Button></div>}{onEnviar && !boletoEnviado && <Button size="sm" onClick={() => { onEnviar(textoEnvio(boleto)); setBoletoEnviado(true); toast.success('Boleto e PIX enviados na conversa'); }}>Enviar boleto e PIX na conversa</Button>}</div>}
              </div>}
            </div>
          )}
          <p className="text-[11px] text-muted-foreground">Nada é efetivado sem simular e confirmar. Nenhuma mensagem ou cobrança é enviada automaticamente.</p>
        </DialogContent>
      </Dialog>
      {termo && <FormalizarTermoDialog key={`${termo.acordo.id}-${termoInstancia}`} open={termoOpen} acordo={termo.acordo} pagamentos={termo.pagamentos} onComplete={() => { setTermoOpen(false); setTermoOk(true); }} />}
    </>
  );
}
