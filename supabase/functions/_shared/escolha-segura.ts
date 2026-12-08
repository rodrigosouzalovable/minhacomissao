// Evita que propaganda/resposta automática do próprio cliente vire escolha de parcelamento.
const norm = (t: string) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Texto com cara de oferta comercial ("em até 18x", "aprovamos negativados"...). */
export function ehTextoPromocional(texto: string): boolean {
  const t = norm(texto);
  if (/\b(em|ate)\s+ate\s+\d{1,2}\s*(x|vezes)\b|\bate\s+\d{1,2}\s*(x|vezes)\b|parcelamento em|parcelamos|aprovamos|sem consulta|serasa|entrada com|atendimento das|horario de atendimento|agradeco (o )?seu contato|como posso ajudar|domingo e fechado|aos sabados/.test(t)) return true;
  const checks = (String(texto).match(/✅|✔️|☑️/g) || []).length;
  return checks >= 2;
}

/** Texto longo/multilinha que exige confirmação antes de fechar acordo. */
export function ehTextoLongo(texto: string): boolean {
  const s = String(texto || '');
  return s.length > 200 || s.split('\n').filter((l) => l.trim()).length >= 4;
}

/** Decide se a escolha detectada pode ser usada para formalizar. */
export function escolhaConfiavel(texto: string, respostaAutomatica: boolean): boolean {
  return !respostaAutomatica && !ehTextoPromocional(texto) && !ehTextoLongo(texto);
}
