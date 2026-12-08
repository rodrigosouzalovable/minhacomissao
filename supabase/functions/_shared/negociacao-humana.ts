// Saída manual de atendente que finaliza a negociação (boleto/PDF, PIX, linha digitável).
export function finalizaNegociacaoHumana(m: { tipo_conteudo?: string | null; conteudo?: string | null }): boolean {
  const tipo = String(m.tipo_conteudo || '').toLowerCase();
  if (tipo === 'document' || tipo === 'documento') return true;
  const t = String(m.conteudo || '');
  if (/\.pdf\b/i.test(t)) return true;
  if (/000201\d*br\.gov\.bcb\.pix/i.test(t) || /br\.gov\.bcb\.pix/i.test(t)) return true;
  if (/\d{5}[.\s]?\d{5}\s?\d{5}[.\s]?\d{6}\s?\d{5}[.\s]?\d{6}\s?\d\s?\d{14}/.test(t)) return true;
  return /linha digit[aá]vel|pix copia e cola|segue (o )?boleto/i.test(t);
}
