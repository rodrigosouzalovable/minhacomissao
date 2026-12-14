import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Copy, ExternalLink, Plus, Power } from 'lucide-react';

const BASE = 'https://meusacordos.com.br';

export default function BenchmarkLinks() {
  const qc = useQueryClient();
  const { data: links = [], isLoading, error } = useQuery({
    queryKey: ['benchmark-links'],
    queryFn: async () => {
      const { data, error } = await supabase.from('benchmark_links').select('id, token, ativo, criado_em, ultimo_acesso, acessos').order('criado_em', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const criar = useMutation({
    mutationFn: async () => { const { error } = await supabase.from('benchmark_links').insert({}); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['benchmark-links'] }); toast.success('Link criado'); },
    onError: () => toast.error('Não foi possível criar o link'),
  });
  const alternar = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => { const { error } = await supabase.from('benchmark_links').update({ ativo }).eq('id', id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['benchmark-links'] }),
  });
  const url = (t: string) => `${BASE}/benchmark/${t}`;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Benchmark para credores</h1><p className="text-muted-foreground">Gere links da apresentação de UME e ODRES CRED para enviar aos credores. Só números totais, sem dados de clientes.</p></div>
        <Button onClick={() => criar.mutate()} disabled={criar.isPending}><Plus className="mr-2 h-4 w-4" />Novo link</Button>
      </div>
      {isLoading && <p className="text-muted-foreground">Carregando…</p>}
      {error && <p className="text-destructive">Não foi possível carregar os links.</p>}
      <div className="grid gap-4">
        {links.map((l) => (
          <Card key={l.id}>
            <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base">
              <Badge variant={l.ativo ? 'default' : 'secondary'}>{l.ativo ? 'Ativo' : 'Desativado'}</Badge>
              <span className="truncate font-mono text-sm">{url(l.token)}</span></CardTitle></CardHeader>
            <CardContent className="flex flex-wrap items-center gap-2">
              <span className="mr-auto text-sm text-muted-foreground">Criado em {new Date(l.criado_em).toLocaleDateString('pt-BR')} · {l.acessos} acesso(s){l.ultimo_acesso ? ` · último em ${new Date(l.ultimo_acesso).toLocaleString('pt-BR')}` : ''}</span>
              <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(url(l.token)); toast.success('Link copiado'); }}><Copy className="mr-2 h-4 w-4" />Copiar</Button>
              <Button variant="outline" size="sm" asChild><a href={`/benchmark/${l.token}`} target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Abrir</a></Button>
              <Button variant={l.ativo ? 'destructive' : 'secondary'} size="sm" onClick={() => alternar.mutate({ id: l.id, ativo: !l.ativo })}><Power className="mr-2 h-4 w-4" />{l.ativo ? 'Desativar' : 'Reativar'}</Button>
            </CardContent>
          </Card>
        ))}
        {!isLoading && !links.length && <p className="text-muted-foreground">Nenhum link ainda. Clique em "Novo link".</p>}
      </div>
    </div>
  );
}
