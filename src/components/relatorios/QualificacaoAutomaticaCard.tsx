import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
const OWNER='ee649720-b8ce-47a2-859e-100a3a9ae6bb';
export function QualificacaoAutomaticaCard(){
 const {user}=useAuth();const qc=useQueryClient();
 const config=useQuery({queryKey:['qualificacao-automatica',user?.id],enabled:user?.id===OWNER,staleTime:60000,queryFn:async()=>{
  const {data,error}=await supabase.from('meta_qualificacao_auto_config').select('ativo,pausado,motivo_pausa').eq('owner_id',OWNER).single();if(error)throw error;return data as {ativo:boolean;pausado:boolean;motivo_pausa:string|null};
 }});
 const mudar=useMutation({mutationFn:async(ativo:boolean)=>{const {error}=await supabase.from('meta_qualificacao_auto_config').update({ativo,pausado:false,motivo_pausa:null,atualizado_em:new Date().toISOString()}).eq('owner_id',OWNER);if(error)throw error;},onSuccess:()=>qc.invalidateQueries({queryKey:['qualificacao-automatica']}),onError:()=>toast.error('Não foi possível alterar a qualificação automática')});
 if(user?.id!==OWNER)return null;
 return <Card><CardHeader><CardTitle>Qualificação automática — Souza e Ribeiro</CardTitle></CardHeader><CardContent className="space-y-3">
  <p className="text-sm text-muted-foreground">Analisa o contexto após cada mensagem, inclusive nos atendimentos da equipe. Preserva qualificações manuais e não altera pagamentos nem envia mensagens. A Amaral não participa.</p>
  {config.isError?<p role="alert">Não foi possível consultar o estado da automação.</p>:<p role="status">{config.isPending?'Consultando automação…':config.data?.pausado?`Pausada: ${config.data.motivo_pausa}`:config.data?.ativo?'Ativa — acompanhando novas mensagens':'Desativada'}</p>}
  <div className="flex gap-2"><Button variant="outline" onClick={()=>config.refetch()}>Atualizar estado</Button>
  <Button disabled={!config.data||mudar.isPending} onClick={()=>mudar.mutate(config.data?.pausado?true:!config.data?.ativo)}>{config.data?.pausado?'Retomar análises':config.data?.ativo?'Pausar análises':'Ativar análises'}</Button></div>
 </CardContent></Card>;
}
