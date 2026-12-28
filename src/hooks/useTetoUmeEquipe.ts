import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { tetoManualUme } from '@/lib/umeTetoEquipe';

interface TetoEquipe {
  equipe: 'padrao' | 'amaral';
  max_parcelas: number;
  max_parcelas_equipe: number;
  pode_editar: boolean;
}

type TetoEquipeRemoto = Omit<TetoEquipe, 'max_parcelas_equipe'> & { max_parcelas_equipe?: number };

function comTetoManual(config: TetoEquipeRemoto, usuarioId: string): TetoEquipe {
  const maxEquipe = config.max_parcelas_equipe ?? config.max_parcelas;
  return { ...config, max_parcelas_equipe: maxEquipe, max_parcelas: tetoManualUme(usuarioId, maxEquipe) };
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
      const config = data as unknown as TetoEquipeRemoto;
      if (!config || !['padrao', 'amaral'].includes(config.equipe) || !Number.isInteger(config.max_parcelas) || config.max_parcelas < 1 || config.max_parcelas > 18) {
        throw new Error('Limite da equipe não disponível');
      }
      return comTetoManual(config, user.id);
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
      return comTetoManual({ ...config, max_parcelas: data.max_parcelas, max_parcelas_equipe: data.max_parcelas }, user.id);
    },
    onSuccess: (config) => { client.setQueryData(key, config); },
  });
  return { ...query, salvar };
}