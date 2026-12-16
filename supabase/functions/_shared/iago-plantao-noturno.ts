// IAGO assume, das 17h às 08h (BRT), novas entradas da PADRÃO, inclusive com atendente vinculado.
import { esperaHumanaProtegida } from './iago-espera-humana.ts';
export const ETIQUETA_IAGO_ID = '45a84789-38ec-4612-addc-7cb58832aafb';
export const PLANTAO_INICIO_HORA = 17;
export const PLANTAO_FIM_HORA = 8;

export function horaBRT(agora: Date = new Date()): number {
  return new Date(agora.getTime() - 3 * 3600_000).getUTCHours();
}

// Sábado/domingo (BRT): IAGO atende o dia inteiro, inclusive conversas já etiquetadas.
export function ehFimDeSemanaBRT(agora: Date = new Date()): boolean {
  const d = new Date(agora.getTime() - 3 * 3600_000).getUTCDay();
  return d === 0 || d === 6;
}

export function deveIagoAssumirComVinculo(agora: Date = new Date()): boolean {
  return ehFimDeSemanaBRT(agora);
}

export function deveIagoAssumirForaHorario(agora: Date = new Date()): boolean {
  if (ehFimDeSemanaBRT(agora)) return true;
  const h = horaBRT(agora);
  return h >= PLANTAO_INICIO_HORA || h < PLANTAO_FIM_HORA;
}

// PADRÃO: no expediente (seg–sex 08h–17h BRT) o IAGO só atende as conversas dele;
// das 17h às 08h e no fim de semana atende também as etiquetadas com funcionários.
export function iagoAtendeEtiquetaFuncionario(agora: Date = new Date()): boolean {
  return deveIagoAssumirForaHorario(agora);
}

/** O servidor valida proprietário, horário, elegibilidade e pausa humana atomicamente. */
export async function assumirPlantaoPadrao(sb: any, contatoId: string, folderId: string | null): Promise<boolean> {
  if (folderId !== null || !deveIagoAssumirForaHorario()) return false;
  const { data: estado, error: leitura } = await sb.from('iago_conversa_estado')
    .select('etapa, aguardando_humano, contexto').eq('contato_id', contatoId).maybeSingle();
  if (leitura) throw leitura;
  if (esperaHumanaProtegida(estado)) return false;
  const { data, error } = await sb.rpc('iago_assumir_plantao_padrao', { p_contato_id: contatoId });
  if (error) throw new Error(`Falha ao assumir plantão: ${error.message}`);
  return data === true;
}

/** Só desfaz a transferência antiga quando o turno prova que foi o botão, não um pedido humano real. */
export function transferenciaAntigaDoBotao(contexto: any, entradas: string[]): boolean {
  if (!contexto?.transferencia_humana_definitiva) return false;
  const motivo = String(contexto.ultimo_motivo || '').toLowerCase();
  if (!/^cliente solicitou (?:falar com atendente(?: humano)?|atendimento humano)$/.test(motivo)) return false;
  const botao = (t: string) => /^\s*falar\s+com\s+(o\s+)?atendente\s*[.!]?\s*$/i.test(t);
  return entradas.some(botao) && !entradas.some(t => !botao(t) && /(?:humano|atendente|pessoa real|me transfere)/i.test(t));
}
