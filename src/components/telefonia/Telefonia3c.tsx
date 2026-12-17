import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Phone, Settings2, Loader2, ExternalLink, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { useUserPermissions } from '@/hooks/useUserPermissions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type Vinculo = { user_id: string; agente_id: number; agente_nome: string; ramal: number };
type Config = { admin: boolean; vinculo: Vinculo | null; usuarios?: {id:string;nome:string}[]; agentes?: {id:number;nome:string;ramal:number}[]; vinculos?: Vinculo[] };
const TELEFONIA_OWNER_ID = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
export function useTelefoniaAccess() {
  const {user} = useAuth();
  const {isAdmin,isFuncionario,isGestor,loading} = useUserRole();
  const {parceiroMeta,equipeUme,isLoading} = useUserPermissions();
  const configurar = !loading && isAdmin && user?.id === TELEFONIA_OWNER_ID;
  const ligar = !!user && !loading && !isLoading && !parceiroMeta && equipeUme !== 'amaral'
    && (configurar || isFuncionario || isGestor);
  return {configurar,ligar};
}
async function executar(body: object) {
  const {data,error} = await supabase.functions.invoke('telefonia-3c',{body});
  if (error) {
    let message = error.message;
    try { message = (await (error as any).context.json()).error || message; } catch { /* network errors have no response body */ }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
function useConfig(open: boolean) {
  const {user} = useAuth();
  return useQuery<Config>({queryKey:['telefonia-3c-config',user?.id],enabled:open && !!user,staleTime:60000,retry:false,
    queryFn:()=>executar({acao:'config'})});
}
export function ConfigurarTelefonia3c() {
  const {configurar} = useTelefoniaAccess();
  const [open,setOpen] = useState(false);
  const [usuario,setUsuario] = useState('');
  const [agente,setAgente] = useState('');
  const query = useConfig(open && configurar);
  const qc = useQueryClient();
  const salvar = useMutation({retry:false,mutationFn:(body:object)=>executar(body),onSuccess:()=>{
    toast.success('Vínculo atualizado'); qc.invalidateQueries({queryKey:['telefonia-3c-config']});
  },onError:(e:Error)=>toast.error(e.message)});
  if (!configurar) return null;
  return <>
    <Button size="sm" variant="outline" onClick={()=>setOpen(true)}><Settings2 className="mr-1 h-4 w-4"/>Ramais 3C Plus</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-lg">
      <DialogHeader><DialogTitle>Ramais 3C Plus</DialogTitle><DialogDescription>Vincule cada funcionário ao agente correto. Nenhuma ligação será feita ao salvar.</DialogDescription></DialogHeader>
      {query.isLoading && <p>Carregando agentes...</p>}
      {query.error && <p className="text-destructive">{query.error.message}</p>}
      {query.data?.admin && <div className="space-y-4">
        <div className="space-y-1"><Label>Funcionário</Label><Select value={usuario} onValueChange={setUsuario}><SelectTrigger aria-label="Funcionário"><SelectValue placeholder="Selecione o funcionário"/></SelectTrigger><SelectContent>{query.data.usuarios?.map(u=><SelectItem key={u.id} value={u.id}>{u.nome}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1"><Label>Agente da 3C Plus</Label><Select value={agente} onValueChange={setAgente}><SelectTrigger aria-label="Agente da 3C Plus"><SelectValue placeholder="Selecione o agente e ramal"/></SelectTrigger><SelectContent>{query.data.agentes?.map(a=><SelectItem key={a.id} value={String(a.id)}>{a.nome} · ramal {a.ramal}</SelectItem>)}</SelectContent></Select></div>
        <Button disabled={!usuario || !agente || salvar.isPending} onClick={()=>salvar.mutate({acao:'salvar',user_id:usuario,agente_id:Number(agente)})}>Salvar vínculo</Button>
        <div className="max-h-60 overflow-y-auto space-y-2">{query.data.vinculos?.map(v=><div key={v.user_id} className="flex items-center justify-between gap-2 rounded border p-2 text-sm"><span>{query.data.usuarios?.find(u=>u.id === v.user_id)?.nome || 'Funcionário'} → {v.agente_nome} · {v.ramal}</span><Button size="icon" variant="ghost" aria-label={`Remover vínculo de ${v.agente_nome}`} disabled={salvar.isPending} onClick={()=>{if(window.confirm('Remover este vínculo de telefonia?'))salvar.mutate({acao:'remover',user_id:v.user_id});}}><Trash2 className="h-4 w-4"/></Button></div>)}</div>
        <p className="text-xs text-muted-foreground">O funcionário precisa estar conectado e disponível na campanha da 3C Plus. Nenhum ramal é escolhido automaticamente.</p>
      </div>}
    </DialogContent></Dialog>
  </>;
}
export function Ligar3c({telefone,origem,contatoId,cpf,bloqueado=false}:{telefone:string;origem:'inbox'|'cobmais';contatoId?:string;cpf?:string;bloqueado?:boolean}) {
  const {ligar:podeLigar} = useTelefoniaAccess();
  const [open,setOpen] = useState(false);
  const query = useConfig(open && podeLigar);
  const ligar = useMutation({retry:false,mutationFn:()=>executar({acao:'ligar',origem,telefone,contato_id:contatoId,cpf:cpf?.replace(/\D/g,'')}),
    onSuccess:d=>toast.success(d.mensagem),onError:(e:Error)=>toast.error(e.message)});
  if (!podeLigar) return null;
  return <>
    <Button size="sm" variant="outline" className="h-8" disabled={bloqueado || !telefone} onClick={()=>{ligar.reset();setOpen(true);}} title={bloqueado?'Contato bloqueado':'Ligar pela 3C Plus'}><Phone className="mr-1 h-3.5 w-3.5"/>Ligar 3C</Button>
    <Dialog open={open} onOpenChange={v=>{if(!ligar.isPending)setOpen(v);}}><DialogContent className="max-w-md">
      <DialogHeader><DialogTitle>Ligar pela 3C Plus</DialogTitle><DialogDescription>Ligação individual para {telefone}. O áudio será no seu ramal, não no WhatsApp.</DialogDescription></DialogHeader>
      {query.isLoading && <p>Consultando seu ramal...</p>}
      {query.error && <p className="text-destructive">{query.error.message}</p>}
      {query.data && <>
        {query.data.vinculo ? <p className="rounded border p-3 text-sm">{query.data.vinculo.agente_nome} · Ramal <strong>{query.data.vinculo.ramal}</strong></p> : <p className="text-sm text-muted-foreground">Seu administrador precisa vincular seu usuário ao agente da 3C Plus em “Ramais 3C Plus”.</p>}
        <p className="text-sm text-muted-foreground">Mantenha seu ramal conectado e disponível na 3C Plus. A chamada poderá ter cobrança conforme seu contrato.</p>
        <a href="https://souzearibeiroadvogados.3c.plus" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm underline">Abrir 3C Plus <ExternalLink className="h-3 w-3"/></a>
        {ligar.isSuccess ? <p role="status" className="text-sm">Solicitação aceita. Acompanhe no seu ramal. Não solicite novamente antes de conferir a ligação.</p> : <Button disabled={!query.data.vinculo || ligar.isPending} onClick={()=>ligar.mutate()}>{ligar.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin"/> : <Phone className="mr-1 h-4 w-4"/>}Confirmar ligação</Button>}
      </>}
    </DialogContent></Dialog>
  </>;
}
