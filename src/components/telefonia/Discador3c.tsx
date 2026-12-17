import { useState } from 'react';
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
type Config = {ativo:false; config:{campanha_id:number;campanha_nome:string}|null;vinculo:{agente_nome:string;ramal:number}|null;campanhas:{id:number;nome:string;pausada:boolean}[]};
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
 const config=useQuery({queryKey:['discador-3c-config',user?.id],enabled:ligar,staleTime:5*60_000,retry:false,queryFn:()=>executar<Config>({acao:'config'})});
 const carteira=useQuery({queryKey:['discador-3c-carteira',user?.id,cursor],enabled:ligar&&preview,staleTime:5*60_000,retry:false,queryFn:()=>executar<Pagina>({acao:'carteira',depois:cursor})});
 const salvar=useMutation({mutationFn:()=>executar({acao:'salvar',campanha_id:Number(campanha)}),retry:false,onSuccess:()=>{qc.invalidateQueries({queryKey:['discador-3c-config',user?.id]});toast.success('Campanha salva. Nenhuma lista enviada ou ligação iniciada.');},onError:(e:Error)=>toast.error(e.message)});
 if(!ligar) return null;
 return <div className="space-y-4">
  <Card><CardHeader><div className="flex items-center justify-between gap-2"><CardTitle>Discador UME / Odres Cred</CardTitle><Badge variant="outline">Em preparação</Badge></div></CardHeader><CardContent className="space-y-4">
   <p className="text-sm">Carteira inteira, sem filtro de atraso ou valor. Telefones incompletos, bloqueados e contatos não titulares ficam de fora.</p>
   <p role="status" className="rounded border p-3 text-sm">Envio automático e ligações reais desativados. A ativação e a abertura automática da ficha aguardam validação dos eventos da 3C Plus e sua aprovação.</p>
   {config.isLoading&&<p>Consultando campanha e ramal...</p>}{config.error&&<p role="alert" className="text-destructive">{config.error.message}</p>}
   {config.data&&<><p className="text-sm">Campanha escolhida: <strong>{config.data.config?.campanha_nome||'Ainda não definida'}</strong></p>
    <p className="text-sm">{config.data.vinculo?`${config.data.vinculo.agente_nome} · Ramal ${config.data.vinculo.ramal}`:'Seu administrador precisa vincular seu ramal na 3C Plus.'}</p>
    {configurar&&<div className="flex flex-wrap gap-2"><Select value={campanha||String(config.data.config?.campanha_id||'')} onValueChange={setCampanha}><SelectTrigger aria-label="Campanha do Discador" className="w-full sm:w-80"><SelectValue placeholder="Escolha a campanha 3C Plus"/></SelectTrigger><SelectContent>{config.data.campanhas.map(c=><SelectItem key={c.id} value={String(c.id)}>{c.nome}{c.pausada?' · pausada':''}</SelectItem>)}</SelectContent></Select><Button disabled={!campanha||salvar.isPending} onClick={()=>salvar.mutate()}>Salvar campanha</Button></div>}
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
