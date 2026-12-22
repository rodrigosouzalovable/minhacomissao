import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

export function VincularUmeLegado({ acordoId, vinculado, onVinculado, onQuebrado }: { acordoId: string; vinculado: string | null; onVinculado: (id: string) => void; onQuebrado: () => void }) {
  const [quebraAberta, setQuebraAberta] = useState(false);
  const [preview, setPreview] = useState<{ renegotiationId: string; parcelas: number; total: number } | null>(null);
  const [erro, setErro] = useState('');
  const mutation = useMutation({
    mutationFn: async (confirmar: boolean) => {
      const { data, error } = await supabase.functions.invoke('ume-api-action', { body: { acao: 'buscar_vinculo', acordoId, confirmar, ...(confirmar ? { renegotiationId: preview?.renegotiationId } : {}) } });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || 'Não foi possível conferir o vínculo na UME.');
      return data as unknown as { confirmado: boolean; renegotiationId: string; parcelas: number; total: number };
    },
    onSuccess: (data) => { setErro(''); if (data.confirmado) { setPreview(null); onVinculado(data.renegotiationId); } else setPreview(data); },
    onError: (error: Error) => { setPreview(null); setErro(error.message); },
  });
  const quebra = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('ume-api-action', { body: { acao: 'quebrar_oficial', acordoId, confirmar: true } });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || 'Não foi possível confirmar a quebra na UME.');
    },
    onSuccess: () => { setErro(''); onQuebrado(); },
    onError: (error: Error) => setErro(error.message),
  });
  return <Card><CardHeader><CardTitle>Vínculo oficial UME / Odres Cred</CardTitle></CardHeader><CardContent className="space-y-3">
    {vinculado && <p role="status">Renegociação vinculada: {vinculado}. A emissão de PIX depende da validação da parcela pela UME.</p>}
      <p className="text-sm text-muted-foreground">Busque o acordo oficial deste cliente na UME. Todas as parcelas, valores e vencimentos precisam conferir, sem criar outro acordo nem alterar pagamentos.</p>
      <Button variant="outline" disabled={mutation.isPending || quebra.isPending} onClick={() => { setErro(''); mutation.mutate(false); }}>Buscar vínculo na UME</Button>
      {preview && <div className="space-y-3"><p>Renegociação {preview.renegotiationId} • {preview.parcelas} parcelas • Total {Number(preview.total).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}. Cliente, valores e vencimentos conferidos na consulta oficial.</p><Button disabled={mutation.isPending || quebra.isPending} onClick={() => mutation.mutate(true)}>Confirmar vínculo sem alterar o acordo</Button></div>}
      {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
      <p className="text-xs text-muted-foreground">Se houver divergência ou mais de um acordo compatível, confira no Backoffice. Não serão criadas cobranças nem enviados avisos.</p>
      {vinculado && <Button variant="destructive" disabled={mutation.isPending || quebra.isPending} onClick={() => { setErro(''); setQuebraAberta(true); }}>Quebrar acordo na UME</Button>}
      <AlertDialog open={quebraAberta} onOpenChange={setQuebraAberta}><AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Confirmar quebra do acordo na UME?</AlertDialogTitle><AlertDialogDescription>Esta ação quebra a renegociação {vinculado} no sistema oficial da UME. O acordo local só será marcado como quebrado após confirmação. Pagamentos e histórico serão preservados. Isso não cria um novo acordo nem garante que as parcelas já estejam disponíveis no SFTP.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => quebra.mutate()}>Confirmar quebra na UME</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent></AlertDialog>
  </CardContent></Card>;
}