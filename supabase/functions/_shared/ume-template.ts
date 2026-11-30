export const UME_TEMPLATE_NOVO = 'ume_notificacao_liberacao_credito_pix_1';

// Só troca com pelo menos 3 cópias Utility aprovadas em números aptos; senão mantém o modelo antigo.
export function podeUsarNovoTemplateUme(quantidadeApta: number): boolean {
  return quantidadeApta >= 3;
}
