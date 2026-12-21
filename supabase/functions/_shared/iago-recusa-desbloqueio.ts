// Regras do dono: desbloqueio do aparelho e recusa da condição máxima (teto 10x).
const norm = (t: string) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

export function ehPerguntaDesbloqueio(texto: string): boolean {
  const t = norm(texto);
  return /desbloque|desbloqueio|liberar (o |meu )?(celular|aparelho|telefone)|(celular|aparelho|telefone) (esta |ta |continua )?bloquead/.test(t);
}

export const RESPOSTA_DESBLOQUEIO =
  'O desbloqueio do aparelho é liberado somente após a confirmação do pagamento. Para que ele aconteça, o celular precisa estar conectado ao Wi-Fi e com o chip inserido.';

/** Recusa definitiva da proposta (valor/condição). */
export function ehRecusaProposta(texto: string): boolean {
  const t = norm(texto);
  return /(nao|nunca) (vou|irei|quero|consigo|tenho como) (aceitar|pagar|fechar)|nao aceito|(nao|nem) vale (esse|este|isso)|nao vale (esse|este) valor|muito caro|absurdo|nao tenho (esse|este) valor|sem condic/.test(t);
}

/** Última saída menciona a condição máxima (teto). */
export function ofereceuCondicaoMaxima(saida: string): boolean {
  const t = norm(saida);
  return /(maximo|melhor condicao|limite).{0,40}\b10 ?x|\b10 ?x.{0,40}(maximo|limite)|melhor condicao autorizada/.test(t);
}

export function ehRespostaCurtaNeutra(texto: string): boolean {
  return /^(ok+|okay|certo|ta|ta bom|beleza|blz|aguardando|aguardo|entendi|hum+|tudo bem|👍|🙏)[.!]*$/.test(norm(texto));
}

export function textoEncerramentoRecusa(primeiroNome?: string): string {
  return `Compreendemos${primeiroNome ? `, ${primeiroNome}` : ''}. Infelizmente essa é a melhor condição autorizada que conseguimos liberar no momento. Se futuramente tiver interesse, estamos à disposição por aqui!`;
}

export const MARCA_ENCERRAMENTO = 'melhor condição autorizada que conseguimos liberar';
