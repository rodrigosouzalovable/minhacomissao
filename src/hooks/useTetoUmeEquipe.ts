import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface TetoEquipe {
  equipe: 'padrao' | 'amaral';
  max_parcelas: number;
  pode_editar: boolean;
}

export function useTetoUmeEquipe(open: boolean) {
  const { user } = useAuth();
  const client = useQueryClient();
  const key = ['ume-teto-equipe', user?.id];
  const query = useQuery({
    queryKey: key,
    enabled: open && !!user,
    staleTime: 60_000,
    refetchOnMount: 'always',
    queryFn: async (): Promise<TetoEquipe> => {
      const { data, error } = await supabase.rpc('obter_teto_ume_equipe');
      if (error) throw error;
      const config = data as unknown as TetoEquipe;
      if (!config || !['padrao', 'amaral'].includes(config.equipe) || !Number.isInteger(config.max_parcelas) || config.max_parcelas < 1 || config.max_parcelas > 18) {
        throw new Error('Limite da equipe não disponível');
      }
      return config;
    },
  });
  const salvar = useMutation({
    mutationFn: async (n: number) => {
      const config = query.data;
      if (!user || !config?.pode_editar || !Number.isInteger(n) || n < 1 || n > 18) throw new Error('Sem permissão para alterar o limite');
      const { data, error } = await supabase.from('ume_teto_parcelas_caixa')
        .update({ max_parcelas: n, atualizado_por: user.id, updated_at: new Date().toISOString() })
        .eq('caixa', config.equipe).select('max_parcelas').single();
      if (error) throw error;
      return { ...config, max_parcelas: data.max_parcelas };
    },
    onSuccess: (config) => { client.setQueryData(key, config); },
  });
  return { ...query, salvar };
}