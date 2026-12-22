import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { invokeErrorMessage } from '@/lib/invokeErrorMessage';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

type Acordo = { renegotiationId: string; status: string; createdAt: string | null; totalAmount: number | null;
  payments: Array<{ number: number; amount: number; dueDate: string; status: string; isDownPayment: boolean }> };
const dinheiro = (n: number) => Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBR = (s: string) => /^\d{4}-\d{2}-\d{2}/.test(s || '') ? s.slice(0, 10).split('-').reverse().join('/') : 'Não informada';
const situacao = (s: string) => ({ DUE: 'Em aberto', PAID: 'Pago', DEFAULTED: 'Quebrado' }[s] || s);

export function UltimoAcordoUme({ cpf, empresa, versao, onQuebrado, onBusyChange }: {
  cpf: string; empresa: 'mundo_da_moda' | 'odres_cred'; versao: number; onQuebrado: () => void; onBusyChange: (busy: boolean) => void;
}) {
  const qc = useQueryClient();
  const [confirmacao, setConfirmacao] = useState<string | null>(null);
  const [erro, setErro] = useState('');
  const key = ['ume-ultimo-acordo', cpf, empresa, versao];
  const chamar = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('ume-api-action', { body: { cpf, empresa, ...body } });
    if (error) throw new Error(await invokeErrorMessage(error, { preferMessage: true, fallback: 'Não foi possível consultar a UME.' }));
    if (!data?.success) throw new Error(data?.message || data?.error || 'Não foi possível confirmar a operação na UME.');
    return data as { acordo: Acordo | null; message?: string };
  };
  const consulta = useQuery({ queryKey: key, queryFn: () => chamar({ acao: 'consultar_ultimo' }), staleTime: 60_000,
    retry: false, refetchOnWindowFocus: false, refetchOnMount: false });
  const quebra = useMutation({
    mutationFn: (renegotiationId: string) => chamar({ acao: 'quebrar_ultimo', renegotiationId, confirmar: true }),
    onMutate: () => { onBusyChange(true); setErro(''); },
    onSuccess: (r) => { qc.setQueryData(key, r); setConfirmacao(null); toast.success(r.message || 'Quebra confirmada na UME'); onQuebrado(); },
    onError: (e: Error) => { setConfirmacao(null); setErro(e.message); void consulta.refetch(); },
    onSettled: () => onBusyChange(false),
  });
  const acordo = consulta.data?.acordo;
  return <section aria-label="Último acordo na UME" className="space-y-2 rounded border p-3 text-sm">
    <div className="flex items-center justify-between gap-2"><h3 className="font-medium">Último acordo na UME</h3>
      <Button size="sm" variant="outline" disabled={consulta.isFetching || quebra.isPending} onClick={() => { setErro(''); void consulta.refetch(); }}>Atualizar último acordo</Button></div>
    {consulta.isFetching && <p role="status">Consultando acordos na UME…</p>}
    {consulta.isError && <p role="alert" className="text-destructive">{consulta.error.message}</p>}
    {!consulta.isFetching && !consulta.isError && !acordo && <p>Nenhum acordo encontrado na UME para este cliente e credor.</p>}
    {!consulta.isError && acordo && <>
      <p>Renegociação {acordo.renegotiationId} • {situacao(acordo.status)} • {empresa === 'odres_cred' ? 'Odres Cred' : 'UME'}</p>
      <p>Criado em {dataBR(acordo.createdAt || '')} • Total: {acordo.totalAmount == null ? 'Não informado' : dinheiro(acordo.totalAmount)}</p>
      <div className="max-h-40 overflow-y-auto"><ul>{[...acordo.payments].sort((a, b) => a.number - b.number).map((p) => <li key={p.number}>
        {p.isDownPayment ? 'Entrada' : `${p.number}ª parcela`}: {dinheiro(p.amount)} • {dataBR(p.dueDate)} • {situacao(p.status)}
      </li>)}</ul></div>
      {acordo.status === 'DUE' && <Button variant="destructive" size="sm" disabled={consulta.isFetching || quebra.isPending} onClick={() => { setErro(''); setConfirmacao(acordo.renegotiationId); }}>Quebrar acordo na UME</Button>}
    </>}
    {erro && <p role="alert" className="text-destructive">{erro}</p>}
    <p className="text-xs text-muted-foreground">Somente o proprietário pode quebrar. A quebra não cria outro acordo nem garante liberação imediata de parcelas no SFTP.</p>
    <AlertDialog open={!!confirmacao} onOpenChange={(v) => { if (!v && !quebra.isPending) setConfirmacao(null); }}>
      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Confirmar quebra do acordo na UME?</AlertDialogTitle>
        <AlertDialogDescription>Você está quebrando a renegociação {confirmacao} do CPF {cpf}, credor {empresa === 'odres_cred' ? 'Odres Cred' : 'UME'}, no sistema oficial. Pagamentos e histórico serão preservados. Um registro local só muda após confirmação da UME e conferência do vínculo. Nenhum novo acordo será criado.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel disabled={quebra.isPending}>Cancelar</AlertDialogCancel><Button variant="destructive" disabled={quebra.isPending} onClick={() => confirmacao && quebra.mutate(confirmacao)}>{quebra.isPending ? 'Confirmando…' : 'Confirmar quebra na UME'}</Button></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>;
}