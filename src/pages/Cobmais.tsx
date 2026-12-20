import { Discador3c } from '@/components/telefonia/Discador3c';
import { DiscadorAtendimento3c, receberFichaAutomaticamente } from '@/components/telefonia/DiscadorAtendimento3c';
import { Ligar3c, ConfigurarTelefonia3c, useTelefoniaAccess } from '@/components/telefonia/Telefonia3c';
import { useState, FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, Search, Phone, MapPin, Mail, FileText, Clock } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const brl = (v: number | null | undefined) =>
  (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dt = (s?: string | null) => (s ? new Date(s.length === 10 ? s + 'T12:00:00' : s).toLocaleDateString('pt-BR') : '-');
const dth = (s?: string | null) => (s ? new Date(s).toLocaleString('pt-BR') : '-');
const fmtCpf = (c: string) => c?.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') ?? c;
const fmtTel = (t: string) => {
  const d = (t || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  return d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : t;
};
const credLabel = (c?: string) => (c === '217490215' ? 'ODRES CRED' : c === '201845262' ? 'UME' : c || '-');

const CAMPOS = ['nome', 'cpf', 'telefone', 'contrato', 'credor', 'atraso_de', 'atraso_ate', 'acordo'] as const;

type Item = {
  cpf: string; nome: string; contrato: string; credor: string; atraso: number; parcelas: number;
  total: number; total_atraso: number; acordo: boolean; operador: string | null; sem_parcelas_lote?: boolean;
};

function Pesquisa() {
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState<Record<string, string>>(() =>
    Object.fromEntries(CAMPOS.map((c) => [c, params.get(c) ?? (c === 'credor' || c === 'acordo' ? 'todos' : '')])),
  );
  const ativo = CAMPOS.some((c) => params.get(c) && !['credor', 'acordo'].includes(c));

  const { data, isFetching, error } = useQuery({
    queryKey: ['cobmais-pesquisa', params.toString()],
    enabled: ativo,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const n = (k: string) => (params.get(k) ? Number(params.get(k)) : null);
      const { data, error } = await supabase.rpc('cobmais_pesquisar' as any, {
        p_nome: params.get('nome') || null,
        p_cpf: params.get('cpf') || null,
        p_telefone: params.get('telefone') || null,
        p_contrato: params.get('contrato') || null,
        p_credor: params.get('credor') && params.get('credor') !== 'todos' ? params.get('credor') : null,
        p_atraso_de: n('atraso_de'),
        p_atraso_ate: n('atraso_ate'),
        p_acordo: params.get('acordo') || 'todos',
      });
      if (error) throw error;
      return data as { total_clientes: number; total_contratos: number; total_resultados?: number; itens: Item[] };
    },
  });

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (params.has('atender')) p.set('atender', params.get('atender')!);
    Object.entries(form).forEach(([k, v]) => v && v !== 'todos' && p.set(k, v.trim()));
    setParams(p);
  };
  const limpar = () => {
    setForm(Object.fromEntries(CAMPOS.map((c) => [c, c === 'credor' || c === 'acordo' ? 'todos' : ''])));
    const p = new URLSearchParams();
    if (params.has('atender')) p.set('atender', params.get('atender')!);
    setParams(p);
  };
  const set = (k: string) => (e: any) => setForm((f) => ({ ...f, [k]: typeof e === 'string' ? e : e.target.value }));
  const abrir = (cpf: string) => {
    const p = new URLSearchParams(params);
    p.set('ficha', cpf);
    setParams(p);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-lg">Pesquisa de Clientes</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={buscar} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1"><Label htmlFor="cm-nome">Nome</Label><Input id="cm-nome" value={form.nome} onChange={set('nome')} /></div>
            <div className="space-y-1"><Label htmlFor="cm-cpf">CPF/CNPJ</Label><Input id="cm-cpf" value={form.cpf} onChange={set('cpf')} /></div>
            <div className="space-y-1"><Label htmlFor="cm-tel">Telefone</Label><Input id="cm-tel" value={form.telefone} onChange={set('telefone')} /></div>
            <div className="space-y-1"><Label htmlFor="cm-ctr">Contrato</Label><Input id="cm-ctr" value={form.contrato} onChange={set('contrato')} /></div>
            <div className="space-y-1">
              <Label>Credor</Label>
              <Select value={form.credor} onValueChange={set('credor')}>
                <SelectTrigger aria-label="Credor"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">TODOS</SelectItem>
                  <SelectItem value="odres">ODRES CRED</SelectItem>
                  <SelectItem value="ume">UME</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label htmlFor="cm-de">Atraso de</Label><Input id="cm-de" type="number" min={0} value={form.atraso_de} onChange={set('atraso_de')} /></div>
              <div className="space-y-1"><Label htmlFor="cm-ate">Até</Label><Input id="cm-ate" type="number" min={0} value={form.atraso_ate} onChange={set('atraso_ate')} /></div>
            </div>
            <div className="space-y-1">
              <Label>Acordo</Label>
              <Select value={form.acordo} onValueChange={set('acordo')}>
                <SelectTrigger aria-label="Acordo"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">TODOS</SelectItem>
                  <SelectItem value="sim">SIM</SelectItem>
                  <SelectItem value="nao">NÃO</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <Button type="submit" className="flex-1"><Search className="mr-2 h-4 w-4" />Pesquisar</Button>
              <Button type="button" variant="outline" onClick={limpar}>Limpar</Button>
            </div>
          </form>
          <p className="mt-2 text-xs text-muted-foreground">Informe pelo menos nome (3 letras), CPF, telefone ou contrato.</p>
        </CardContent>
      </Card>

      {error && <p className="text-sm text-destructive">{(error as any).message}</p>}
      {isFetching && <p className="text-sm text-muted-foreground">Pesquisando...</p>}
      {data && !isFetching && (
        <Card>
          <CardHeader className="flex flex-row items-center gap-4 space-y-0">
            <Badge variant="secondary">{data.total_contratos} contrato(s)</Badge>
            <Badge variant="secondary">{data.total_clientes} cliente(s)</Badge>
            {(data.total_resultados ?? data.total_contratos) > data.itens.length && (
              <span className="text-xs text-muted-foreground">Mostrando os primeiros {data.itens.length}; refine a busca.</span>
            )}
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead><TableHead>CPF/CNPJ</TableHead><TableHead>Credor</TableHead>
                  <TableHead>Contrato</TableHead><TableHead className="text-right">Atraso</TableHead>
                  <TableHead className="text-right">Em atraso</TableHead><TableHead>Acordo</TableHead>
                  <TableHead>Operador</TableHead><TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.itens.length === 0 && (
                  <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground">Nenhum cliente encontrado.</TableCell></TableRow>
                )}
                {data.itens.map((i) => (
                  <TableRow key={i.cpf + i.contrato}>
                    <TableCell className="font-medium">{i.nome}</TableCell>
                    <TableCell>{fmtCpf(i.cpf)}</TableCell>
                    <TableCell>{i.credor}</TableCell>
                    <TableCell>{i.sem_parcelas_lote ? <Badge variant="outline">Sem parcelas no lote atual</Badge> : i.contrato}</TableCell>
                    <TableCell className="text-right">{i.sem_parcelas_lote ? '—' : i.atraso}</TableCell>
                    <TableCell className="text-right">{i.sem_parcelas_lote ? '—' : brl(i.total_atraso)}</TableCell>
                    <TableCell>{i.acordo ? <Badge>SIM</Badge> : <Badge variant="outline">NÃO</Badge>}</TableCell>
                    <TableCell>{i.operador ?? '-'}</TableCell>
                    <TableCell><Button size="sm" onClick={() => abrir(i.cpf)}>Abrir</Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Ficha({ cpf }: { cpf: string }) {
  const [params, setParams] = useSearchParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ['cobmais-ficha', cpf],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('cobmais_ficha' as any, { p_cpf: cpf });
      if (error) throw error;
      return data as any;
    },
  });
  const voltar = () => { const p = new URLSearchParams(params); p.delete('ficha'); setParams(p); };

  const c = data?.cliente;
  const parcelas: any[] = data?.parcelas ?? [];
  const pagamentos: any[] = data?.pagamentos ?? [];
  const acordos: any[] = data?.acordos ?? [];
  const telefones: string[] = Array.from(new Set([...(c?.telefones ?? []), ...(c?.telefone ? [c.telefone] : [])]));
  const telefonesExtra: string[] = ((data?.telefones_extra ?? []) as any[]).map((e) => String(e.telefone)).filter((t) => !telefones.some((x) => x.slice(-8) === t.slice(-8)));
  // Telefones enriquecidos ficam visíveis como pista, mas não autorizam ligação pela ficha do CPF.
  const todosTel = [...telefones];
  const sufixos = todosTel.map((t) => t.replace(/\D/g, '').slice(-8));
  const qc = useQueryClient();
  const { data: bloqueados } = useQuery({
    queryKey: ['cobmais-blacklist', cpf, sufixos.join(',')],
    enabled: sufixos.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('cobmais_blacklist_status' as any, { p_sufixos: sufixos });
      if (error) throw error;
      return new Map(((data as any[]) ?? []).map((r) => [r.telefone_sufixo, r]));
    },
  });
  const marcar = useMutation({
    mutationFn: async ({ tel, bloquear }: { tel: string; bloquear: boolean }) => {
      const { error } = await supabase.rpc('cobmais_blacklist_telefone' as any, {
        p_telefone: tel, p_cpf: cpf, p_credor: credLabel(c?.carteira), p_nome: c?.nome ?? null, p_bloquear: bloquear,
      });
      if (error) throw error;
    },
    onSuccess: (_d, v) => { toast.success(v.bloquear ? 'Número enviado para a blacklist' : 'Número retirado da blacklist'); qc.invalidateQueries({ queryKey: ['cobmais-blacklist', cpf] }); },
    onError: (e: any) => toast.error(e.message),
  });
  const acaoTel = (t: string) => {
    const b = bloqueados?.get(t.replace(/\D/g, '').slice(-8));
    if (b) {
      const meu = b.motivo === 'Marcado manualmente no COBMAIS';
      return <>
        <Badge variant="destructive">{b.categoria === 'sem_whatsapp' ? 'Sem WhatsApp' : 'Blacklist'}</Badge>
        {meu && <Button size="sm" variant="ghost" className="h-7" disabled={marcar.isPending} onClick={() => marcar.mutate({ tel: t, bloquear: false })}>Desfazer</Button>}
      </>;
    }
    return <Button size="sm" variant="outline" className="h-7" disabled={marcar.isPending}
      onClick={() => { if (window.confirm(`O número ${fmtTel(t)} não receberá mais mensagens. Confirmar?`)) marcar.mutate({ tel: t, bloquear: true }); }}>Blacklist</Button>;
  };
  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando ficha...</p>;
  if (error) return <p className="text-sm text-destructive">{(error as any).message}</p>;
  const contratos = Object.entries(
    parcelas.reduce((acc: Record<string, any[]>, p) => { (acc[p.contrato || '-'] ||= []).push(p); return acc; }, {}),
  ) as [string, any[]][];
  const totalAtraso = parcelas.filter((p) => p.atraso > 0).reduce((s, p) => s + Number(p.valor || 0), 0);
  const acordoAtivo = acordos.find((a) => a.status === 'ativo');

  const eventos = [
    ...(c?.primeiro_lote ? [{ data: c.primeiro_lote, titulo: 'Entrada na carteira', texto: `Primeiro arquivo SFTP ${credLabel(c.carteira)}` }] : []),
    ...(c?.data_lote ? [{ data: c.atualizado_em || c.data_lote, titulo: 'Importação de arquivo SFTP', texto: `Lote de ${dt(c.data_lote)}: ${parcelas.length} parcela(s) em aberto` }] : []),
    ...(c?.telefones_lote ? [{ data: c.telefones_lote, titulo: 'Telefones atualizados', texto: `${telefones.length} telefone(s) pelo SFTP` }] : []),
    ...pagamentos.map((p) => ({ data: p.data_pagamento || p.importado_em, titulo: 'Pagamento recebido (SFTP)', texto: `Contrato ${p.contrato ?? '-'} • ${brl(p.valor_pago ?? p.valor)}${p.arquivo ? ` • ${p.arquivo}` : ''}` })),
    ...acordos.map((a) => ({ data: a.criado_em, titulo: `Acordo ${a.status}`, texto: `${a.parcelas}x • ${brl(a.valor_total)} • ${a.operador ?? '-'}` })),
  ].sort((a, b) => String(b.data).localeCompare(String(a.data)));

  if (!c && acordos.length === 0) {
    return (
      <div className="space-y-3">
        <Button variant="outline" onClick={voltar}><ArrowLeft className="mr-2 h-4 w-4" />Voltar</Button>
        <p className="text-muted-foreground">Cliente não encontrado nos arquivos do SFTP.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Button variant="outline" onClick={voltar}><ArrowLeft className="mr-2 h-4 w-4" />Voltar à pesquisa</Button>
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <CardContent className="flex flex-wrap items-center gap-x-8 gap-y-2 pt-6">
              <h2 className="text-xl font-semibold">{c?.nome ?? acordos[0]?.cliente_nome ?? '-'}</h2>
              <span className="text-sm"><span className="text-muted-foreground">CPF: </span>{fmtCpf(cpf)}</span>
              <span className="text-sm"><span className="text-muted-foreground">Nascimento: </span>{dt(c?.data_nascimento)}</span>
              <Badge variant="secondary">{credLabel(c?.carteira)}</Badge>
              {acordoAtivo && <Badge>Acordo ativo • {acordoAtivo.operador ?? '-'}</Badge>}
            </CardContent>
          </Card>

          <Tabs defaultValue="telefones">
            <TabsList>
              <TabsTrigger value="telefones"><Phone className="mr-1 h-3 w-3" />Telefone {telefones.length + telefonesExtra.length}</TabsTrigger>
              <TabsTrigger value="endereco"><MapPin className="mr-1 h-3 w-3" />Endereço</TabsTrigger>
              <TabsTrigger value="email"><Mail className="mr-1 h-3 w-3" />E-mail</TabsTrigger>
              <TabsTrigger value="dados"><FileText className="mr-1 h-3 w-3" />Dados</TabsTrigger>
            </TabsList>
            <TabsContent value="telefones">
              <Card><CardContent className="pt-4">
                {telefones.length || telefonesExtra.length ? <ul className="space-y-1">
                  {telefones.map((t) => <li key={t} className="flex items-center gap-2">{fmtTel(t)}<Ligar3c telefone={t} origem="cobmais" cpf={cpf} bloqueado={bloqueados?.get(t.replace(/\D/g, '').slice(-8))?.categoria !== 'sem_whatsapp' && !!bloqueados?.get(t.replace(/\D/g, '').slice(-8))} />{acaoTel(t)}</li>)}
                  {telefonesExtra.map((t) => <li key={t} className="flex items-center gap-2">{fmtTel(t)}<Badge variant="outline">Não confirmado</Badge>{acaoTel(t)}</li>) }
                </ul>
                  : <p className="text-muted-foreground">-</p>}
              </CardContent></Card>
            </TabsContent>
            <TabsContent value="endereco"><Card><CardContent className="pt-4 text-muted-foreground">{c?.endereco || '-'}</CardContent></Card></TabsContent>
            <TabsContent value="email"><Card><CardContent className="pt-4 text-muted-foreground">{c?.email || '-'}</CardContent></Card></TabsContent>
            <TabsContent value="dados">
              <Card><CardContent className="grid gap-1 pt-4 text-sm sm:grid-cols-2">
                <span><span className="text-muted-foreground">Credor: </span>{credLabel(c?.carteira)}</span>
                <span><span className="text-muted-foreground">Último arquivo: </span>{dt(c?.data_lote)}</span>
                <span><span className="text-muted-foreground">Na carteira desde: </span>{dt(c?.primeiro_lote)}</span>
                <span><span className="text-muted-foreground">Acordos no sistema: </span>{acordos.length}</span>
              </CardContent></Card>
            </TabsContent>
          </Tabs>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-lg">Contratos</CardTitle>
              <span className="text-sm">Total em Atraso <strong className="text-destructive">{contratos.length ? brl(totalAtraso) : '—'}</strong></span>
            </CardHeader>
            <CardContent className="space-y-4">
              {contratos.length === 0 && <p className="text-muted-foreground">Cadastro encontrado no SFTP, sem parcelas no lote atual. Isso não confirma quitação; consulte a Calculadora UME para verificar a situação atual.</p>}
              {contratos.map(([ctr, ps]) => {
                const atraso = Math.max(0, ...ps.map((p) => p.atraso));
                return (
                  <div key={ctr} className="rounded-md border">
                    <div className="flex flex-wrap gap-x-6 gap-y-1 border-b bg-muted/40 px-3 py-2 text-sm">
                      <strong>Contrato {ctr}</strong>
                      <span>{ps[0]?.credor}</span>
                      <span>Atraso: {atraso}</span>
                      <span>Parcelas: {ps.length}</span>
                      <span>Saldo: {brl(ps.reduce((s, p) => s + Number(p.valor || 0), 0))}</span>
                    </div>
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>Nº</TableHead><TableHead>Vencimento</TableHead><TableHead className="text-right">Valor</TableHead>
                        <TableHead className="text-right">Atraso</TableHead><TableHead>Status</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {ps.map((p, i) => (
                          <TableRow key={p.installment_id}>
                            <TableCell>{i + 1}</TableCell>
                            <TableCell>{dt(p.vencimento)}</TableCell>
                            <TableCell className="text-right">{brl(p.valor)}</TableCell>
                            <TableCell className="text-right">{p.atraso}</TableCell>
                            <TableCell>{p.atraso > 0 ? <Badge variant="destructive">Em atraso</Badge> : <Badge variant="outline">A vencer</Badge>}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                );
              })}
              {pagamentos.length > 0 && (
                <div className="rounded-md border">
                  <div className="border-b bg-muted/40 px-3 py-2 text-sm font-semibold">Pagamentos recebidos (SFTP)</div>
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>Contrato</TableHead><TableHead>Vencimento</TableHead><TableHead>Pago em</TableHead>
                      <TableHead className="text-right">Valor pago</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {pagamentos.map((p, i) => (
                        <TableRow key={i}>
                          <TableCell>{p.contrato ?? '-'}</TableCell><TableCell>{dt(p.vencimento)}</TableCell>
                          <TableCell>{dt(p.data_pagamento)}</TableCell><TableCell className="text-right">{brl(p.valor_pago ?? p.valor)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Clock className="h-4 w-4" />Eventos</CardTitle></CardHeader>
          <CardContent>
            {eventos.length === 0 ? <p className="text-muted-foreground">Sem eventos.</p> : (
              <ol className="space-y-3 border-l pl-4">
                {eventos.slice(0, 60).map((e, i) => (
                  <li key={i} className="text-sm">
                    <div className="text-xs text-muted-foreground">{String(e.data).length > 10 ? dth(e.data) : dt(e.data)}</div>
                    <div className="font-medium">{e.titulo}</div>
                    <div className="text-muted-foreground">{e.texto}</div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Resumo() {
  const { data } = useQuery({
    queryKey: ['cobmais-resumo'],
    staleTime: 30 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('cobmais_resumo' as any);
      if (error) throw error;
      return data as { ume: number; odres: number; total: number; ultimo_lote: string | null };
    },
  });
  const n = (v?: number) => (v ?? 0).toLocaleString('pt-BR');
  const cards = [
    { t: 'UME', v: data?.ume },
    { t: 'ODRES CRED', v: data?.odres },
    { t: 'TOTAL', v: data?.total },
  ];
  return (
    <div className="space-y-1">
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <Card key={c.t} className={c.t === 'TOTAL' ? 'border-primary' : ''}>
            <CardContent className="pt-5">
              <div className="text-xs font-medium text-muted-foreground">{c.t}</div>
              <div className="text-2xl font-bold">{data ? n(c.v) : '...'} <span className="text-sm font-normal text-muted-foreground">CPFs</span></div>
            </CardContent>
          </Card>
        ))}
      </div>
      {data?.ultimo_lote && (
        <p className="text-xs text-muted-foreground">Atualizado com o arquivo SFTP de {dt(data.ultimo_lote)}</p>
      )}
    </div>
  );
}

export default function Cobmais() {
  const [params, setParams] = useSearchParams();
  const {ligar:podeDiscador} = useTelefoniaAccess();
  const ficha = params.get('ficha');
  return (
    <AppLayout>
      <div className="mx-auto max-w-7xl space-y-4 p-4 md:p-6">
        <div className="flex items-center justify-between gap-2"><h1 className="text-2xl font-semibold">COBMAIS</h1><ConfigurarTelefonia3c /></div>
        {podeDiscador&&<DiscadorAtendimento3c ativo={receberFichaAutomaticamente(params.get('atender'))} onAtivo={v=>setParams(p=>{const next=new URLSearchParams(p);next.set('atender',v?'1':'0');return next;})} onFicha={cpf=>setParams(p=>{const next=new URLSearchParams(p);next.set('ficha',cpf);next.set('aba','carteira');return next;})}/>}
        <Tabs value={podeDiscador && params.get('aba')==='discador'?'discador':'carteira'} onValueChange={v=>setParams(p=>{const next=new URLSearchParams(p);next.set('aba',v);return next;})}>
          <TabsList><TabsTrigger value="carteira">Carteira</TabsTrigger>{podeDiscador&&<TabsTrigger value="discador">Discador</TabsTrigger>}</TabsList>
          <TabsContent value="carteira">{ficha ? <Ficha cpf={ficha} /> : <><Resumo /><Pesquisa /></>}</TabsContent>
          {podeDiscador&&<TabsContent value="discador"><Discador3c onFicha={cpf=>setParams(p=>{const next=new URLSearchParams(p);next.set('ficha',cpf);next.set('aba','carteira');return next;})}/></TabsContent>}
        </Tabs>
      </div>
    </AppLayout>
  );
}
