import { ehPropostaPortal } from '../_shared/iago.ts';
import { telefonesEquivalentes } from '../_shared/identidade-ume.ts';

export type PropostaPortalIago = {
  cpf: string;
  credor: 'UME' | 'Odres Cred';
  parcelas: number;
  escolha: string;
  total: number;
  vencimento: string;
};

/** Lê somente a proposta estruturada atual; valores são recalculados no servidor. */
export function lerPropostaPortalIago(texto: string): PropostaPortalIago | null {
  const t = String(texto || '');
  if (!ehPropostaPortal(t)) return null;
  const cpf = t.match(/\bCPF\s*([\d.\-]{11,14})/i)?.[1]?.replace(/\D/g, '') || '';
  const credor = /\bOdres(?:\s+Cred)?\b/i.test(t) ? 'Odres Cred' : /\bUME\b/i.test(t) ? 'UME' : null;
  const quantidade = t.match(/\b(\d{1,2})\s+parcelas?\s*:/i)?.[1];
  const parcelas = quantidade ? Number(quantidade) : /À vista\s*:/i.test(t) ? 1 : 0;
  const data = t.match(/Primeiro pagamento:\s*(\d{2})\/(\d{2})\/(\d{4})/i);
  const totalTexto = t.match(/\bTotal:\s*R\$\s*([\d.,]+)/i)?.[1];
  const total = totalTexto ? Number(totalTexto.replace(/\./g, '').replace(',', '.')) : NaN;
  if (cpf.length !== 11 || !credor || !Number.isInteger(parcelas) || parcelas < 1 || parcelas > 18 || !data || !Number.isFinite(total) || total <= 0) return null;
  const vencimento = `${data[3]}-${data[2]}-${data[1]}`;
  const dataValida = new Date(`${vencimento}T12:00:00Z`);
  if (Number.isNaN(dataValida.getTime()) || dataValida.toISOString().slice(0, 10) !== vencimento) return null;
  return { cpf, credor, parcelas, escolha: parcelas === 1 ? 'à vista' : `${parcelas}x`, total, vencimento };
}

type ClienteCarteira = { carteira?: string | null; telefone?: unknown; telefones?: unknown } | null | undefined;

/** Só a carteira oficial com o mesmo credor e telefone autoriza preencher a identidade. */
export function vinculoPropostaPortal(proposta: PropostaPortalIago, cliente: ClienteCarteira, telefoneConversa: unknown):
  | { ok: true; credor: 'UME' | 'Odres Cred'; telefoneOficial: unknown }
  | { ok: false; motivo: string } {
  const credor = cliente?.carteira === '201845262' ? 'UME' : cliente?.carteira === '217490215' ? 'Odres Cred' : null;
  if (!credor) return { ok: false, motivo: 'fora_carteira_ume_odres' };
  if (credor !== proposta.credor) return { ok: false, motivo: 'credor_divergente' };
  const telefones = [cliente?.telefone, ...(Array.isArray(cliente?.telefones) ? cliente.telefones : [])];
  const telefoneOficial = telefones.find((telefone) => telefonesEquivalentes(telefoneConversa, telefone));
  if (telefoneOficial == null) return { ok: false, motivo: 'identidade_nao_confirmada' };
  return { ok: true, credor, telefoneOficial };
}
