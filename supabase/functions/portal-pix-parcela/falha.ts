// Never expose provider bodies, credentials or a customer's financial details.
export function falhaPixPortal(status?: number, codigo = '') {
  if (status === 401 || status === 403 || /^ume_auth_/.test(codigo)) {
    return { success: false, error: 'ume_acesso_indisponivel', message: 'A conexão com a UME está indisponível no momento. Isso não significa que seu acordo foi cancelado ou sua parcela foi paga. Tente novamente mais tarde ou fale com nossa equipe no WhatsApp.' };
  }
  if (/RENEGOTIATION_ID_MISSING|PAYMENT_ID_MISSING/.test(codigo)) {
    return { success: false, error: 'vinculo_nao_comprovado', message: 'Não foi possível confirmar esta parcela do seu acordo na UME. Fale com nossa equipe no WhatsApp para conferir o vínculo e receber a 2ª via.' };
  }
  if ((status != null && status >= 500) || /TimeoutError|timeout|timed out/i.test(codigo)) {
    return { success: false, error: 'ume_resultado_indisponivel', message: 'A UME não confirmou a emissão agora. Nenhum pagamento foi alterado. Aguarde alguns minutos ou fale com nossa equipe no WhatsApp para conferir a 2ª via.' };
  }
  return { success: false, error: 'pix_nao_disponivel', message: 'Não conseguimos gerar o PIX agora. Fale com nossa equipe no WhatsApp para receber a 2ª via.' };
}

export function codigoFalhaPix(erro: unknown): string {
  const texto = erro instanceof Error ? erro.message : '';
  return /^ume_auth_[a-z0-9_]+$/.test(texto) ? texto : erro instanceof Error && erro.name === 'TimeoutError' ? 'TimeoutError' : 'falha_interna';
}