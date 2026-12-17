import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useTelefoniaAccess } from './Telefonia3c';
import { Button } from '@/components/ui/button';
import { ConsultaUmeDialog } from '@/components/inbox/meta/ConsultaUmeDialog';
type Chamada={user_id:string;chamada_id:string;cpf:string;conectado_em:string;recebido_em:string};
export function receberFichaAutomaticamente(parametro:string|null) { return parametro!=='0'; }
export function DiscadorAtendimento3c({ativo,onAtivo,onFicha}:{ativo:boolean;onAtivo:(v:boolean)=>void;onFicha:(cpf:string)=>void}) {
 const {user}=useAuth();const {ligar}=useTelefoniaAccess();const qc=useQueryClient();
 const [visivel,setVisivel]=useState(!document.hidden);const [status,setStatus]=useState('Desativada');
 const [calcular,setCalcular]=useState<Chamada|null>(null);const vista=useRef(new Set<string>());
 const callback=useRef(onFicha);callback.current=onFicha;
 const habilitado=ativo&&ligar&&visivel&&!!user;
 const key=['discador-3c-chamada',user?.id];
 const chamada=useQuery({queryKey:key,enabled:habilitado,staleTime:10_000,retry:false,refetchOnWindowFocus:false,queryFn:async()=>{
  const {data,error}=await supabase.from('discador_3c_chamada_atual').select('user_id,chamada_id,cpf,conectado_em,recebido_em').eq('user_id',user!.id).maybeSingle();
  if(error) throw new Error('Não foi possível consultar sua chamada.');return data as Chamada|null;
 }});
 useEffect(()=>{const changed=()=>setVisivel(!document.hidden);document.addEventListener('visibilitychange',changed);return()=>document.removeEventListener('visibilitychange',changed);},[]);
 useEffect(()=>{vista.current.clear();setCalcular(null);},[user?.id]);
 useEffect(()=>{
  if(!habilitado) {setStatus(ativo?'Em pausa nesta janela':'Desativada');return;}
  setStatus('Conectando');
  const refresh=()=>qc.invalidateQueries({queryKey:['discador-3c-chamada',user!.id]});
  const channel=supabase.channel(`discador-${user!.id}-${crypto.randomUUID()}`)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'discador_3c_chamada_atual',filter:`user_id=eq.${user!.id}`},refresh)
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'discador_3c_chamada_atual',filter:`user_id=eq.${user!.id}`},refresh)
   .subscribe(s=>{if(s==='SUBSCRIBED'){setStatus('Ativa');refresh();}else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED')setStatus('Sem conexão; desative e ative novamente');});
  return()=>{supabase.removeChannel(channel);};
 },[habilitado,user?.id,qc]);
 useEffect(()=>{
  const c=chamada.data;if(!habilitado||!c||c.user_id!==user?.id||vista.current.has(c.chamada_id))return;
  const idade=Date.now()-Date.parse(c.conectado_em);
  if(idade< -30_000||idade>90_000||!Number.isFinite(idade))return;
  vista.current.add(c.chamada_id);callback.current(c.cpf);setCalcular(c);
 },[chamada.data,habilitado,user?.id]);
 if(!ligar)return null;
 return <div className="rounded border p-3 space-y-2">
  <div className="flex flex-wrap items-center gap-3"><Button variant={ativo?'secondary':'outline'} onClick={()=>onAtivo(!ativo)}>{ativo?'Desativar ficha automática':'Ativar ficha automática'}</Button><span role="status" className="text-sm">Ficha automática: {status}</span></div>
  <p className="text-xs text-muted-foreground">Mantenha seu ramal conectado à campanha na 3C Plus. Este botão recebe chamadas; não liga nem faz login no discador.</p>
  {chamada.error&&<p role="alert" className="text-sm text-destructive">{chamada.error.message}</p>}
  <ConsultaUmeDialog key={calcular?.chamada_id??'sem-chamada'} open={!!calcular} onOpenChange={v=>{if(!v)setCalcular(null);}} cpfInicial={calcular?.cpf}/>
 </div>;
}