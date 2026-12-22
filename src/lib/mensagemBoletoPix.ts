import { separarPix } from '@/lib/pixCode';
const moeda = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBR = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');
export function mensagemBoletoPix(dados: {
  nome: string; parcelas: number; valorParcela: number; ultimaParcela?: number; total: number;
  vencimento: string; vencimentos?: string[]; valorBoleto: number | null; pix: string; boletoUrl: string; linhaDigitavel?: string; empresa: string;
}): string {
  const primeiro = dados.nome.trim().split(/\s+/)[0];
  const condicao = dados.parcelas > 1 && dados.ultimaParcela != null && dados.ultimaParcela !== dados.valorParcela
    ? `${dados.parcelas - 1}x de ${moeda(dados.valorParcela)} + última de ${moeda(dados.ultimaParcela)}`
    : `${dados.parcelas}x de ${moeda(dados.valorParcela)}`;
  const proximosVencimentos = (dados.vencimentos ?? []).slice(1).map((vencimento, indice) =>
    `📅 *${indice + 2}º vencimento:* ${dataBR(vencimento)}`,
  );
  const portal = dados.empresa === 'odres_cred' ? 'https://meusacordos.com.br/odrescred' : 'https://meusacordos.com.br/ume';
  const texto = [
    `Olá${primeiro ? `, ${primeiro}` : ''}! Seu acordo foi registrado: *${condicao}* (total ${moeda(dados.total)}).`,
    '', `📅 *1º vencimento:* ${dataBR(dados.vencimento)}`,
    dados.valorBoleto != null ? `💰 *Valor deste boleto:* ${moeda(dados.valorBoleto)}` : null,
    ...(proximosVencimentos.length ? ['', 'Próximos vencimentos:', ...proximosVencimentos] : []),
    dados.boletoUrl ? `\n📄 *Boleto (PDF):*\n${dados.boletoUrl}` : dados.linhaDigitavel ? `\n📄 *Linha digitável do boleto:*\n${dados.linhaDigitavel}` : null,
    `\nVocê também pode acompanhar seu acordo pelo nosso portal de negociação: ${portal}`,
    '', 'Qualquer dúvida, estou à disposição!',
    dados.pix ? '\nO PIX copia e cola segue na próxima mensagem.' : null,
  ].filter(v => v !== null).join('\n');
  // The untouched EMV payload is last, on a line of its own, so the Inbox can separate it.
  return dados.pix ? `${texto}\n\n${dados.pix}` : texto;
}
export function partesMensagemPagamento(texto: string, assinatura: (s: string) => string): string[] {
  const { resto, pix } = separarPix(texto);
  return pix ? [...(resto ? [assinatura(resto)] : []), pix] : [assinatura(texto)];
}
/** Stops on the first failure. Explicit retry receives only the returned remainder. */
export async function enviarPartesSequenciais(partes: string[], enviar: (texto: string, indice: number) => Promise<void>) {
  for (let i = 0; i < partes.length; i++) {
    try { await enviar(partes[i], i); }
    catch (erro) { return { pendentes: partes.slice(i), enviados: i, erro }; }
  }
  return { pendentes: [] as string[], enviados: partes.length, erro: null as unknown };
}
