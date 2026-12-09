// Sessão UME por atendente: login no backoffice com usuário/senha dele.
// A senha nunca é salva; guardamos só os tokens, acessíveis apenas pelo servidor.
import { UME_BASES, UME_UA, umeClient, type UmeAmbiente } from './ume-api.ts';

// deno-lint-ignore no-explicit-any
type Db = any;
// Login do atendente usa o mesmo acesso do site do backoffice (realm "analysts", cliente público "backoffice").
// Esse token só prova a identidade; a API de cobrança continua usando a conta da empresa.
// A UME bloqueou login por senha no realm "analysts" (09/12); tentamos primeiro o realm das
// assessorias ("consultancy", com o client da assessoria) e só depois o backoffice antigo.
const PORTAS = (amb: UmeAmbiente) => [
  { url: `${UME_BASES[amb]}/keycloak/realms/consultancy/protocol/openid-connect/token`, client: umeClient(amb) as Record<string, string> },
  { url: `${UME_BASES[amb]}/keycloak/realms/analysts/protocol/openid-connect/token`, client: { client_id: 'backoffice' } as Record<string, string> },
];

export interface SessaoUme { token: string; username: string; expiraEm: string }

async function pedirToken(amb: UmeAmbiente, extra: Record<string, string>) {
  let ultimo = { ok: false, status: 0, j: {} as Record<string, unknown> };
  let senhaRecusada = false, bloqueada = false;
  for (const p of PORTAS(amb)) {
    const resp = await fetch(p.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': UME_UA },
      body: new URLSearchParams({ ...p.client, ...extra }),
      signal: AbortSignal.timeout(15_000),
    });
    const txt = await resp.text();
    let j: Record<string, unknown> = {};
    try { j = JSON.parse(txt); } catch { /* ignore */ }
    if (resp.ok && j.access_token) return { ok: true, status: resp.status, j };
    // guarda o erro mais útil: senha errada vale mais que "porta bloqueada"
    if (String(j.error) === 'invalid_grant') senhaRecusada = true;
    if (/unauthorized_client|direct access/i.test(`${j.error} ${j.error_description}`)) bloqueada = true;
    if (!ultimo.status || String(j.error) === 'invalid_grant') ultimo = { ok: false, status: resp.status, j };
  }
  // consultancy recusou a senha e analysts está bloqueada: usuário provavelmente não existe na assessoria
  if (senhaRecusada && bloqueada) return { ok: false, status: 403, j: { error: 'usuario_nao_liberado_consultancy' } as Record<string, unknown> };
  return ultimo;
}

async function salvar(db: Db, userId: string, amb: UmeAmbiente, username: string, j: Record<string, unknown>) {
  const agora = Date.now();
  const acc = new Date(agora + Math.max(30, (Number(j.expires_in) || 300) - 30) * 1000).toISOString();
  const rex = Number(j.refresh_expires_in);
  const ref = j.refresh_token ? new Date(agora + Math.max(30, (rex > 0 ? rex : 1800) - 30) * 1000).toISOString() : null;
  await db.from('ume_sessoes_usuario').upsert({
    user_id: userId, ambiente: amb, ume_username: username,
    access_token: String(j.access_token), access_expira_em: acc,
    refresh_token: j.refresh_token ? String(j.refresh_token) : null, refresh_expira_em: ref,
    atualizado_em: new Date().toISOString(),
  });
  return { acc, ref };
}

export async function entrarUme(db: Db, userId: string, amb: UmeAmbiente, username: string, password: string) {
  const r = await pedirToken(amb, { grant_type: 'password', username, password });
  if (!r.ok || !r.j.access_token) {
    const motivo = String(r.j.error_description || r.j.error || `http_${r.status}`);
    return { ok: false as const, status: r.status, motivo };
  }
  const { acc, ref } = await salvar(db, userId, amb, username, r.j);
  return { ok: true as const, username, expiraEm: ref ?? acc };
}

export async function sairUme(db: Db, userId: string, amb: UmeAmbiente) {
  await db.from('ume_sessoes_usuario').delete().eq('user_id', userId).eq('ambiente', amb);
}

/** Sessão ativa do atendente (renova se preciso) ou null quando expirou. */
export async function sessaoUme(db: Db, userId: string, amb: UmeAmbiente): Promise<SessaoUme | null> {
  const { data: s } = await db.from('ume_sessoes_usuario').select('*').eq('user_id', userId).eq('ambiente', amb).maybeSingle();
  if (!s) return null;
  const agora = Date.now();
  if (new Date(s.access_expira_em).getTime() > agora) {
    return { token: s.access_token, username: s.ume_username, expiraEm: s.refresh_expira_em ?? s.access_expira_em };
  }
  if (s.refresh_token && s.refresh_expira_em && new Date(s.refresh_expira_em).getTime() > agora) {
    const r = await pedirToken(amb, { grant_type: 'refresh_token', refresh_token: s.refresh_token });
    if (r.ok && r.j.access_token) {
      const { acc, ref } = await salvar(db, userId, amb, s.ume_username, r.j);
      return { token: String(r.j.access_token), username: s.ume_username, expiraEm: ref ?? acc };
    }
  }
  await sairUme(db, userId, amb);
  return null;
}

/** Provisório: com o login individual desligado pelo admin, ações sem sessão usam a conta da empresa. */
export async function loginIndividualObrigatorio(db: Db): Promise<boolean> {
  const { data } = await db.from('ume_config_global').select('login_individual_obrigatorio').eq('id', true).maybeSingle();
  return data ? data.login_individual_obrigatorio === true : true;
}

export const MSG_LOGIN_UME = 'Faça login na UME (quadro "Login UME" da calculadora) para enviar.';

/** Nome e ID de operador gravados no token do backoffice (para registrar o acordo no nome do atendente). */
export function operadorDoToken(token: string, username: string): { nome: string; operatorId?: string } {
  try {
    const b = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const j = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b + '='.repeat((4 - b.length % 4) % 4)), (c) => c.charCodeAt(0))));
    const id = j['operator-id'] ?? j.operatorId ?? j.operator_id;
    const nome = String(j.name || j.preferred_username || username);
    return { nome, ...(id != null && id !== '' ? { operatorId: String(id) } : {}) };
  } catch { return { nome: username }; }
}
