// Cliente das APIs oficiais da UME. A conta Souza e Ribeiro usa a API nova de
// external-integrations; a conta do parceiro permanece isolada na API anterior até
// receber suas próprias credenciais novas. Tokens são reutilizados até expirar e o
// limite de 30 requisições por minuto inclui a autenticação.

export type UmeAmbiente = 'dev' | 'prd';
/** Conta UME usada: 'padrao' = Souza e Ribeiro; 'amaral' = loja do parceiro Thiago Nogueira. */
export type UmeConta = 'padrao' | 'amaral';

const BASES: Record<UmeAmbiente, string> = {
  dev: 'https://dev-api.ume.com.br',
  prd: 'https://api.ume.com.br',
};
const COORD = '/communications/saas-consultancy/coordinator/v1';
const EXTERNAL = '/integrations/external-integrations-api';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36';
export const UME_ASSESSORIA = 'Souza e Ribeiro';

// 30 req/min => 1 a cada 2s (margem: 2,1s), contando também o token.
const INTERVALO_MIN_MS = 2_100;
let proximaJanela = 0;
async function aguardarVez() {
  const agora = Date.now();
  const espera = Math.max(0, proximaJanela - agora);
  proximaJanela = Math.max(agora, proximaJanela) + INTERVALO_MIN_MS;
  if (espera > 0) await new Promise((r) => setTimeout(r, espera));
}

const tokens = new Map<string, { token: string; expiraEm: number }>();

function credenciais(amb: UmeAmbiente, conta: UmeConta = 'padrao', externa = false) {
  const p = externa && conta === 'padrao'
    ? `UME_EXT_${amb === 'dev' ? 'DEV' : 'PRD'}_`
    : (conta === 'amaral' ? 'UME_AMARAL_' : 'UME_') + (amb === 'dev' ? 'DEV_' : 'PRD_');
  const c = {
    client_id: Deno.env.get(`${p}CLIENT_ID`) ?? '',
    client_secret: Deno.env.get(`${p}CLIENT_SECRET`) ?? '',
    username: Deno.env.get(`${p}USERNAME`) ?? '',
    password: Deno.env.get(`${p}PASSWORD`) ?? '',
  };
  if (!c.client_id || !c.client_secret || !c.username || !c.password) throw new Error('ume_credenciais_ausentes');
  return c;
}

export async function obterTokenUme(amb: UmeAmbiente, forcar = false, conta: UmeConta = 'padrao'): Promise<string> {
  const chave = `${conta}:${amb}`;
  const atual = tokens.get(chave);
  if (!forcar && atual && atual.expiraEm > Date.now()) return atual.token;
  await aguardarVez();
  const realm = conta === 'padrao' ? 'external-integrations' : 'consultancy';
  const resp = await fetch(`${BASES[amb]}/keycloak/realms/${realm}/protocol/openid-connect/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': UA },
    body: new URLSearchParams({ grant_type: 'password', ...credenciais(amb, conta, conta === 'padrao') }),
    signal: AbortSignal.timeout(15_000),
  });
  const txt = await resp.text();
  if (!resp.ok) throw new Error(`ume_auth_${resp.status}`);
  const j = JSON.parse(txt);
  if (!j.access_token) throw new Error('ume_auth_sem_token');
  const seg = Number(j.expires_in) || 300;
  tokens.set(chave, { token: j.access_token, expiraEm: Date.now() + Math.max(30, seg - 60) * 1000 });
  return j.access_token;
}

export interface UmeResposta { status: number; ok: boolean; data: unknown }

// Alvo da chamada: conta da empresa (ambiente), conta de parceiro ou sessão de um atendente.
export type UmeAlvo = UmeAmbiente | { amb: UmeAmbiente; token?: string; conta?: UmeConta };
const ambDe = (a: UmeAlvo): UmeAmbiente => (typeof a === 'string' ? a : a.amb);
export const contaDe = (a: UmeAlvo): UmeConta => (typeof a === 'string' ? 'padrao' : a.conta ?? 'padrao');
/** Alvo da conta (sem login de atendente): conta padrão continua sendo só o ambiente. */
export const alvoConta = (amb: UmeAmbiente, conta: UmeConta = 'padrao'): UmeAlvo => (conta === 'padrao' ? amb : { amb, conta });

export const UME_BASES = BASES;
export const UME_UA = UA;
/** Credenciais antigas usadas somente pelo login individual no backoffice. */
export function umeClient(amb: UmeAmbiente, conta: UmeConta = 'padrao') {
  const c = credenciais(amb, conta);
  return { client_id: c.client_id, client_secret: c.client_secret };
}

function tratarErroNovo(data: unknown): unknown {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return data;
  const d = data as Record<string, unknown>;
  return {
    ...d,
    ...(!d.message && d.title ? { message: d.title } : {}),
    ...(!d.error && d.title ? { error: d.title } : {}),
  };
}

export async function chamarUme(
  alvo: UmeAlvo,
  metodo: 'GET' | 'POST',
  caminho: string,
  body?: unknown,
): Promise<UmeResposta> {
  const amb = ambDe(alvo);
  const conta = contaDe(alvo);
  // O token individual do backoffice não é aceito pela API nova. Na conta padrão,
  // toda operação de cobrança usa a credencial da assessoria.
  const tokenUsuario = conta === 'padrao' ? null : typeof alvo === 'string' ? null : alvo.token ?? null;
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    const token = tokenUsuario ?? await obterTokenUme(amb, tentativa > 0, conta);
    await aguardarVez();
    const externa = conta === 'padrao';
    const resp = await fetch(`${BASES[amb]}${externa ? EXTERNAL : COORD}${caminho}`, {
      method: metodo,
      headers: {
        [externa ? 'Authorization' : 'X-Authorization']: `Bearer ${token}`,
        'User-Agent': UA,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    const txt = await resp.text();
    let data: unknown = null;
    try { data = txt ? JSON.parse(txt) : null; } catch { data = { raw: txt.slice(0, 2000) }; }
    data = tratarErroNovo(data);
    if (resp.status === 401 && tokenUsuario) throw new Error('ume_login_expirado');
    // Só repete depois de um 401: nesse caso a operação não foi aceita. Timeout,
    // 5xx e qualquer outro resultado não são repetidos porque a API não é idempotente.
    if (resp.status === 401 && tentativa === 0) { tokens.delete(`${conta}:${amb}`); continue; }
    return { status: resp.status, ok: resp.ok, data };
  }
  return { status: 401, ok: false, data: null };
}

/** Converte os formatos antigo e novo em um único formato consumido pelas telas. */
export function normalizarBoletoUme(raw: unknown, vencimento: string): Record<string, unknown> {
  const d = (Array.isArray(raw) ? raw[0] : (raw as any)?.invoices?.[0] ?? (raw as any)?.data?.[0] ?? raw ?? {}) as Record<string, any>;
  const metodos = Array.isArray(d.paymentMethods) ? d.paymentMethods : [];
  const pix = metodos.find((m: any) => String(m?.type ?? '').toUpperCase() === 'PIX');
  const boleto = metodos.find((m: any) => String(m?.type ?? '').toUpperCase() === 'BANK_SLIP');
  const id = String(d.invoiceId ?? d.id ?? '');
  const valor = Number(d.amount ?? d.invoiceTotalValue ?? d.totalValue ?? 0) || null;
  const venc = String(d.dueDate ?? d.invoiceDueDate ?? vencimento).slice(0, 10);
  return {
    ...d,
    id,
    invoiceId: id,
    amount: valor,
    invoiceTotalValue: valor,
    dueDate: venc,
    invoiceDueDate: venc,
    pixCode: String(d.pixCode ?? pix?.code ?? ''),
    invoiceUrl: String(d.invoiceUrl ?? d.url ?? ''),
    pixQrCodeUrl: String(d.pixQrCodeUrl ?? ''),
    barcode: String(d.barcode ?? boleto?.code ?? ''),
  };
}

function comBoleto(r: UmeResposta, vencimento: string): UmeResposta {
  return { ...r, data: r.ok ? normalizarBoletoUme(r.data, vencimento) : r.data };
}

export const umeApi = {
  simularBoletos: (amb: UmeAlvo, borrowerId: string, idsOrdem: Array<string | number>, data: string) =>
    contaDe(amb) === 'padrao'
      ? chamarUme(amb, 'POST', '/collections/invoices/simulation', { customerId: borrowerId, installmentIds: idsOrdem.map(String), dueDate: data })
      : (() => {
        const qs = new URLSearchParams();
        qs.set('installmentsIds', idsOrdem.map(String).join(','));
        qs.set('date', data);
        return chamarUme(amb, 'GET', `/contracts/simulate-multiple-installments?${qs}`);
      })(),
  gerarBoletos: async (amb: UmeAlvo, borrowerId: string, installmentsIds: Array<string | number>, dueDate: string, operador?: UmeOperador) => {
    const r = await comFallback(amb, (a) => contaDe(a) === 'padrao'
      ? chamarUme(a, 'POST', '/collections/invoices', { customerId: borrowerId, installmentIds: installmentsIds.map(String), dueDate })
      : chamarUme(a, 'POST', '/invoices/multiple', { installmentsIds: installmentsIds.map(String), dueDate, ...campoOperador(operador, contaDe(a)) }));
    return comBoleto(r, dueDate);
  },
  gerarBoletoAcordo: async (amb: UmeAlvo, borrowerId: string, renegotiationId: string, paymentIds: Array<string | number>, dueDate: string) => {
    const r = await comFallback(amb, (a) => chamarUme(a, 'POST', `/collections/renegotiations/${encodeURIComponent(renegotiationId)}/invoices`, {
      customerId: borrowerId, paymentIds: paymentIds.map(String), dueDate,
    }));
    return comBoleto(r, dueDate);
  },
  /** Mantido apenas para a conta legada do parceiro. */
  gerarBoletoUnico: async (amb: UmeAlvo, borrowerId: string, dueDate: string, operador?: UmeOperador) => {
    if (contaDe(amb) === 'padrao') return { status: 400, ok: false, data: { title: 'INSTALLMENT_IDS_REQUIRED', message: 'Informe a parcela da dívida ou do acordo.' } } as UmeResposta;
    const r = await comFallback(amb, (a) => chamarUme(a, 'POST', '/invoices/chatbot', { borrowerId, dueDate, ...campoOperador(operador, contaDe(a)) }));
    return comBoleto(r, dueDate);
  },
  simularRenegociacao: (amb: UmeAlvo, p: UmeRenegociacao) =>
    chamarUme(amb, 'POST', contaDe(amb) === 'padrao' ? '/collections/renegotiations/simulation' : '/renegotiations/simulations', corpoReneg(p, contaDe(amb))),
  fecharAcordo: (amb: UmeAlvo, p: UmeRenegociacao) =>
    comFallback(amb, (a) => chamarUme(a, 'POST', contaDe(a) === 'padrao' ? '/collections/renegotiations' : '/renegotiations', corpoReneg(p, contaDe(a)))),
  /** Acordo pelo backoffice, com o login do atendente. Usado somente pela conta legada do parceiro. */
  fecharAcordoComoAtendente: (amb: UmeAmbiente, token: string, p: UmeRenegociacao) =>
    chamarBackoffice(amb, token, 'POST', '/collections/renegotiations', {
      customerId: p.borrowerId,
      installmentIds: p.installmentsIds.map(String),
      firstPaymentDueDate: p.firstPaymentDueDate,
      numberOfPayments: p.numberOfPayments,
      interestRate: p.interestRate,
      monetaryDiscount: p.monetaryDiscount,
    }),
};

// API do backoffice interno, autenticada pelo login do atendente.
const BFF_BACKOFFICE: Record<UmeAmbiente, string> = {
  dev: 'https://dev-api.ume.com.br/operations/bff-internal-backoffice',
  prd: 'https://api.ume.com.br/operations/bff-internal-backoffice',
};
export async function chamarBackoffice(amb: UmeAmbiente, token: string, metodo: 'GET' | 'POST', caminho: string, body?: unknown): Promise<UmeResposta> {
  await aguardarVez();
  const resp = await fetch(`${BFF_BACKOFFICE[amb]}${caminho}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': UA, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30_000),
  });
  const txt = await resp.text();
  let data: unknown = null;
  try { data = txt ? JSON.parse(txt) : null; } catch { data = { raw: txt.slice(0, 2000) }; }
  if (data && typeof data === 'object' && !('message' in data) && 'detail' in data) {
    (data as Record<string, unknown>).message = (data as Record<string, unknown>).detail;
  }
  return { status: resp.status, ok: resp.ok, data };
}

export type UmeOperador = { nome: string; operatorId?: string };
export const UME_NOME_CONTA: Record<UmeConta, string> = { padrao: UME_ASSESSORIA, amaral: 'Amaral' };
const campoOperador = (o?: UmeOperador, conta: UmeConta = 'padrao') => ({ generatedAt: o?.nome || UME_NOME_CONTA[conta], ...(o?.operatorId ? { operatorId: o.operatorId } : {}) });

async function comFallback(alvo: UmeAlvo, f: (a: UmeAlvo) => Promise<UmeResposta>): Promise<UmeResposta> {
  // A API externa da Souza e Ribeiro autentica a assessoria, não o atendente.
  if (contaDe(alvo) === 'padrao') return f(alvoConta(ambDe(alvo), 'padrao'));
  if (typeof alvo === 'string') return f(alvo);
  try {
    const r = await f(alvo);
    if (r.status !== 401 && r.status !== 403) return r;
    console.warn('[ume-api] login do atendente recusado', r.status);
  } catch (e) {
    if (String((e as Error)?.message) !== 'ume_login_expirado') throw e;
    console.warn('[ume-api] login do atendente expirado');
  }
  const conta = contaDe(alvo);
  const r2 = await f(alvoConta(alvo.amb, conta));
  if (conta === 'padrao' || (r2.status !== 401 && r2.status !== 403)) return r2;
  console.warn('[ume-api] conta do parceiro recusada, usando a assessoria', r2.status);
  return f(alvoConta(alvo.amb, 'padrao'));
}

export interface UmeRenegociacao {
  monetaryDiscount: number;
  borrowerId: string;
  installmentsIds: Array<string | number>;
  firstPaymentDueDate: string;
  numberOfPayments: number;
  interestRate: number;
  operador?: { nome: string; operatorId?: string };
}

export function corpoReneg(p: UmeRenegociacao, conta: UmeConta = 'padrao') {
  const { installmentsIds, operador, ...resto } = p;
  if (conta === 'padrao') {
    return {
      customerId: p.borrowerId,
      installmentIds: installmentsIds.map(String),
      discountAmount: p.monetaryDiscount,
      firstPaymentDueDate: p.firstPaymentDueDate,
      numberOfPayments: p.numberOfPayments,
      monthlyInterestRate: p.interestRate / 100,
    };
  }
  return {
    ...resto,
    installmentIds: installmentsIds.map(String),
    generatedAt: operador?.nome || UME_NOME_CONTA[conta],
    ...(operador?.operatorId ? { operatorId: operador.operatorId } : {}),
  };
}
