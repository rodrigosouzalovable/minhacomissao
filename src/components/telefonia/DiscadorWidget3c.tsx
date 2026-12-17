import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, ChevronUp, Pause, Phone, Square } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

// The official operator screen owns authentication and microphone permissions.
// Never pass company/service tokens to the browser or infer readiness from a popup.
export const ACESSO_3C_URL = 'https://souzearibeiroadvogados.3c.plus/';
export function DiscadorWidget3c({ativo,status,onAtivo}:{ativo:boolean;status:string;onAtivo:(v:boolean)=>void}) {
 const {user}=useAuth();
 const [recolhido,setRecolhido]=useState(false);
 const [conferir,setConferir]=useState(true);
 const [avisos,setAvisos]=useState<string[]>([]);
 const registrar=(texto:string)=>setAvisos(v=>[...v.slice(-7),texto]);
 const vinculo=useQuery({queryKey:['discador-3c-meu-ramal',user?.id],enabled:conferir&&!!user,
  staleTime:60_000,retry:false,refetchOnWindowFocus:false,queryFn:async()=>{
   const {data,error}=await supabase.from('telefonia_3c_vinculos').select('agente_nome,ramal').eq('user_id',user!.id).maybeSingle();
   if(error)throw new Error('Não foi possível conferir seu ramal.');
   return data;
  }});
 const abrir=()=>{
  const janela=window.open(ACESSO_3C_URL,'_blank','popup,width=420,height=640,noopener,noreferrer');
  // With noopener browsers may return null even when the popup opens.
  janela?.focus();
  registrar('Acesso oficial solicitado. Se a janela não abriu, permita pop-ups deste site.');
  setConferir(true);
 };
 return <section aria-label="Painel do Discador 3C Plus" className="fixed bottom-20 right-4 z-40 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border bg-background shadow-xl">
  <button type="button" className="flex w-full items-center justify-between bg-primary px-3 py-2 text-left text-sm font-semibold text-primary-foreground" aria-label={recolhido?'Expandir painel do Discador':'Recolher painel do Discador'} aria-expanded={!recolhido} onClick={()=>setRecolhido(v=>!v)}>
   <span>Discador 3C Plus</span>{recolhido?<ChevronUp className="h-4 w-4"/>:<ChevronDown className="h-4 w-4"/>}
  </button>
  {!recolhido&&<div className="max-h-[calc(100dvh-10rem)] space-y-3 overflow-y-auto p-3">
   <div className="rounded bg-muted p-2 text-xs">
    {vinculo.data?<span>{vinculo.data.agente_nome} · Ramal {vinculo.data.ramal}</span>:<span>{vinculo.isFetching?'Conferindo ramal…':'Ramal ainda não conferido'}</span>}
    {conferir&&!vinculo.isFetching&&!vinculo.error&&!vinculo.data&&<p>Seu administrador precisa vincular seu ramal.</p>}
    {vinculo.error&&<p role="alert">{vinculo.error.message}</p>}
    <div><Button size="sm" variant="link" className="h-6 px-0 text-xs" disabled={vinculo.isFetching} onClick={()=>{setConferir(true);if(conferir)void vinculo.refetch();}}>Conferir meu ramal</Button></div>
   </div>
   <div className="flex items-center gap-2">
    <Button size="icon" variant="outline" disabled aria-label="Login no discador" title="Login integrado aguarda autenticação individual da 3C Plus"><Check className="h-4 w-4"/></Button>
    <Button size="icon" variant="outline" disabled aria-label="Pausa na telefonia" title="Pausa de telefonia aguarda autenticação individual da 3C Plus"><Pause className="h-4 w-4"/></Button>
    <Button size="icon" variant="outline" disabled aria-label="Desconectar da telefonia" title="Desconexão de telefonia aguarda autenticação individual da 3C Plus"><Square className="h-4 w-4"/></Button>
    <Button size="icon" variant="outline" aria-label="Abrir acesso oficial da 3C Plus" title="Abrir acesso oficial; não registra o Ramal Web automaticamente" onClick={abrir}><Phone className="h-4 w-4"/></Button>
   </div>
   <p className="text-xs font-medium">Telefonia: login não confirmado</p>
   <p className="text-xs text-muted-foreground">Login, Pausa e Ramal Web integrados aguardam autenticação individual. Use a janela oficial para conectar seu áudio e entrar na campanha.</p>
   <div className="border-t pt-2">
    <p className="text-xs">Ficha automática: {status}</p>
    <Button className="mt-2 w-full" size="sm" variant="secondary" onClick={()=>{onAtivo(!ativo);registrar(ativo?'Pausa solicitada apenas para as fichas; a telefonia não foi pausada.':'Recebimento de fichas solicitado; isso não faz login na telefonia.');}}>{ativo?'Desativar ficha automática':'Ativar ficha automática'}</Button>
   </div>
   <div role="log" aria-label="Avisos do Discador" className="max-h-32 overflow-y-auto rounded border p-2 text-xs text-muted-foreground">
    <p>A conexão da ficha não confirma disponibilidade para ligações.</p>
    {avisos.map((texto,i)=><p className="mt-1" key={i}>{texto}</p>)}
   </div>
  </div>}
 </section>;
}