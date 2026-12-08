// IAGO assume, das 17h às 08h (BRT), conversas da PADRÃO sem atendente vinculado.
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
