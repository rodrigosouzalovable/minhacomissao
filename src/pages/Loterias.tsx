import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChevronLeft, ChevronRight, RefreshCw, ExternalLink, Trophy, Dices, Loader2, Download, AlertTriangle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { MODALIDADES, probabilidadeMaxima, type Modalidade, type Resultado, type Extras } from '../../supabase/functions/_shared/loterias-motor';

type Palpite={id:string;concurso:number;data_alvo:string;estrategia:string;dezenas:number[];extras:Extras;criado_em:string;conferido_em:string|null;acertos:number|null;premio:number|null;aviso_em:string|null;amostra:number};
type Desempenho={estrategia:string;conferidos:number;premiados:number;premios:number|null};
type Painel={total_historico:number;ultimo:Resultado|null;historico:Resultado[];frequencias:{numero:number;vezes:number}[];palpites:Palpite[];desempenho:Desempenho[]};
const nomes:Record<string,string>={principal:'Palpite principal',frequentes:'Frequência histórica',atrasadas:'Atrasos recentes',aleatorio:'Referência aleatória',solicitado:'Palpite solicitado'};
const brl=(n:number)=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const dia=(s:string|null|undefined)=>s?new Date(`${s}T12:00:00`).toLocaleDateString('pt-BR'):'Não divulgada';
const horario=(s:string)=>new Date(s).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
function Dezenas({numeros,id,small=false}:{numeros:number[];id:Modalidade;small?:boolean}) {
  return <div className="flex flex-wrap gap-2">{numeros.map((n,i)=><div key={`${i}-${n}`} className="flex flex-col items-center gap-1">
    {id==='supersete'&&<span className="text-xs text-muted-foreground">C{i+1}</span>}
    {id==='loteca'&&<span className="text-xs text-muted-foreground">J{i+1}</span>}
    <span className={`${small?'h-8 min-w-8 text-xs':'h-11 min-w-11 text-sm'} inline-flex items-center justify-center rounded-full border border-primary/20 bg-primary/10 px-2 font-semibold tabular-nums text-primary`}>
      {id==='federal'?String(n).padStart(6,'0'):id==='loteca'?(n===0?'X':n):String(n).padStart(id==='supersete'?1:2,'0')}
    </span></div>)}</div>;
}
function ExtrasView({extras}:{extras:Extras}) {return <div className="mt-3 flex flex-wrap gap-2 text-sm">{extras.trevos&&<Badge variant="outline">Trevos: {extras.trevos.join(' · ')}</Badge>}{extras.mes&&<Badge variant="outline">Mês: {extras.mes}</Badge>}{extras.time&&<Badge variant="outline">Time: {extras.time}</Badge>}</div>;}
async function chamar(acao:string,modalidade?:Modalidade){
  const {data,error}=await supabase.functions.invoke('loterias-sync',{body:{acao,...(modalidade?{modalidade}:{})}});
  if(error){let msg=error.message;if(error instanceof FunctionsHttpError){const raw=await error.context.text();try{msg=JSON.parse(raw).error||msg;}catch{/* Preserve safe generic error. */}}throw new Error(msg);}
  if(!data.ok)throw new Error(data.error||'Não foi possível atualizar');
  return data;
}
export default function Loterias(){
  const [modalidade,setModalidade]=useState<Modalidade>('lotofacil');
  const [pagina,setPagina]=useState(0);
  const [ocupado,setOcupado]=useState<string|null>(null);
  const qc=useQueryClient();
  const solicitacao=useRef<{id:string;modalidade:Modalidade;concurso:number}|null>(null);
  const [novo,setNovo]=useState<Palpite|null>(null);
  const q=useQuery({queryKey:['loterias','painel',modalidade],staleTime:300_000,queryFn:async()=>{const {data,error}=await supabase.rpc('loterias_painel',{p_modalidade:modalidade});if(error)throw error;return data as unknown as Painel;}});
  const sync=useQuery({queryKey:['loterias','sync'],staleTime:300_000,queryFn:async()=>{const {data,error}=await supabase.from('loterias_sync').select('*').order('modalidade');if(error)throw error;return data;}});
  const cfg=useQuery({queryKey:['loterias','config'],staleTime:300_000,queryFn:async()=>{const {data,error}=await supabase.from('loterias_config').select('ativo,alertas,ultima_execucao').eq('id',1).single();if(error)throw error;return data;}});
  const hist=useQuery({queryKey:['loterias','historico',modalidade,pagina],staleTime:300_000,queryFn:async()=>{const {data,error}=await supabase.from('loterias_resultados').select('*').eq('modalidade',modalidade).order('concurso',{ascending:false}).range(pagina*20,pagina*20+19);if(error)throw error;return data as unknown as Resultado[];}});
  const [pagPal,setPagPal]=useState(0);
  const todos=useQuery({queryKey:['loterias','todos',modalidade,pagPal],staleTime:300_000,queryFn:async()=>{const {data,error,count}=await supabase.from('loterias_palpites').select('id,concurso,data_alvo,estrategia,dezenas,extras,criado_em,acertos,premio',{count:'exact'}).eq('modalidade',modalidade).order('concurso',{ascending:false}).order('criado_em',{ascending:false}).order('id').range(pagPal*30,pagPal*30+29);if(error)throw error;return {rows:data as unknown as Palpite[],count:count||0};}});
  const gerar=useMutation({mutationFn:async()=>{
    const concurso=q.data?.ultimo?.proximo_concurso;
    if(!concurso)throw new Error('Atualize os resultados para consultar o próximo concurso.');
    if(!solicitacao.current||solicitacao.current.modalidade!==modalidade||solicitacao.current.concurso!==concurso)solicitacao.current={id:crypto.randomUUID(),modalidade,concurso};
    const {data,error}=await supabase.functions.invoke('loterias-sync',{body:{acao:'gerar',modalidade,concurso,solicitacao_id:solicitacao.current.id}});
    if(error){let msg=error.message;if(error instanceof FunctionsHttpError){try{msg=(await error.context.json()).error||msg;}catch{/* Keep the safe error. */}}throw new Error(msg);}
    if(data?.ocupado)throw new Error('Atualização em andamento. Tente novamente após a conclusão.');
    if(!data?.palpite)throw new Error(data?.pausado?'Ative a rotina diária para gerar palpites.':'Não foi possível gravar o palpite.');
    return data.palpite as Palpite;
  },onSuccess:async palpite=>{solicitacao.current=null;setNovo(palpite);setPagPal(0);toast.success('Novo palpite gravado no histórico');await qc.invalidateQueries({queryKey:['loterias']});},onError:e=>toast.error(e.message)});
  const reps=useQuery({queryKey:['loterias','repeticoes',modalidade],staleTime:300_000,queryFn:async()=>{const {data,error}=await supabase.from('loterias_repeticoes').select('palpite_id,concurso').eq('modalidade',modalidade);if(error)throw error;return data;}});
  const atualizar=async(acao:string)=>{
    setOcupado(acao);
    try{const d=await chamar(acao,acao==='historico'?modalidade:undefined);if(d.pausado)toast.info('Rotina pausada');else if(d.ocupado)toast.info('Atualização já em andamento');else{const erros=d.resultados?.filter((r:any)=>r.erro)||[];toast[erros.length?'warning':'success'](acao==='historico'?`${d.importados} concursos importados${d.invalidos?`; ${d.invalidos} incompletos` : ''}`:erros.length?`Atualizado; ${erros.length} modalidade(s) indisponível(is)`:'Resultados e palpites atualizados');}await qc.invalidateQueries({queryKey:['loterias']});}catch(e){toast.error(e instanceof Error?e.message:'Falha na atualização');}finally{setOcupado(null);}
  };
  const configurar=async(campo:'ativo'|'alertas',valor:boolean)=>{setOcupado(campo);const {error}=await supabase.from('loterias_config').update(campo==='ativo'?{ativo:valor}:{alertas:valor}).eq('id',1);if(error)toast.error(error.message);await qc.invalidateQueries({queryKey:['loterias','config']});setOcupado(null);};
  const data=q.data;const ultimo=data?.ultimo;const m=MODALIDADES.find(v=>v.id===modalidade);const estado=sync.data?.find(s=>s.modalidade===modalidade);
  const pendentes=data?.palpites.filter(p=>!p.conferido_em)||[];
  const principal=pendentes.find(p=>p.estrategia==='principal');
  const total=data?.desempenho.find(d=>d.estrategia==='principal');
  const p=probabilidadeMaxima(modalidade);
  const oficiais:Record<Modalidade,string>={megasena:'Mega-Sena',lotofacil:'Lotofacil',quina:'Quina',lotomania:'Lotomania',timemania:'Timemania',duplasena:'Dupla-Sena',federal:'Federal',loteca:'Loteca',diadesorte:'Dia-de-Sorte',supersete:'Super-Sete',maismilionaria:'Mais-Milionaria'};
  return <AppLayout><div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><div className="mb-2 flex items-center gap-2 text-primary"><Dices className="h-5 w-5"/><span className="text-xs font-semibold uppercase">Laboratório de simulações</span></div><h1 className="text-3xl font-bold">Loterias</h1><p className="mt-1 text-sm text-muted-foreground">Resultados, palpites registrados e premiações hipotéticas.</p></div>
      <Button variant="outline" disabled={!!ocupado||!cfg.data?.ativo} onClick={()=>atualizar('sincronizar')}>{ocupado==='sincronizar'?<Loader2 className="mr-2 h-4 w-4 animate-spin"/>:<RefreshCw className="mr-2 h-4 w-4"/>}Atualizar resultados</Button>
    </header>
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-y py-4 text-sm">
      <label className="flex items-center gap-2"><Switch aria-label="Rotina diária" checked={cfg.data?.ativo||false} disabled={!!ocupado||!cfg.data} onCheckedChange={v=>configurar('ativo',v)}/>Rotina diária</label>
      <label className="flex items-center gap-2"><Switch aria-label="Avisos de prêmio no WhatsApp" checked={cfg.data?.alertas||false} disabled={!!ocupado||!cfg.data} onCheckedChange={v=>configurar('alertas',v)}/>Avisos de prêmio no WhatsApp</label>
      <span className="flex items-center gap-2 text-muted-foreground"><Clock className="h-4 w-4"/>21h30 · Brasília</span>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3"><Select disabled={gerar.isPending} value={modalidade} onValueChange={v=>{setModalidade(v as Modalidade);setPagina(0);setPagPal(0);setNovo(null);}}><SelectTrigger className="w-60" aria-label="Modalidade"><SelectValue/></SelectTrigger><SelectContent>{MODALIDADES.map(v=><SelectItem key={v.id} value={v.id}>{v.nome}</SelectItem>)}</SelectContent></Select>
      <Button variant="ghost" size="sm" asChild><a href={`https://loterias.caixa.gov.br/Paginas/${oficiais[modalidade]}.aspx`} target="_blank" rel="noopener noreferrer">Conferir na Caixa<ExternalLink className="ml-2 h-4 w-4"/></a></Button>
    </div>
    {(q.error||cfg.error||sync.error)&&<div role="alert" className="rounded-md border border-destructive/30 p-4 text-sm text-destructive">Não foi possível carregar os dados. <Button variant="link" onClick={()=>qc.invalidateQueries({queryKey:['loterias']})}>Tentar novamente</Button></div>}
    {estado?.erro&&<div role="alert" className="flex gap-3 border-l-4 border-destructive bg-muted p-4 text-sm"><AlertTriangle className="h-5 w-5 shrink-0 text-destructive"/><div><strong>Atualização pendente</strong><p className="mt-1 break-words text-muted-foreground">{estado.erro}</p></div></div>}
    {q.isPending?<div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary"/></div>:<>
      <section className="grid grid-cols-2 gap-5 border-b pb-6 sm:grid-cols-4">
        {[['Histórico disponível',(data?.total_historico||0).toLocaleString('pt-BR')+' concursos'],['Principal conferido',String(total?.conferidos||0)+' jogos'],['Principal premiado',String(total?.premiados||0)+' jogos'],['Premiação simulada bruta',brl(Number(total?.premios||0))]].map(([label,value])=><div key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-lg font-semibold tabular-nums">{value}</p></div>)}
      </section>
      <div className="grid gap-8 lg:grid-cols-2">
        <section><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Último resultado · {m?.nome}</h2>{ultimo&&<Badge variant="secondary">Concurso {ultimo.concurso}</Badge>}</div>
          {ultimo?<><p className="mb-4 text-sm text-muted-foreground">{dia(ultimo.data_sorteio)}</p><Dezenas numeros={ultimo.dezenas} id={modalidade}/>{ultimo.segundo_sorteio.length>0&&<div className="mt-4"><p className="mb-2 text-xs text-muted-foreground">2º sorteio</p><Dezenas numeros={ultimo.segundo_sorteio} id={modalidade}/></div>}<ExtrasView extras={ultimo.extras}/><p className="mt-4 text-xs text-muted-foreground">Fonte: {ultimo.fonte}{estado?.ultimo_sucesso?` · Atualizado ${horario(estado.ultimo_sucesso)}`:''}</p>{estado&&!estado.historico_completo&&<p className="mt-2 text-xs text-muted-foreground">Histórico parcial: concursos ausentes ou incompletos não entram nas estatísticas.</p>}<div className="mt-4 border-t pt-4 text-sm">Próximo concurso: <strong>{ultimo.proximo_concurso||'Não divulgado'}</strong> · {dia(ultimo.proxima_data)}</div></>:<p className="py-8 text-sm text-muted-foreground">Nenhum resultado disponível nesta modalidade.</p>}
        </section>
        <Card className="border-primary/30 shadow-none"><CardHeader><CardTitle className="flex items-center gap-2 text-lg tracking-normal"><Trophy className="h-5 w-5 text-primary"/>Palpite principal</CardTitle></CardHeader><CardContent>
          {principal?<><p className="mb-4 text-sm text-muted-foreground">Concurso {principal.concurso} · {dia(principal.data_alvo)}</p><Dezenas numeros={principal.dezenas} id={modalidade}/><ExtrasView extras={principal.extras}/><div className="mt-4 border-t pt-4 text-xs text-muted-foreground"><p>{nomes[principal.extras.estrategia_base||'aleatorio']}</p><p className="mt-1">Registrado em {horario(principal.criado_em)} · Brasília</p></div></>:<p className="text-sm text-muted-foreground">{modalidade==='federal'?'Simulação de bilhetes pendente: oferta, série e premiações derivadas precisam ser validadas.':modalidade==='loteca'?'Palpites pendentes da tabela oficial de próximos jogos.':'Aguardando resultado e data do próximo concurso; nenhum palpite é criado após o sorteio.'}</p>}
          {p&&<p className="mt-4 text-xs text-muted-foreground">Chance teórica de prêmio máximo por jogo: 1 em {Math.round(1/p).toLocaleString('pt-BR')}. Igual para qualquer combinação válida.</p>}
        </CardContent></Card>
      </div>
      <Tabs defaultValue="palpites"><TabsList className="grid w-full max-w-2xl grid-cols-4"><TabsTrigger value="palpites">Simulações</TabsTrigger><TabsTrigger value="todos">Todos os palpites</TabsTrigger><TabsTrigger value="historico">Resultados</TabsTrigger><TabsTrigger value="frequencias">Estatísticas</TabsTrigger></TabsList>
        <TabsContent value="palpites" className="space-y-6 pt-4">
          <div className="grid gap-4 md:grid-cols-3">{pendentes.filter(v=>v.estrategia!=='principal'&&v.concurso===principal?.concurso).map(v=><Card key={v.id} className="shadow-none"><CardHeader className="p-4"><CardTitle className="text-sm tracking-normal">{nomes[v.estrategia]}</CardTitle></CardHeader><CardContent className="p-4 pt-0"><Dezenas numeros={v.dezenas} id={modalidade} small/><ExtrasView extras={v.extras}/></CardContent></Card>)}</div>
          <h3 className="font-semibold">Comparação das estratégias</h3><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b text-xs text-muted-foreground"><tr><th className="p-3">Estratégia</th><th className="p-3">Conferidos</th><th className="p-3">Premiados</th><th className="p-3">Prêmio bruto</th></tr></thead><tbody>{data?.desempenho.map(v=><tr key={v.estrategia} className="border-b"><td className="p-3">{nomes[v.estrategia]||v.estrategia}</td><td className="p-3">{v.conferidos}</td><td className="p-3">{v.premiados}</td><td className="p-3 tabular-nums">{brl(Number(v.premios||0))}</td></tr>)}</tbody></table>{!data?.desempenho.length&&<p className="py-8 text-center text-sm text-muted-foreground">Nenhum palpite conferido; os primeiros resultados serão registrados após os próximos sorteios.</p>}</div>
          <h3 className="font-semibold">Conferências recentes</h3><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b text-xs text-muted-foreground"><tr><th className="p-3">Concurso</th><th className="p-3">Estratégia</th><th className="p-3">Acertos</th><th className="p-3">Prêmio simulado</th><th className="p-3">Aviso</th></tr></thead><tbody>{data?.palpites.filter(v=>v.conferido_em).map(v=><tr key={v.id} className="border-b"><td className="p-3">{v.concurso}</td><td className="p-3">{nomes[v.estrategia]}</td><td className="p-3">{v.acertos}</td><td className="p-3">{v.premio===null?'Rateio pendente':brl(Number(v.premio))}</td><td className="p-3">{v.aviso_em?'Enfileirado':Number(v.premio)>0?'Pendente':'—'}</td></tr>)}</tbody></table></div>
        </TabsContent>
        <TabsContent value="todos" className="space-y-4 pt-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">Todos os palpites já feitos · {m?.nome}</h3><p className="mt-1 text-sm text-muted-foreground">Cada palpite fica guardado para sempre. Premiação no concurso escolhido ou repetição completa futura gera aviso no WhatsApp, com os avisos ativados.</p></div><Button disabled={gerar.isPending||!!ocupado||!cfg.data?.ativo||!ultimo?.proximo_concurso||modalidade==='federal'||modalidade==='loteca'} onClick={()=>gerar.mutate()}>{gerar.isPending?<Loader2 className="mr-2 h-4 w-4 animate-spin"/>:<Dices className="mr-2 h-4 w-4"/>}{gerar.isPending?'Gerando e gravando…':'Solicitar novo palpite'}</Button></div>
          <p className="text-sm text-muted-foreground">Próximo concurso: {ultimo?.proximo_concurso||'Não divulgado'} · {dia(ultimo?.proxima_data)}. A data depende da fonte disponível; confirme concursos especiais na Caixa. Não há compra automática de apostas.</p>
          {novo&&<Card className="border-primary/30"><CardHeader><CardTitle className="text-lg">Novo palpite gravado · Concurso {novo.concurso}</CardTitle></CardHeader><CardContent><Dezenas numeros={novo.dezenas} id={modalidade}/><ExtrasView extras={novo.extras}/><p className="mt-3 text-sm text-muted-foreground">{dia(novo.data_alvo)} · Guardado no histórico e incluído na conferência automática.</p></CardContent></Card>}
          {todos.error&&<p role="alert" className="text-destructive">Falha ao carregar palpites.</p>}
          <div className="divide-y">{todos.data?.rows.map(v=>{const r=reps.data?.filter(x=>x.palpite_id===v.id)||[];return <div key={v.id} className="space-y-2 py-4"><div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span><strong>Concurso {v.concurso}</strong> · {nomes[v.estrategia]}</span><span className="text-muted-foreground">{dia(v.data_alvo)} · {v.acertos===null?'Aguardando sorteio':`${v.acertos} acertos${Number(v.premio)>0?` · ${brl(Number(v.premio))}`:''}`}</span></div><Dezenas numeros={v.dezenas} id={modalidade} small/><ExtrasView extras={v.extras}/>{r.length>0&&<Badge>Sorteado no concurso {r.map(x=>x.concurso).join(', ')}</Badge>}</div>;})}</div>
          {todos.data&&!todos.data.rows.length&&<p className="py-8 text-center text-sm text-muted-foreground">Nenhum palpite registrado nesta modalidade.</p>}
          <div className="flex items-center justify-end gap-3"><span className="text-sm text-muted-foreground">Página {pagPal+1} de {Math.max(1,Math.ceil((todos.data?.count||0)/30))}</span><Button variant="outline" size="icon" aria-label="Palpites anteriores" disabled={pagPal===0} onClick={()=>setPagPal(v=>v-1)}><ChevronLeft className="h-4 w-4"/></Button><Button variant="outline" size="icon" aria-label="Mais palpites" disabled={(pagPal+1)*30>=(todos.data?.count||0)} onClick={()=>setPagPal(v=>v+1)}><ChevronRight className="h-4 w-4"/></Button></div>
        </TabsContent>
        <TabsContent value="historico" className="space-y-4 pt-4"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold">Histórico de concursos</h3><Button variant="outline" size="sm" disabled={!!ocupado||modalidade==='loteca'||!cfg.data?.ativo} onClick={()=>atualizar('historico')}>{ocupado==='historico'?<Loader2 className="mr-2 h-4 w-4 animate-spin"/>:<Download className="mr-2 h-4 w-4"/>}Importar histórico</Button></div>
          {hist.error&&<p role="alert" className="text-destructive">Falha ao carregar histórico.</p>}
          <div className="divide-y">{hist.data?.map(v=><div key={v.concurso} className="space-y-3 py-4"><div className="flex justify-between gap-2 text-sm"><strong>Concurso {v.concurso}</strong><span className="text-muted-foreground">{dia(v.data_sorteio)}</span></div><Dezenas numeros={v.dezenas} id={modalidade} small/>{v.segundo_sorteio.length>0&&<Dezenas numeros={v.segundo_sorteio} id={modalidade} small/>}<ExtrasView extras={v.extras}/><p className="text-xs text-muted-foreground">{v.fonte}</p></div>)}</div>
          <div className="flex items-center justify-end gap-3"><span className="text-sm text-muted-foreground">Página {pagina+1} de {Math.max(1,Math.ceil((data?.total_historico||0)/20))}</span><Button variant="outline" size="icon" aria-label="Página anterior" disabled={pagina===0} onClick={()=>setPagina(v=>v-1)}><ChevronLeft className="h-4 w-4"/></Button><Button variant="outline" size="icon" aria-label="Próxima página" disabled={(pagina+1)*20>=(data?.total_historico||0)} onClick={()=>setPagina(v=>v+1)}><ChevronRight className="h-4 w-4"/></Button></div>
        </TabsContent>
        <TabsContent value="frequencias" className="space-y-5 pt-4"><h3 className="font-semibold">Frequência no histórico importado</h3>{['federal','loteca','supersete'].includes(modalidade)?<p className="text-sm text-muted-foreground">Comparação por bilhete, partida ou coluna; não se aplica a frequência simples de dezenas.</p>:<div className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10">{data?.frequencias.map(f=><div key={f.numero} className="rounded-md border p-3 text-center"><span className="font-semibold text-primary">{String(f.numero).padStart(2,'0')}</span><p className="mt-1 text-xs text-muted-foreground">{f.vezes} vezes</p></div>)}</div>}<p className="text-sm text-muted-foreground">Frequências usam o histórico importado; atrasos e colunas usam até 120 concursos recentes. O principal compara até 60 concursos conferidos e só troca de estratégia após 20 observações por alternativa. Desempenho passado não aumenta a chance do próximo sorteio.</p></TabsContent>
      </Tabs>
    </>}
    <footer className="border-t pt-4 text-xs leading-relaxed text-muted-foreground">Somente simulação, sem compra de apostas. Premiações brutas não descontam o custo do jogo e não representam lucro. O principal copia uma das três estratégias; não é uma quarta aposta independente. Sorteios numéricos são independentes: números frequentes ou atrasados não são mais prováveis. Dados do espelho não são confirmação oficial da Caixa.</footer>
  </div></AppLayout>;
}