import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export function VincularUmeLegado({ acordoId, vinculado, onVinculado }: { acordoId: string; vinculado: string | null; onVinculado: (id: string) => void }) {
  const [id, setId] = useState('');
  const [preview, setPreview] = useState<{ renegotiationId: string; parcelas: number; total: number } | null>(null);
  const [erro, setErro] = useState('');
  const mutation = useMutation({
    mutationFn: async (confirmar: boolean) => {
      const { data, error } = await supabase.rpc('vincular_acordo_ume_legado', { p_acordo_id: acordoId, p_renegociacao_id: id.trim(), p_confirmar: confirmar });
      if (error) throw error;
      return data as unknown as { confirmado: boolean; renegotiationId: string; parcelas: number; total: number };
    },
    onSuccess: (data) => { setErro(''); if (data.confirmado) { setPreview(null); onVinculado(data.renegotiationId); } else setPreview(data); },
    onError: (error: Error) => { setPreview(null); setErro(error.message); },
  });
  return <Card><CardHeader><CardTitle>Vínculo oficial UME / Odres Cred</CardTitle></CardHeader><CardContent className="space-y-3">
    {vinculado ? <p role="status">Renegociação vinculada: {vinculado}. A emissão de PIX depende da validação da parcela pela UME.</p> : <>
      <p className="text-sm text-muted-foreground">Informe o ID do acordo já feito na UME. Vamos conferir a resposta oficial salva no histórico, sem criar outro acordo ou alterar valores e pagamentos.</p>
      <Label htmlFor="renegociacao-legada">ID da renegociação UME</Label>
      <Input id="renegociacao-legada" value={id} maxLength={100} disabled={mutation.isPending} onChange={e => { setId(e.target.value); setPreview(null); setErro(''); }} />
      <Button variant="outline" disabled={!id.trim() || mutation.isPending} onClick={() => { setErro(''); mutation.mutate(false); }}>Conferir vínculo oficial</Button>
      {preview && <div className="space-y-3"><p>{preview.parcelas} parcelas • Total {Number(preview.total).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}. Cliente, valores e vencimentos conferidos no histórico oficial.</p><Button disabled={mutation.isPending} onClick={() => mutation.mutate(true)}>Confirmar vínculo sem alterar o acordo</Button></div>}
      {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
      <p className="text-xs text-muted-foreground">Se o acordo foi feito fora do sistema e não há resposta oficial salva, o ID sozinho não basta. Não serão criadas cobranças nem enviados avisos.</p>
    </>}
  </CardContent></Card>;
}