import { TETO_IAGO } from './limite-negociacao.ts';

// Regras do dono: desbloqueio do aparelho e recusa da condição máxima do IAGO.
const norm = (t: string) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

export function ehPerguntaDesbloqueio(texto: string): boolean {
  const t = norm(texto);
  return /desbloque|desbloqueio|liber(?:ar|a|am|acao) (o |meu )?(celular|aparelho|telefone)|(celular|aparelho|telefone) (esta |ta |continua )?bloquead/.test(t);
}

/** A declared payment for unlocking is not itself a question or a conditional acceptance. */
export function ehDuvidaDesbloqueio(texto: string): boolean {
  if (!ehPerguntaDesbloqueio(texto)) return false;
  const t = norm(texto);
  const declaracao = /\b(?:consigo|quero|vou|posso|pode) pagar\b|^hoje (?:para|pra) (?:liberar|desbloquear)/.test(t);
  const pergunta = /\?|\b(?:se eu|quando|como|quanto tempo|vcs|voces)\b/.test(t);
  return !declaracao || pergunta;
}

export const RESPOSTA_DESBLOQUEIO =
  'O desbloqueio do aparelho é liberado somente após a confirmação do pagamento. Para que ele aconteça, o celular precisa estar conectado ao Wi-Fi e com o chip inserido.';

export function respostaDesbloqueioCredor(credor: string): string {
  return /^odres(?: cred)?$/.test(norm(credor))
    ? 'Sim, o aparelho desbloqueia somente após a confirmação do pagamento. Se pagar via PIX, o desbloqueio acontece em até duas horas após a confirmação. Mantenha o celular conectado ao Wi-Fi e com o chip inserido.'
    : RESPOSTA_DESBLOQUEIO;
}

/** Only this factual question is harmless; conditions and requests to change terms are not. */
export function perguntaDesbloqueioSemAlteracao(texto: string): boolean {
  return /^(?:so )?desbloqueia (?:o|meu) (?:celular|telefone|aparelho) (?:quando|depois que|apos) pagar\s*[?.!]*$/.test(norm(texto));
}

/** Combined symptoms, not an isolated Wi-Fi/network or hardware complaint. */
export function ehRelatoBloqueioAparelho(texto: string): boolean {
  const t = norm(texto);
  const tela = /tela (inicial|principal|de configuracao)|configuracao inicial|ligar pela primeira vez/.test(t);
  const wifi = /wi[ -]?fi/.test(t);
  const restricao = /nao (passa|avanca|sai)|so (vai|consigo|consegue|permite|conecta)|nada alem|nao consigo (nem )?(usar|utilizar)|sem funcionar/.test(t);
  const negacao = /nao (esta |ta |ficou )?bloquead|nao tem bloqueio|funciona normalmente|consigo usar normalmente/.test(t);
  return tela && wifi && restricao && !negacao;
}

/** Symptoms alone never prove a creditor's device-block status. */
export function respostaRelatoBloqueio(texto: string, credor: string): string | null {
  if (!/^odres(?: cred)?$/.test(norm(credor)) || !ehRelatoBloqueioAparelho(texto)) return null;
  return 'Entendo. Pelo que você descreveu, o aparelho pode estar com o bloqueio por falta de pagamento das parcelas. Para liberar esse tipo de bloqueio, é necessário realizar o pagamento e aguardar a confirmação. Mantenha o celular conectado ao Wi-Fi e com o chip inserido para receber a liberação. Quando conseguir pagar, você pode consultar as condições pelo nosso portal de negociação https://meusacordos.com.br/odrescred ou falar com nosso atendimento no (62) 98181-0202.';
}

/** Recusa definitiva da proposta (valor/condição). */
export function ehRecusaProposta(texto: string): boolean {
  const t = norm(texto);
  return /(nao|nunca) (vou|irei|quero|consigo|tenho como) (aceitar|pagar|fechar)|nao aceito|(nao|nem) vale (esse|este|isso)|nao vale (esse|este) valor|muito caro|absurdo|nao tenho (esse|este) valor|sem condic/.test(t);
}

/** Última saída menciona a condição máxima (teto). */
export function ofereceuCondicaoMaxima(saida: string): boolean {
  const t = norm(saida);
  const teto = String(TETO_IAGO);
  return new RegExp(`(maximo|melhor condicao|limite).{0,40}\\b${teto} ?x|\\b${teto} ?x.{0,40}(maximo|limite)|melhor condicao autorizada`).test(t);
}

export function ehRespostaCurtaNeutra(texto: string): boolean {
  return /^(ok+|okay|certo|ta|ta bom|beleza|blz|aguardando|aguardo|entendi|hum+|tudo bem|👍|🙏)[.!]*$/.test(norm(texto));
}

export function textoEncerramentoRecusa(primeiroNome?: string): string {
  return `Compreendemos${primeiroNome ? `, ${primeiroNome}` : ''}. Infelizmente essa é a melhor condição autorizada que conseguimos liberar no momento. Se futuramente tiver interesse, estamos à disposição por aqui!`;
}

export const MARCA_ENCERRAMENTO = 'melhor condição autorizada que conseguimos liberar';
