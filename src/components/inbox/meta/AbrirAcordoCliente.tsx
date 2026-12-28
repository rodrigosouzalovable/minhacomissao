import { useInfiniteQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ExternalLink, ChevronDown, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { getEmpresaLabel } from '@/lib/empresaLabels';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';

type Acordo = { id: string; empresa: string; status: string; criado_em: string; valor_total: number };
type Pagina = { itens: Acordo[]; mais: boolean };
const STATUS: Record<string, string> = { ativo: 'Ativo', quebrado: 'Quebrado', concluido: 'Concluído', quitado: 'Quitado', cancelado: 'Cancelado' };

export function AbrirAcordoCliente({ cpf, open }: { cpf: string; open: boolean }) {
  const { user } = useAuth();
  const digitos = cpf.replace(/\D/g, '');
  const acordos = useInfiniteQuery({
    queryKey: ['consulta-ume-acordos', user?.id, digitos],
    enabled: open && !!user && digitos.length === 11,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase.rpc('consulta_ume_acordos' as any, { p_cpf: digitos, p_offset: pageParam });
      if (error) throw error;
      return data as unknown as Pagina;
    },
    getNextPageParam: (ultima, paginas) => ultima.mais ? paginas.reduce((n, p) => n + p.itens.length, 0) : undefined,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
  if (!open || !user || digitos.length !== 11) return null;
  if (acordos.isPending) return <Button size="sm" variant="outline" disabled><Loader2 className="animate-spin" />Buscando acordo…</Button>;
  if (acordos.isError && !acordos.data) return <Button size="sm" variant="outline" onClick={() => void acordos.refetch()}>Tentar buscar acordo novamente</Button>;
  const lista = acordos.data?.pages.flatMap((p) => p.itens) ?? [];
  if (!lista.length) return <span className="text-xs text-muted-foreground">Nenhum acordo acessível para este CPF.</span>;
  if (lista.length === 1 && !acordos.hasNextPage) return (
    <Button size="sm" variant="outline" asChild>
      <Link to={`/acordos/${lista[0].id}`} target="_blank" rel="noopener noreferrer"><ExternalLink />Abrir acordo em nova aba</Link>
    </Button>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button size="sm" variant="outline"><ExternalLink />Selecionar acordo<ChevronDown /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-72 w-80 max-w-[calc(100vw-3rem)] overflow-y-auto">
        <DropdownMenuLabel>Escolha o acordo para abrir em nova aba</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {lista.map((a) => (
          <DropdownMenuItem key={a.id} asChild>
            <Link to={`/acordos/${a.id}`} target="_blank" rel="noopener noreferrer" className="flex flex-col items-start gap-1">
              <span className="font-medium">{getEmpresaLabel(a.empresa)} · {STATUS[a.status] ?? a.status}</span>
              <span className="text-xs text-muted-foreground">{a.criado_em ? new Date(a.criado_em).toLocaleDateString('pt-BR') : 'Sem data'} · {Number(a.valor_total).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} · #{a.id.slice(0, 8)}</span>
            </Link>
          </DropdownMenuItem>
        ))}
        {acordos.hasNextPage && <DropdownMenuItem disabled={acordos.isFetchingNextPage} onSelect={(e) => { e.preventDefault(); void acordos.fetchNextPage(); }}>{acordos.isFetchingNextPage ? 'Carregando…' : acordos.isFetchNextPageError ? 'Tentar carregar mais acordos' : 'Carregar mais acordos'}</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}