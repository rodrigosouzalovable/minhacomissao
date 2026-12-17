import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useTelefoniaAccess } from './Telefonia3c';
import { supabase } from '@/integrations/supabase/client';
import { invokeErrorMessage } from '@/lib/invokeErrorMessage';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ConsultaUmeDialog } from '@/components/inbox/meta/ConsultaUmeDialog';
import { toast } from 'sonner';
type Config = {ativo:false; config:{campanha_id:number;campanha_nome:string;lista_id:number|null}|null;vinculo:{agente_nome:string;ramal:number}|null;campanhas:{id:number;nome:string;pausada:boolean}[]};
type Item={cpf:string;nome:string;carteira:string;telefones:string[]};
type Pagina={itens:Item[];proximo:string|null;fim:boolean;total_base:number;examinados:number};
async function executar<T>(body:object):Promise<T>{
 const {data,error}=await supabase.functions.invoke('discador-3c',{body});
 if(error) throw new Error(await invokeErrorMessage(error,{fallback:'Não foi possível consultar o Discador.'}));
 if(data?.error) throw new Error(data.error);
 return data;
}
export function Discador3c({onFicha}:{onFicha:(cpf:string)=>void}){
 const {user}=useAuth(); const {ligar,configurar}=useTelefoniaAccess(); const qc=useQueryClient();
 const [campanha,setCampanha]=useState(''); const [cursor,setCursor]=useState(''); const [anteriores,setAnteriores]=useState<string[]>([]);
 const [preview,setPreview]=useState(false); const [calcular,setCalcular]=useState<string|null>(null);
 const [lista,setLista]=useState('');const parar=useRef(false);
 useEffect(()=>()=>{parar.current=true;},[]);
 const [progresso,setProgresso]=useState<{estado:string;importados:number;filtrados:number;examinados:number}|null>(null);
 const campanhaId=Number(campanha||configuracaoId());
 function configuracaoId(){return qc.getQueryData<Config>(['discador-3c-config',user?.id])?.config?.campanha_id||0;}
 const config=useQuery({queryKey:['discador-3c-config',user?.id],enabled:ligar,staleTime:5*60_000,retry:false,queryFn:()=>executar<Config>({acao:'config'})});
 const carteira=useQuery({queryKey:['discador-3c-carteira',user?.id,cursor],enabled:ligar&&preview,staleTime:5*60_000,retry:false,queryFn:()=>executar<Pagina>({acao:'carteira',depois:cursor})});
 const listas=useQuery({queryKey:['discador-3c-listas',user?.id,campanhaId],enabled:configurar&&!!campanhaId,staleTime:5*60_000,retry:false,queryFn:()=>executar<{listas:{id:number;nome:string}[]}>({acao:'listas',campanha_id:campanhaId})});
 const eventos=useQuery({queryKey:['discador-3c-eventos',user?.id],enabled:configurar,staleTime:5*60_000,retry:false,queryFn:()=>executar<{cadastrado:boolean;ultimo:string|null}>({acao:'eventos'})});
 const historico=useQuery({queryKey:['discador-3c-progresso',user?.id],enabled:configurar,staleTime:5*60_000,retry:false,queryFn:()=>executar<{importacoes:{estado:string;importados:number;filtrados:number;examinados:number;campanha_id:number;lista_id:number}[]}>({acao:'progresso'})});
 const salvar=useMutation({mutationFn:()=>executar({acao:'salvar',campanha_id:campanhaId,...(lista?{lista_id:Number(lista)}:{})}),retry:false,onSuccess:()=>{qc.invalidateQueries({queryKey:['discador-3c-config',user?.id]});toast.success('Destino salvo. Nenhum contato enviado ou ligação iniciada.');},onError:(e:Error)=>toast.error(e.message)});
 const enviar=useMutation({retry:false,mutationFn:async()=>{
  parar.current=false;let fim=false;
  while(!fim&&!parar.current&&!document.hidden){
   const r=await executar<{importacao:NonNullable<typeof progresso>;fim:boolean}>({acao:'enviar',confirmar_ligacoes:true});
   setProgresso(r.importacao);fim=r.fim;
  }
  return fim;
 },onSuccess:fim=>toast.success(fim?'Carteira conferida e enviada à lista.':'Envio pausado entre lotes; mantenha esta janela aberta para continuar.'),onError:(e:Error)=>{qc.invalidateQueries({queryKey:['discador-3c-progresso',user?.id]});toast.error(e.message);}});
 if(!ligar) return null;
 return <div className="space-y-4">
  <Card><CardHeader><div className="flex items-center justify-between gap-2"><CardTitle>Discador UME / Odres Cred</CardTitle><Badge variant="outline">Envio por API</Badge></div></CardHeader><CardContent className="space-y-4">
   <p className="text-sm">Carteira inteira, sem filtro de atraso ou valor. Telefones incompletos, bloqueados e contatos não titulares ficam de fora.</p>
   <p role="status" className="rounded border p-3 text-sm">O administrador envia a carteira em lotes à lista escolhida. A 3C Plus pode começar a ligar conforme sua campanha. O login automático do ramal ainda não está disponível.</p>
   {config.isLoading&&<p>Consultando campanha e ramal...</p>}{config.error&&<p role="alert" className="text-destructive">{config.error.message}</p>}
   {config.data&&<><p className="text-sm">Campanha escolhida: <strong>{config.data.config?.campanha_nome||'Ainda não definida'}</strong></p>
    <p className="text-sm">{config.data.vinculo?`${config.data.vinculo.agente_nome} · Ramal ${config.data.vinculo.ramal}`:'Seu administrador precisa vincular seu ramal na 3C Plus.'}</p>
    {configurar&&<div className="space-y-2"><div className="flex flex-wrap gap-2"><Select value={campanha||String(config.data.config?.campanha_id||'')} onValueChange={v=>{setCampanha(v);setLista('');}}><SelectTrigger aria-label="Campanha do Discador" className="w-full sm:w-80"><SelectValue placeholder="Escolha a campanha 3C Plus"/></SelectTrigger><SelectContent>{config.data.campanhas.map(c=><SelectItem key={c.id} value={String(c.id)}>{c.nome}{c.pausada?' · pausada':''}</SelectItem>)}</SelectContent></Select>
     <Select value={lista} onValueChange={setLista}><SelectTrigger aria-label="Lista da 3C Plus" className="w-full sm:w-80"><SelectValue placeholder="Escolha uma lista existente"/></SelectTrigger><SelectContent>{listas.data?.listas.map(l=><SelectItem key={l.id} value={String(l.id)}>{l.nome}</SelectItem>)}</SelectContent></Select>
     <Button disabled={!campanhaId||!lista||salvar.isPending||enviar.isPending} onClick={()=>salvar.mutate()}>Salvar campanha</Button></div>
     {listas.error&&<p role="alert" className="text-destructive text-sm">{listas.error.message}</p>}
     {eventos.data&&!eventos.data.cadastrado&&<p role="alert" className="rounded border p-2 text-sm">O recebimento de chamadas ainda não está cadastrado para este sistema. Na configuração 3C Plus em Relatórios, use a URL existente e marque call-was-connected e call-history-was-created no painel da 3C Plus.</p>}
     {eventos.data?.cadastrado&&<p className="text-sm">Recebimento de chamadas cadastrado na 3C Plus.</p>}
     {eventos.error&&<p role="alert" className="text-sm text-destructive">Não foi possível confirmar o cadastro dos eventos. Confira no painel da 3C Plus.</p>}
     {historico.data?.importacoes.filter(i=>i.campanha_id===config.data.config?.campanha_id&&i.lista_id===config.data.config?.lista_id).map(i=><p key={`${i.campanha_id}-${i.lista_id}`} className="text-sm">Último progresso salvo: {i.importados} importados, {i.filtrados} filtrados, {i.examinados} examinados. {i.estado==='conferir'||i.estado==='enviando'?'Confira a lista antes de continuar; sem reenvio automático.':i.estado==='concluido'?'Concluído.':'Pronto para continuar.'}</p>)}
     <p className="text-xs text-muted-foreground">Criação de novas listas ainda aguarda os campos completos da documentação. A seleção nunca remove contatos ou listas da 3C Plus.</p>
     <Button disabled={!config.data.config?.lista_id||enviar.isPending} onClick={()=>{if(window.confirm('Enviar a carteira inteira UME/Odres para esta lista? A campanha da 3C Plus poderá iniciar ligações e gerar cobrança de telefonia. Nenhum acordo será criado.'))enviar.mutate();}}>Enviar carteira para a 3C Plus</Button>
     {enviar.isPending&&<Button variant="outline" onClick={()=>{parar.current=true;}}>Pausar envio após este lote</Button>}
     {progresso&&<p role="status" className="text-sm">{progresso.importados} importados · {progresso.filtrados} filtrados pela 3C Plus · {progresso.examinados} cadastros examinados. {enviar.error?'Envio interrompido; confira o andamento salvo antes de continuar.':progresso.estado==='concluido'?'Concluído':'Cursor salvo; sem repetição de lotes.'}</p>}
     {enviar.error&&<p role="alert" className="text-destructive text-sm">{enviar.error.message}</p>}
    </div>}
   </>}
   <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={()=>setPreview(true)} disabled={carteira.isFetching}>Conferir carteira</Button><Button disabled>Iniciar discador</Button></div>
   <p className="text-xs text-muted-foreground">A prévia não envia contatos à 3C Plus. Nenhum acordo ou PIX é criado ao consultar a calculadora.</p>
  </CardContent></Card>
  {preview&&<Card><CardHeader><CardTitle>Prévia da carteira</CardTitle></CardHeader><CardContent className="space-y-3">
   {carteira.isFetching&&<p>Consultando página da carteira...</p>}{carteira.error&&<p role="alert" className="text-destructive">{carteira.error.message}</p>}
   {carteira.data&&<><p className="text-sm">{carteira.data.total_base.toLocaleString('pt-BR')} cadastros UME/Odres na base, antes dos bloqueios. Nesta página: {carteira.data.itens.length} com telefone liberado de {carteira.data.examinados} examinados.</p>
   <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Cliente</TableHead><TableHead>CPF</TableHead><TableHead>Credor</TableHead><TableHead>Telefones</TableHead><TableHead>Conferência</TableHead></TableRow></TableHeader><TableBody>{carteira.data.itens.map(i=><TableRow key={i.cpf}><TableCell>{i.nome}</TableCell><TableCell>{i.cpf}</TableCell><TableCell>{i.carteira==='201845262'?'UME':'ODRES CRED'}</TableCell><TableCell>{i.telefones.join(' · ')}</TableCell><TableCell><div className="flex gap-2"><Button size="sm" variant="outline" onClick={()=>onFicha(i.cpf)}>Abrir ficha</Button><Button size="sm" variant="outline" onClick={()=>setCalcular(i.cpf)}>Calcular proposta</Button></div></TableCell></TableRow>)}</TableBody></Table></div>
   {!carteira.data.itens.length&&<p>Nenhum telefone liberado nesta página. Avance para continuar a conferência.</p>}
   <div className="flex gap-2"><Button variant="outline" disabled={!anteriores.length||carteira.isFetching} onClick={()=>{setCursor(anteriores[anteriores.length-1]);setAnteriores(v=>v.slice(0,-1));}}>Página anterior</Button><Button variant="outline" disabled={carteira.data.fim||!carteira.data.proximo||carteira.isFetching} onClick={()=>{setAnteriores(v=>[...v,cursor]);setCursor(carteira.data!.proximo!);}}>Próxima página</Button></div>
   </>}
  </CardContent></Card>}
  <ConsultaUmeDialog open={!!calcular} onOpenChange={v=>{if(!v)setCalcular(null);}} cpfInicial={calcular}/>
 </div>;
}
