import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/** One bounded CPF lookup shared by agreement entry forms; no polling. */
export function useDiasAtrasoSftp(cpf: string) {
  const documento = cpf.replace(/\D/g, '');
  return useQuery({
    queryKey: ['dias-atraso-sftp', documento],
    enabled: documento.length === 11,
    staleTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('novo_acordo_dados_sftp', { p_cpf: documento });
      if (error) throw error;
      const valor = data as { encontrado?: boolean; dias_atraso?: number | null } | null;
      return valor?.encontrado && valor.dias_atraso != null ? Number(valor.dias_atraso) : null;
    },
  });
}
