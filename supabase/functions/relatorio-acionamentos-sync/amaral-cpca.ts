export type MarcacaoAcordo = { contato_id: string; created_at: string };

/** One active qualification per conversation; BRT day is already filtered by the caller. */
export function resumoCpcaAmaral(marcacoes: MarcacaoAcordo[]) {
  const vistos = new Set<string>();
  const porHora: Record<string, number> = {};
  for (const m of marcacoes) {
    if (vistos.has(m.contato_id)) continue;
    const data = new Date(m.created_at);
    if (!Number.isFinite(data.getTime())) continue;
    vistos.add(m.contato_id);
    const hora = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' }).format(data));
    const faixa = `${hora}h-${hora + 1}h`;
    porHora[faixa] = (porHora[faixa] ?? 0) + 1;
  }
  return { total: vistos.size, porHora };
}