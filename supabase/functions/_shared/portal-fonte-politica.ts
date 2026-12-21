import { politicaPortal } from './portal-politica.ts';
import type { UmeConsulta } from './ume-desconto.ts';

// Reads are bounded by indexed CPF/carteira; never infer remaining count from
// the public debt list, which can contain only overdue installments.
export async function fontePoliticaPortal(db: any, cpf: string, credor: 'ume' | 'odres_cred', consulta: UmeConsulta | null, hoje: string) {
  const carteira = credor === 'ume' ? '201845262' : '217490215';
  const { data, error } = await db.from('ume_carteira_parcelas').select('installment_id, vencimento').eq('cpf', cpf).eq('carteira', carteira).order('vencimento').limit(501);
  if (error) throw new Error('parcelas_indisponiveis');
  const parcelas: { installment_id: string; vencimento: string | null }[] = data ?? [];
  const vencimento = parcelas.find((p: any) => p.vencimento)?.vencimento;
  const dias = vencimento ? Math.max(0, Math.floor((Date.parse(`${hoje}T00:00:00Z`) - Date.parse(`${vencimento}T00:00:00Z`)) / 86400000)) : consulta?.diasAtraso ?? null;
  const fonte = { principal: consulta?.valorSemJuros ?? null, atualizado: consulta?.valorComJuros ?? null, dias, restantes: parcelas.length > 500 ? null : parcelas.length, padrao: consulta?.padrao };
  return { fonte, parcelas, politica: politicaPortal(credor, fonte) };
}