// Resolve qual cobrança a API nova deve emitir: parcela de acordo quando houver
// identificadores da renegociação; caso contrário, parcela original do SFTP.
import { umeApi, type UmeAlvo, type UmeResposta } from './ume-api.ts';

// deno-lint-ignore no-explicit-any
type Db = any;

export const digitos = (v: unknown) => String(v ?? '').replace(/\D/g, '');
export const cpfComMascara = (cpf: string) => cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');

export function vencimentoParaCobranca(escolhido: string | undefined, dataParcela: unknown, hoje: string): string {
  if (escolhido) return escolhido;
  const original = String(dataParcela ?? '').slice(0, 10);
  return original && original >= hoje ? original : hoje;
}

export function pagamentoRenegociacao(data: unknown, numero = 1): Record<string, unknown> | null {
  const payments = (data as any)?.payments;
  if (!Array.isArray(payments)) return null;
  const exato = payments.find((p: any) => Number(p?.number) === numero && p?.paymentId != null);
  if (exato) return exato;
  return numero === 1 ? payments.find((p: any) => p?.paymentId != null && !p?.isDownPayment) ?? null : null;
}

function falha(status: number, title: string, message: string): UmeResposta {
  return { status, ok: false, data: { origem: 'sistema', title, message, detail: message } };
}

export async function gerarBoletoCpf(db: Db, alvo: UmeAlvo, p: {
  cpf: string;
  borrowerId: string;
  vencimento: string;
  acordoId?: string;
  numeroParcela?: number;
  renegotiationId?: string;
  paymentIds?: Array<string | number>;
  installmentIds?: Array<string | number>;
}): Promise<UmeResposta> {
  if (p.renegotiationId || p.paymentIds?.length) {
    if (!p.renegotiationId || !p.paymentIds?.length) return falha(400, 'RENEGOTIATION_PAYMENT_REQUIRED', 'Identificadores do acordo incompletos.');
    return umeApi.gerarBoletoAcordo(alvo, p.borrowerId, p.renegotiationId, p.paymentIds, p.vencimento);
  }

  const cpf = digitos(p.cpf);
  const filtroCpf = [cpf, cpfComMascara(cpf)];
  let qAcordo = db.from('acordos').select('id, ume_renegotiation_id').in('cliente_cpf', filtroCpf);
  if (p.acordoId) qAcordo = qAcordo.eq('id', p.acordoId);
  else qAcordo = qAcordo.eq('status', 'ativo').order('criado_em', { ascending: false }).limit(1);
  const { data: encontrados, error: erroAcordo } = await qAcordo;
  if (erroAcordo) return falha(500, 'AGREEMENT_LOOKUP_FAILED', 'Não foi possível localizar o acordo.');
  const acordo = encontrados?.[0];
  if (p.acordoId && !acordo) return falha(404, 'RENEGOTIATION_NOT_FOUND', 'Acordo não encontrado para este CPF.');

  if (acordo) {
    if (!acordo.ume_renegotiation_id) {
      return falha(422, 'RENEGOTIATION_ID_MISSING', 'Este acordo antigo não tem o código exigido pela nova API da UME. Emita a segunda via no backoffice.');
    }
    let qPag = db.from('pagamentos').select('id, numero_parcela, status, ume_payment_id').eq('acordo_id', acordo.id);
    if (p.numeroParcela != null) qPag = qPag.eq('numero_parcela', p.numeroParcela);
    else qPag = qPag.neq('status', 'pago').order('numero_parcela', { ascending: true }).limit(1);
    const { data: pagamentos, error: erroPagamento } = await qPag;
    if (erroPagamento) return falha(500, 'PAYMENT_LOOKUP_FAILED', 'Não foi possível localizar a parcela do acordo.');
    const pagamento = pagamentos?.[0];
    if (!pagamento) return falha(404, 'RENEGOTIATION_PAYMENT_NOT_FOUND', 'Parcela do acordo não encontrada ou já paga.');
    if (!pagamento.ume_payment_id) {
      return falha(422, 'PAYMENT_ID_MISSING', 'Esta parcela não tem o código exigido pela nova API da UME. Emita a segunda via no backoffice.');
    }
    return umeApi.gerarBoletoAcordo(alvo, p.borrowerId, String(acordo.ume_renegotiation_id), [String(pagamento.ume_payment_id)], p.vencimento);
  }

  let ids = p.installmentIds?.map(String).filter(Boolean) ?? [];
  if (!ids.length) {
    const { data: parcela, error } = await db.from('ume_carteira_parcelas').select('installment_id').eq('cpf', cpf)
      .order('data_lote', { ascending: false }).order('vencimento', { ascending: true }).limit(1).maybeSingle();
    if (error) return falha(500, 'INSTALLMENT_LOOKUP_FAILED', 'Não foi possível localizar a parcela original.');
    ids = parcela?.installment_id ? [String(parcela.installment_id)] : [];
  }
  if (!ids.length) return falha(404, 'INSTALLMENT_NOT_FOUND', 'O cadastro foi localizado, mas não há códigos de parcelas na carteira SFTP para emitir o boleto ou PIX. Nenhuma emissão foi solicitada à UME. Confira as parcelas no backoffice UME.');
  return umeApi.gerarBoletos(alvo, p.borrowerId, ids, p.vencimento);
}
