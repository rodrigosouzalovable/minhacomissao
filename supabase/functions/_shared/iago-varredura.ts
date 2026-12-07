// Rede de segurança: mensagens do cliente na PADRÃO que ficaram sem resposta do IAGO.
const norm = (s: string) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

export interface CandidatoVarredura {
  entradaId: string;
  texto: string;
  entradaEm: number;           // ms
  ultimaSaidaEm: number | null; // ms
  processadas: string[];
  jaVarrida: string | null;
  agora: number;
}

/** Texto que nunca deve gerar resposta: opt-out, bloqueio, "não é o cliente", automática. */
export function textoSemResposta(texto: string): boolean {
  const t = norm(texto);
  if (!t) return true;
  if (/^(sair|parar|pare|stop|cancelar)\b/.test(t)) return true;
  if (/bloque(ar|ie|ia)/.test(t) || /nao (e|sou) (o|a) (cliente|pessoa)|numero errado|nao conheco/.test(t)) return true;
  if (/nao precisa de resposta/.test(t)) return true;
  return /(mensagem automatica|estou ausente|nao estamos disponiveis|agradecemos sua mensagem|agradece seu contato|seja muito bem vindo|seja bem vindo|em breve retornar|assim que possivel)/.test(t);
}

export function elegivelVarredura(c: CandidatoVarredura): boolean {
  const idade = c.agora - c.entradaEm;
  if (idade < 3 * 60_000 || idade > 23 * 3600_000) return false;
  if (c.ultimaSaidaEm && c.ultimaSaidaEm >= c.entradaEm) return false;
  if (c.processadas.includes(c.entradaId) || c.jaVarrida === c.entradaId) return false;
  return !textoSemResposta(c.texto);
}
