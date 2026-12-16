// Confirmação de acordos ODRES CRED do portal pelo número próprio 62 98181-0202 (UAZAPI).
// 50% dos acordos (por CPF, estável) saem por ele; se o número estiver offline ou falhar,
// quem chama cai na confirmação oficial Meta, para o cliente nunca ficar sem resposta.
export const ODRES_0202_SUFIXO = '81810202';

/** Divide 50/50 de forma estável pelo CPF (o mesmo cliente sempre cai no mesmo lado). */
/** Sábado ou domingo no horário de Brasília (UTC-3, sem horário de verão). */
export function ehFimDeSemanaBRT(agora: Date = new Date()): boolean {
  const dia = new Date(agora.getTime() - 3 * 3600_000).getUTCDay();
  return dia === 0 || dia === 6;
}

/** A partir das 17h (BRT) toda confirmação do portal sai pelo 0202. */
export function ehDepoisDas17BRT(agora: Date = new Date()): boolean {
  return new Date(agora.getTime() - 3 * 3600_000).getUTCHours() >= 17;
}

/** Fim de semana: 100% pelo 0202 (sem reserva Meta). Dias úteis: divisão 50/50 por CPF. */
export function usaOdres0202(cpf: string, agora: Date = new Date()): boolean {
  if (ehFimDeSemanaBRT(agora)) return true;
  const d = String(cpf || '').replace(/\D/g, '');
  let h = 0;
  for (const ch of d) h = (h * 31 + Number(ch)) % 1000003;
  return h % 2 === 0;
}

/** À vista (qualquer valor) ou parcela acima de R$ 300,00: confirmação só pelo 0202, sem reserva Meta. */
export function confirmacaoExclusiva0202(p: { parcelas: number; valorParcela: number }): boolean {
  return Number(p.parcelas) === 1 || Math.round(Number(p.valorParcela || 0) * 100) > 30000;
}

export function textoConfirmacaoOdres(p: { nome: string; parcelas: number; valorParcela: number; total: number; vencimento: string; pixCode?: string; invoiceUrl?: string }): string[] {
  const money = (v: number) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const br = (d: string) => String(d).slice(0, 10).split('-').reverse().join('/');
  const primeiro = String(p.nome || '').trim().split(/\s+/)[0] || 'Cliente';
  const nome = primeiro[0].toUpperCase() + primeiro.slice(1).toLowerCase();
  const negoc = p.parcelas === 1 ? `à vista ${money(p.total)}` : `${p.parcelas}x de ${money(p.valorParcela)} (total ${money(p.total)})`;
  const confirmacao = [
    `Olá, ${nome}! Seu acordo com a Odres Cred foi registrado com sucesso pelo portal. ✅`, '',
    `💰 Negociação: ${negoc}`, '', `📅 ${p.parcelas === 1 ? 'Vencimento' : '1º vencimento'}: ${br(p.vencimento)}`,
    ...(p.invoiceUrl ? [`📄 Boleto: ${p.invoiceUrl}`] : []),
    '', '✅ *Após o pagamento via PIX, seu telefone é desbloqueado em até 2h!*',
    '', 'Assim que pagar, me encaminhe o comprovante por aqui para agilizarmos a liberação.',
    '', '🌐 Acompanhe pelo portal: meusacordos.com.br/odrescred',
  ].join('\n');
  // PIX vai sozinho na 2ª mensagem para o cliente copiar com um toque.
  return p.pixCode ? [confirmacao, String(p.pixCode).trim()] : [confirmacao];
}

/** Envia pelo 0202 via UAZAPI. Retorna ok:false quando não há instância conectada ou o envio falha. */
export async function enviarPeloOdres0202(db: any, telefone: string, textos: string | string[]): Promise<{ ok: boolean; motivo: string }> {
  const { data: insts } = await db.from('user_whatsapp_instances').select('id, server_url, instance_token, telefone, ativo')
    .like('telefone', `%${ODRES_0202_SUFIXO}`).eq('ativo', true).limit(1);
  const inst = insts?.[0];
  if (!inst?.server_url || !inst?.instance_token) return { ok: false, motivo: 'odres_0202_nao_conectado' };
  const base = String(inst.server_url).replace(/\/+$/, '');
  const d = String(telefone).replace(/\D/g, '');
  const numero = d.length <= 11 ? `55${d}` : d;
  const lista = (Array.isArray(textos) ? textos : [textos]).filter(Boolean);
  const primeira = await enviarTexto0202(base, inst.instance_token, numero, lista[0]);
  if (!primeira.ok) return primeira;
  for (const t of lista.slice(1)) {
    // Intervalo aleatório 1–3s; falha aqui não reenvia a confirmação pela Meta (evita duplicar).
    await new Promise((r) => setTimeout(r, 1000 + Math.floor(Math.random() * 2000)));
    const r = await enviarTexto0202(base, inst.instance_token, numero, t);
    if (!r.ok) console.error('odres_0202 pix falhou', r.motivo);
  }
  return primeira;
}

async function enviarTexto0202(base: string, token: string, numero: string, texto: string): Promise<{ ok: boolean; motivo: string }> {
  const inst = { instance_token: token };
  for (const url of [`${base}/send/text`, `${base}/message/sendText`, `${base}/sendText`]) {
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 15000);
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', token: inst.instance_token }, body: JSON.stringify({ number: numero, text: texto }), signal: ctrl.signal });
      clearTimeout(t);
      const corpo = await r.text();
      if (r.status === 405 || r.status === 404) continue;
      let j: any = null; try { j = JSON.parse(corpo); } catch { /* */ }
      const erro = !r.ok || j?.error || j?.success === false || /disconnected|not connected/i.test(corpo);
      return erro ? { ok: false, motivo: `odres_0202_falhou:${r.status}:${corpo.slice(0, 120)}` } : { ok: true, motivo: 'odres_0202' };
    } catch (e) { return { ok: false, motivo: `odres_0202_erro:${String(e).slice(0, 120)}` }; }
  }
  return { ok: false, motivo: 'odres_0202_sem_endpoint' };
}
