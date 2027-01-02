import { perguntaDesbloqueioSemAlteracao } from './iago-recusa-desbloqueio.ts';
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export const perguntaNeutraSemAlteracao = (texto: string) => perguntaAgendaSemAlteracao(texto) || perguntaDesbloqueioSemAlteracao(texto);

/** Only a neutral question about the already accepted schedule may follow an
 * acceptance without invalidating it. No broad AI inference or new consent. */
export function perguntaAgendaSemAlteracao(texto: string): boolean {
  return /^(?:as parcelas|os pagamentos|os vencimentos)\s+(?:vao ser|serao|sao|ficam)\s+(?:sempre\s+)?(?:na mesma data|no mesmo dia)(?:\s+(?:ne|certo|todo mes))?\s*[?.!]*$/.test(norm(texto));
}

type Mensagem = { id: string; criado_em: string; direcao: string; conteudo?: string; transcricao?: string; origem_envio?: string };
export function confirmacaoAindaAtual(mensagens: Mensagem[], entradaId: string): boolean {
  const entrada = mensagens.find(m => m.id === entradaId && m.direcao === 'entrada');
  if (!entrada) return false;
  const posteriores = mensagens.filter(m => m.criado_em > entrada.criado_em || (m.criado_em === entrada.criado_em && m.id > entrada.id));
  return posteriores.every(m => m.direcao === 'saida' ? m.origem_envio === 'iago'
    : m.direcao === 'entrada' && perguntaNeutraSemAlteracao(m.transcricao || m.conteudo || ''));
}