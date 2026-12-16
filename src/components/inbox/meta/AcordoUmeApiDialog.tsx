import { conferirBoletoUme } from "@/lib/umeBoletoConferencia";
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, Play, CheckCircle2, Barcode, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import type { PropostaPortal } from '@/lib/umePropostaPortal';
import { useQueryClient } from '@tanstack/react-query';
import { useUserRole } from '@/hooks/useUserRole';
import { calcularPercentualComissaoMundoDaModa } from '@/lib/comissao';
import { somarMeses } from '@/components/inbox/meta/LancarAcordoConversa';
import { UmeLoginBox, type SessaoUmeAtendente } from '@/components/inbox/meta/UmeLoginBox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const soDigitos = (v: string) => (v || '').replace(/\D/g, '');
const formatCpf = (d: string) => d.length === 11 ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : d;
const round2 = (v: number) => Math.round(v * 100) / 100;
const fmt = (v: number | null | undefined) => v == null || !Number.isFinite(v) ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const numeroBR = (v: string) => { const n = Number((v || '').replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '')); return Number.isFinite(n) ? n : 0; };
const fmtData = (iso: string) => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : iso; };

interface Carregado {
  cliente: { borrowerId: string; nome: string | null; carteira: string; dataLote: string; diasAtraso?: number | null };
  online?: boolean;
  parcelas: { installment_id: string; contrato: string | null; vencimento: string | null; valor: number | null }[];
  totalAberto: number;
}
interface Boleto { valor: number | null; vencimento: string; pixCode: string; invoiceUrl: string; barcode?: string; ambiente: string }

/** Resumo legível das parcelas que a UME devolve (formato varia: tenta campos comuns). */
function resumoResultado(r: any): string {
  if (!r || typeof r !== 'object') return '';
  const lista = (Array.isArray(r) ? r : r.payments ?? r.renegotiatedInstallments ?? r.installments ?? r.parcelas) as any[] | undefined;
  const linhas: string[] = [];
  const total = r.totalAmount ?? r.totalValue ?? r.total ?? r.renegotiationTotalValue;
  if (total != null) linhas.push(`Total: ${fmt(Number(total))}`);
  if (Array.isArray(lista)) {
    lista.slice(0, 30).forEach((p, i) => {
      const v = p.value ?? p.installmentValue ?? p.valor ?? p.amount;
      const d = p.dueDate ?? p.vencimento ?? p.paymentDueDate;
      linhas.push(`${i + 1}ª: ${v != null ? fmt(Number(v)) : '—'}${d ? ` em ${fmtData(String(d))}` : ''}`);
    });
  }
  return linhas.join('\n');
}

export type AcordoEfetivado = { cpf: string; nome: string; total: number; parcelas: number; primeiroVencimento: string; observacao: string };

export function AcordoUmeApiDialog({ open, onOpenChange, cpfInicial, conversaId, onEnviar, proposta, nomeContato, telefoneContato, onEfetivado }: {
  open: boolean; onOpenChange: (v: boolean) => void; cpfInicial?: string | null; conversaId?: string | null; onEnviar?: (texto: string) => void;
  proposta?: PropostaPortal | null; nomeContato?: string | null; telefoneContato?: string | null; onEfetivado?: (a: AcordoEfetivado) => void;
}) {
  const qc = useQueryClient();
  const { isAdmin } = useUserRole();
  const [operadorId, setOperadorId] = useState<string | null>(null);
  const [meuNome, setMeuNome] = useState('');
  const [operadores, setOperadores] = useState<Array<{ id: string; nome: string | null; email: string | null }>>([]);
  useEffect(() => {
    if (!open) return;
    void supabase.auth.getUser().then(async ({ data }) => {
      const id = data.user?.id ?? null;
      setOperadorId((o) => o ?? id);
      if (id) { const { data: p } = await supabase.from('profiles').select('nome, email').eq('id', id).maybeSingle(); setMeuNome((p as any)?.nome || (p as any)?.email || 'Você'); }
    });
  }, [open]);
  useEffect(() => {
    if (!open || !isAdmin) return;
    void supabase.from('profiles').select('id, nome, email').eq('ativo', true).order('nome').then(({ data }) => setOperadores((data as any) || []));
  }, [open, isAdmin]);
  const [cpf, setCpf] = useState('');
  const [dados, setDados] = useState<Carregado | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [nParcelas, setNParcelas] = useState('18');
  const [totalAcordo, setTotalAcordo] = useState('');
  const [primeiroVenc, setPrimeiroVenc] = useState('');
  const [simulacao, setSimulacao] = useState<any>(null);
  const [efetivado, setEfetivado] = useState<any>(null);
  const [ocupado, setOcupado] = useState<'' | 'simular' | 'efetivar' | 'boleto'>('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!open) return;
    const c = soDigitos(proposta?.cpf || cpfInicial || '');
    setCpf(c); setDados(null); setSimulacao(null); setEfetivado(null); setErro('');
    setNParcelas(proposta?.parcelas ? String(proposta.parcelas) : '18');
    setTotalAcordo(proposta?.total ? proposta.total.toFixed(2).replace('.', ',') : '');
    setPrimeiroVenc(proposta?.primeiroVencimento ?? '');
    if (c.length === 11) void carregar(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cpfInicial, JSON.stringify(proposta ?? null)]);

  const chamar = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('ume-acordo-api', { body: { conversaId: conversaId || null, ...body } });
    if (error) throw error;
    if (!(data as any)?.success) throw new Error((data as any)?.message || (data as any)?.error || 'Falha');
    return data as any;
  };

  const carregar = async (c = cpf, forcar = false) => {
    if (soDigitos(c).length !== 11) { toast.error('Informe um CPF com 11 dígitos'); return; }
    setCarregando(true); setErro(''); setSimulacao(null); if (forcar) setEfetivado(null);
    try {
      const r = await chamar({ acao: 'carregar', cpf: soDigitos(c), forcar });
      setDados(r);
      if (!proposta?.total) setTotalAcordo((atual) => atual || String(r.totalAberto).replace('.', ','));
    } catch (e) { setDados(null); setErro(String((e as Error)?.message || e)); }
    finally { setCarregando(false); }
  };

  const n = Math.round(numeroBR(nParcelas));
  const vTotal = numeroBR(totalAcordo);
  const diferenca = dados ? round2(dados.totalAberto - vTotal) : 0;
  const desconto = Math.max(0, diferenca);
  // Total acima do aberto = acréscimo do parcelamento (ex.: +10% do portal), enviado como juros.
  const acrescimo = Math.max(0, -diferenca);
  const centavos = Math.round(vTotal * 100);
  const parcelaBase = n > 0 ? Math.floor(centavos / n) / 100 : 0;
  const ultimaParcela = n > 0 ? round2((centavos - Math.floor(centavos / n) * (n - 1)) / 100) : 0;
  const parcela = parcelaBase;
  const pode = !!dados && n >= 1 && n <= 24 && vTotal > 0
    && /^\d{4}-\d{2}-\d{2}$/.test(primeiroVenc) && (n === 1 || parcela >= 100);

  const executar = async (acao: 'simular' | 'efetivar') => {
    if (acao === 'efetivar' && !window.confirm(`Efetivar acordo REAL na UME: ${n}x de ${fmt(parcela)} (total ${fmt(vTotal)}), 1º vencimento ${fmtData(primeiroVenc)}?`)) return;
    setOcupado(acao); setErro('');
    try {
      const r = await chamar({ acao, cpf: soDigitos(cpf), numeroParcelas: n, primeiroVencimento: primeiroVenc, desconto: 0, juros: 0, totalAlvo: round2(vTotal), confirmar: acao === 'efetivar', conversaId: conversaId || null });
      if (acao === 'simular') { setSimulacao(r.resultado ?? {}); toast.success('Simulação da UME recebida — confira antes de efetivar'); }
      else {
        setEfetivado(r.resultado ?? {}); toast.success(r.resultado?.lancadoPor?.umeLogin ? `Acordo efetivado na UME por ${r.resultado.lancadoPor.umeLogin}` : 'Acordo efetivado na UME');
        onEfetivado?.({ cpf: soDigitos(cpf), nome: dados?.cliente.nome || nomeContato || '', total: round2(vTotal), parcelas: n, primeiroVencimento: primeiroVenc, observacao: `acordo UME efetivado, ID UME ${dados?.cliente.borrowerId ?? ''}` });
      }
    } catch (e) { setErro(String((e as Error)?.message || e)); }
    finally { setOcupado(''); }
  };

  const lancarAcordo = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Sessão expirada');
    const c = soDigitos(cpf);
    const odres = dados?.cliente.carteira === 'online'
      ? window.confirm('Não encontramos a carteira deste cliente. Ele é da ODRES CRED?\n\nOK = Odres Cred  •  Cancelar = UME')
      : dados?.cliente.carteira === '217490215' || /odres/i.test(dados?.cliente.carteira || '');
    let dias = dados?.online && dados.cliente.diasAtraso ? Math.max(0, Math.round(dados.cliente.diasAtraso)) : 0;
    const { data: venc } = dias ? { data: null } : await (supabase.rpc as any)('ume_vencimento_mais_antigo', { p_cpf: c });
    if (venc) {
      const [y, m, d] = String(venc).slice(0, 10).split('-').map(Number);
      const h = new Date();
      dias = Math.max(0, Math.floor((Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) - Date.UTC(y, m - 1, d)) / 86400000));
    }
    const pct = dias > 0 ? calcularPercentualComissaoMundoDaModa(dias) : 0;
    const base = Math.floor(centavos / n);
    const valores = Array.from({ length: n }, (_, i) => (i === n - 1 ? centavos - base * (n - 1) : base) / 100);
    const pags = valores.map((v, i) => ({
      numero_parcela: i + 1,
      data_prevista: somarMeses(primeiroVenc, i),
      valor_parcela: v,
      comissao_parcela: round2(v * pct / 100),
      status: 'pendente' as const,
      ume_payment_id: String(efetivado?.payments?.find((p: any) => Number(p.number) === i + 1)?.paymentId ?? '') || null,
    }));
    const tel = soDigitos(telefoneContato || '');
    const { data: acordo, error } = await supabase.from('acordos').insert({
      user_id: isAdmin && operadorId ? operadorId : user.id,
      cliente_nome: (dados?.cliente.nome || nomeContato || 'CLIENTE').trim().toUpperCase(), cliente_cpf: formatCpf(c), cliente_telefone: tel,
      valor_total: round2(vTotal), parcelas: n, valor_parcela: valores[0], data_primeiro_pagamento: primeiroVenc,
      dias_atraso: dias, percentual_comissao: pct, comissao_total: round2(pags.reduce((s, p) => s + p.comissao_parcela, 0)),
      observacoes: `Acordo lançado pela conversa (Inbox) ao gerar boleto/PIX — acordo UME efetivado, ID UME ${dados?.cliente.borrowerId ?? ''}`,
      empresa: odres ? 'odres_cred' : 'mundo_da_moda',
      ume_renegotiation_id: String(efetivado?.renegotiationId ?? '') || null,
      telefone_confirmado_em: tel ? new Date().toISOString() : null, telefone_confirmado_por: tel ? user.id : null,
      termo_formalizacao_status: 'pendente', termo_meta_contato_id: conversaId ?? null,
    } as any).select('id').single();
    if (error) throw error;
    const { error: e2 } = await supabase.from('pagamentos').insert(pags.map((p) => ({ ...p, acordo_id: acordo.id })));
    if (e2) throw e2;
    void qc.invalidateQueries();
    return dias;
  };

  const gerarBoleto = async () => {
    if (!onEnviar) return;
    if (isAdmin && !operadorId) { toast.error('Escolha para quem o acordo será lançado'); return; }
    setOcupado('boleto'); setErro('');
    try {
      const pagamento1 = efetivado?.payments?.find((p: any) => Number(p.number) === 1 && p.paymentId)
        ?? efetivado?.payments?.find((p: any) => p.paymentId && !p.isDownPayment);
      const { data, error } = await supabase.functions.invoke('ume-boleto', { body: {
        acao: 'gerar',
        cpf: soDigitos(cpf),
        vencimento: primeiroVenc,
        origem: 'atendente',
        conversaId: conversaId || null,
        renegotiationId: String(efetivado?.renegotiationId ?? '') || undefined,
        paymentId: String(pagamento1?.paymentId ?? '') || undefined,
      } });
      if (error) throw error;
      if (!(data as any)?.success) throw new Error((data as any)?.message || (data as any)?.error || 'Falha ao gerar boleto');
      const bol = (data as any).boleto as Boleto;
      const divergencia = conferirBoletoUme({ valor: bol?.valor ?? null, vencimento: bol?.vencimento ?? null }, { valorParcela: parcela, vencimento: primeiroVenc });
      if (divergencia) { setErro(divergencia); toast.error('Boleto divergente — não enviado'); return; }
      onEnviar(textoEnvio(bol));
      toast.success('Boleto e PIX enviados na conversa');
      try {
        const dias = await lancarAcordo();
        toast.success(dias > 0 ? 'Acordo lançado em Meus Acordos' : 'Acordo lançado — confira os dias de atraso em Meus Acordos');
      } catch (e) {
        setErro(`Boleto enviado, mas o acordo não foi lançado: ${String((e as Error)?.message || e)}. Use o botão "+" da conversa.`);
        return;
      }
      onOpenChange(false);
    } catch (e) { setErro(String((e as Error)?.message || e)); }
    finally { setOcupado(''); }
  };

  const textoEnvio = (boleto: Boleto | null) => {
    const nome = (dados?.cliente.nome || '').split(' ')[0];
    return [
      `Olá${nome ? `, ${nome}` : ''}! Seu acordo foi formalizado: *${n}x de ${fmt(parcela)}* (total ${fmt(vTotal)}).`,
      '', `📅 *1º vencimento:* ${fmtData(boleto?.vencimento || primeiroVenc)}`,
      boleto?.valor ? `💰 *Valor deste boleto:* ${fmt(boleto.valor)}` : null,
      boleto?.pixCode ? `\n🔑 *PIX copia e cola:*\n${boleto.pixCode}` : null,
      boleto?.invoiceUrl ? `\n📄 *Boleto (PDF):* ${boleto.invoiceUrl}` : null,
      !boleto?.invoiceUrl && boleto?.barcode ? `\n📄 *Linha digitável do boleto:*\n${boleto.barcode}` : null,
      (dados?.cliente.carteira === '217490215' || /odres/i.test(dados?.cliente.carteira || ''))
        ? '\nVocê também pode acompanhar seu acordo pelo site:\n🌐 https://clientes.odrescred.com.br/'
        : '\nVocê também pode acompanhar seu acordo pelo *App UME:*\n📲 Baixe o app: https://meusacordos.com.br/app-ume',
      '', 'Qualquer dúvida, estou à disposição!',
    ].filter((l) => l !== null).join('\n');
  };

  const [sessaoUmeAt, setSessaoUmeAt] = useState<SessaoUmeAtendente | null>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Acordo parcelado UME / Odres (API oficial)</DialogTitle></DialogHeader>
        <UmeLoginBox open={open} sessao={sessaoUmeAt} onSessao={setSessaoUmeAt} />

        <div className="flex gap-2">
          <Input value={formatCpf(soDigitos(cpf))} onChange={(e) => setCpf(soDigitos(e.target.value).slice(0, 11))} className="max-w-[190px]" placeholder="000.000.000-00" />
          <Button variant="outline" onClick={() => void carregar()} disabled={carregando}>
            {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}<span className="ml-2">Buscar parcelas</span>
          </Button>
          <Button variant="outline" onClick={() => void carregar(cpf, true)} disabled={carregando} title="Consultar a UME novamente agora, sem usar dados salvos">
            <RefreshCw className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`} /><span className="ml-2">Atualizar</span>
          </Button>
        </div>

        {erro && <div className="rounded border border-destructive/40 bg-destructive/10 p-3 text-sm whitespace-pre-wrap">{erro}</div>}

        {dados && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              <div><div className="text-xs text-muted-foreground">Nome</div><div className="font-medium">{dados.cliente.nome || '—'}</div></div>
              <div><div className="text-xs text-muted-foreground">ID UME</div><div className="font-medium">{dados.cliente.borrowerId}</div></div>
              <div><div className="text-xs text-muted-foreground">Parcelas em aberto</div><div className="font-medium">{dados.parcelas.length}</div></div>
              <div><div className="text-xs text-muted-foreground">Total em aberto</div><div className="font-medium">{fmt(dados.totalAberto)}</div></div>
            </div>
            <p className="text-[11px] text-muted-foreground">Base do arquivo de {fmtData(dados.cliente.dataLote)}.</p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="space-y-1"><Label className="text-xs">Total do acordo</Label><Input value={totalAcordo} onChange={(e) => setTotalAcordo(e.target.value)} /></div>
              <div className="space-y-1"><Label className="text-xs">Nº de parcelas</Label><Input value={nParcelas} onChange={(e) => setNParcelas(e.target.value.replace(/\D/g, '').slice(0, 2))} /></div>
              <div className="space-y-1"><Label className="text-xs">1º vencimento</Label><Input type="date" value={primeiroVenc} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setPrimeiroVenc(e.target.value)} /></div>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <Badge variant="secondary">{n > 1 && ultimaParcela !== parcela ? `${n - 1}x de ${fmt(parcela)} + última de ${fmt(ultimaParcela)}` : `Parcela: ${fmt(parcela)}`}</Badge>
              {acrescimo > 0 ? <Badge variant="secondary">Acréscimo: {fmt(acrescimo)}</Badge> : <Badge variant="secondary">Desconto: {fmt(desconto)}</Badge>}
            </div>
            <p className="text-xs text-muted-foreground">O sistema envia à UME exatamente o total combinado: a diferença para a dívida atualizada na UME vai como desconto, sem juros extras.</p>
            {n > 1 && parcela > 0 && parcela < 100 && <p className="text-xs text-destructive">Parcela mínima é R$ 100.</p>}

            {simulacao && (
              <div className="space-y-1 rounded border p-3 text-sm">
                <div className="font-medium">Simulação devolvida pela UME</div>
                <pre className="whitespace-pre-wrap text-xs text-muted-foreground">{resumoResultado(simulacao) || JSON.stringify(simulacao, null, 2).slice(0, 2000)}</pre>
              </div>
            )}

            {dados.online && !efetivado && (
              <div className="space-y-2 rounded border p-3 text-sm">
                <p>Este CPF não veio no arquivo de parcelas de hoje (comum quando há acordos antigos quebrados). Dados obtidos na consulta online da UME{dados.cliente.diasAtraso ? ` · ${dados.cliente.diasAtraso} dias de atraso` : ''}.</p>
                <p className="text-xs text-muted-foreground">A simulação pela API precisa das parcelas do arquivo. Efetive o acordo no backoffice UME e clique abaixo para gerar o boleto/PIX e lançar em Meus Acordos.</p>
                <Button size="sm" variant="outline" disabled={!pode || !!ocupado} onClick={() => { if (window.confirm(`Confirma que o acordo ${n}x (total ${fmt(vTotal)}) já foi efetivado no backoffice UME, com 1º vencimento ${fmtData(primeiroVenc)}?\n\nO boleto só sai certo se o acordo já existir na UME com o mesmo valor e data. Se não bater, o sistema não envia nada ao cliente.`)) { setEfetivado({ origem: 'backoffice' }); onEfetivado?.({ cpf: soDigitos(cpf), nome: dados.cliente.nome || nomeContato || '', total: round2(vTotal), parcelas: n, primeiroVencimento: primeiroVenc, observacao: `acordo efetivado no backoffice UME, ID UME ${dados.cliente.borrowerId}` }); } }}>
                  <CheckCircle2 className="mr-2 h-4 w-4" /> Acordo já efetivado no backoffice
                </Button>
              </div>
            )}
            {!dados.online && <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void executar('simular')} disabled={!pode || !!ocupado || !!efetivado}>
                {ocupado === 'simular' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />} Simular na UME
              </Button>
              <Button onClick={() => void executar('efetivar')} disabled={!simulacao || !!ocupado || !!efetivado}>
                {ocupado === 'efetivar' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />} {efetivado ? 'Acordo efetivado' : 'Efetivar acordo'}
              </Button>
            </div>}

            {efetivado && (
              <div className="space-y-2 rounded border p-3 text-sm">
                <div className="font-medium">Acordo registrado na UME</div>
                {efetivado.origem !== 'backoffice' && <pre className="whitespace-pre-wrap text-xs text-muted-foreground">{resumoResultado(efetivado) || JSON.stringify(efetivado, null, 2).slice(0, 1500)}</pre>}
                <Button size="sm" onClick={() => void gerarBoleto()} disabled={!!ocupado || !onEnviar}>
                  {ocupado === 'boleto' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Barcode className="mr-2 h-4 w-4" />} Gerar boleto e PIX da primeira parcela e enviar na conversa
                </Button>
                <div className="space-y-1 max-w-sm">
                  <Label className="text-xs">Lançar acordo para</Label>
                  {isAdmin ? (
                    <Select value={operadorId ?? ''} onValueChange={setOperadorId}>
                      <SelectTrigger><SelectValue placeholder="Selecione o operador" /></SelectTrigger>
                      <SelectContent>{operadores.map((o) => <SelectItem key={o.id} value={o.id}>{o.nome || o.email}</SelectItem>)}</SelectContent>
                    </Select>
                  ) : <Input value={meuNome} disabled />}
                </div>
                <p className="text-xs text-muted-foreground">Ao gerar o boleto, o acordo é lançado automaticamente em Meus Acordos para o operador escolhido.</p>
              </div>
            )}
          </div>
        )}
        <p className="text-[11px] text-muted-foreground">Nada é efetivado sem simular e confirmar. Cada simulação e acordo fica registrado com seu usuário.</p>
      </DialogContent>
    </Dialog>
  );
}
