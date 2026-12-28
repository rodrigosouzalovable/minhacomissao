// Limites por canal: a calculadora assistida mantém sua configuração própria.
export const TETO_IAGO = 18;
export const VIGENCIA_CAMPANHA_10X = '2026-12-22';
export const DONO_CAMPANHAS = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
export const diaBrt = (agora = new Date()) => new Date(agora.getTime() - 3 * 3600_000).toISOString().slice(0, 10);
export const tetoCampanha = (dia = diaBrt()) => dia >= VIGENCIA_CAMPANHA_10X ? 10 : 18;
export const escolhaAcimaTetoIago = (escolha: string) => /^(\d+)\s*x$/i.test(escolha.trim()) && Number(escolha.trim().match(/\d+/)?.[0]) > TETO_IAGO;
export const textoAcima10x = (texto: unknown) => /\b(?:1[1-9]|[2-9]\d|\d{3,})\s*(?:x\b|vezes\b|parcelas\b)/i.test(String(texto || ''));
export const textoAcimaTetoIago = (texto: unknown) => {
  for (const m of String(texto || '').matchAll(/\b(\d{1,3})\s*(?:x\b|vezes\b|parcelas\b)/gi)) {
    if (Number(m[1]) > TETO_IAGO) return true;
  }
  return false;
};
export const MENSAGEM_LIMITE_IAGO = 'As condições de negociação foram atualizadas: agora posso negociar em até 18 parcelas. Precisamos escolher uma opção dentro desse limite e confirmar novamente antes de formalizar. Qual opção até 18x fica melhor para você?';

/** Mantém os valores de opções ainda válidas, sem deixar o texto legado orientar a IA. */
export function limitarPropostaPreviaIago<T extends { texto: string; valorAvista: string; parcelas: Array<{ quantidade: number; valor: string }> }>(proposta: T | null): T | null {
  if (!proposta) return null;
  const parcelas = proposta.parcelas.filter(o => o.quantidade <= TETO_IAGO && o.quantidade % 2 === 0);
  if (parcelas.length === proposta.parcelas.length && !textoAcimaTetoIago(proposta.texto)) return proposta;
  const texto = [proposta.valorAvista ? `À vista R$ ${proposta.valorAvista}` : '', ...parcelas.map(o => `${o.quantidade}x de R$ ${o.valor}`)].filter(Boolean).join(' ou ');
  return { ...proposta, parcelas, texto };
}