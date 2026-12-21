import { bloquearItemLembreteNovoMundo, BLOQUEIO_LEMBRETE_NOVO_MUNDO } from '../_shared/novo-mundo-lembrete.ts';
// Tick curto do envio massa Meta. Cada execução processa no máximo um item por
// campanha elegível e encerra; o pg_cron agenda o próximo tick sem manter uma
// função ociosa durante o delay configurado pelo usuário.
import { requireCaller } from '../_shared/auth-guard.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.88.0';
import { THIAGO_NOGUEIRA_USER_ID } from '../_shared/thiago-meta-override.ts';
import { esperaAteJanela } from '../_shared/metaJanelaEnvio.ts';
import { isDisplayNameOrQualityRestriction, isNovoMundo3144Connected } from '../_shared/novo-mundo-3144.ts';
import { telefoneMeta } from '../_shared/meta-destinatario.ts';
import { handlePickMetaInstance } from '../_shared/pick-meta-instance-handler.ts';
import { handleSendWhatsAppMeta } from '../_shared/send-whatsapp-meta-handler.ts';
import { remainingDelay, retryDelay } from '../_shared/meta-campaign-cadence.ts';
import { revalidarOfertaCampanha } from '../_shared/oferta-carteira.ts';


const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') || '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '',
);

async function jobEstaRodando(jobId: string) {
  const { data } = await supabase.from('envio_meta_job').select('status').eq('id', jobId).maybeSingle();
  return data?.status === 'rodando';
}

// Watchdog: item reservado ("processando") que ficou preso há mais de 5 minutos
// (função caiu no meio, bloqueio da Meta, timeout) volta para a fila. Se já
// esgotou as tentativas, vira erro para não segurar o ritmo da campanha.
const PRESO_MS = 5 * 60 * 1000;
async function destravarItensPresos(jobId: string) {
  try {
    const limite = new Date(Date.now() - PRESO_MS).toISOString();
    const { data: presos } = await supabase
      .from('envio_meta_job_item')
      .select('id, tentativas, erro')
      .eq('job_id', jobId)
      .eq('status', 'processando')
      .lt('updated_at', limite)
      .limit(50);
    if (!presos?.length) return;
    const paraErro = presos.filter((p: any) => Number(p.tentativas || 0) >= 3).map((p: any) => p.id);
    const paraFila = presos.filter((p: any) => Number(p.tentativas || 0) < 3).map((p: any) => p.id);
    if (paraFila.length) {
      await supabase.from('envio_meta_job_item')
        .update({ status: 'pendente', instancia_id: null, instancia_nome: null })
        .in('id', paraFila);
    }
    if (paraErro.length) {
      await supabase.from('envio_meta_job_item')
        .update({ status: 'erro', processado_em: new Date().toISOString() })
        .in('id', paraErro);
    }
    console.log(`[tick watchdog] job=${jobId} devolvidos=${paraFila.length} erro=${paraErro.length}`);
  } catch (e) {
    console.error('[tick watchdog]', String(e).slice(0, 200));
  }
}


type ItemResult =
  | { advanced: true; delayMs: number }
  | { advanced: false; waitMs?: number; done?: boolean; stop?: boolean; conflito?: boolean };

// Envios simultâneos por campanha no modo normal. Cada novo envio só COMEÇA
// após o intervalo configurado desde o início do anterior; até 3 podem estar
// aguardando a Meta ao mesmo tempo, então o tempo de confirmação de cada envio
// deixa de se somar ao intervalo. Mantido baixo para preservar a qualidade.
const ENVIOS_SIMULTANEOS = 3;

function delayUsuarioMs(job: any): number {
  // Intervalo mínimo de segurança (5–10s) para evitar rajadas que a Meta trata como spam.
  const lo = Math.max(5, Number(job?.min_seg) || 30);
  const hi = Math.max(lo, 10, Number(job?.max_seg) || 90);
  const sec = Math.floor(Math.random() * (hi - lo + 1)) + lo;
  return sec * 1000;
}

// Delay considerado "curto": abaixo disso não vale devolver ao agendador de 10s,
// pois o arredondamento distorce o ritmo pedido pelo usuário.
const DELAY_CURTO_MS = 25_000;
// Orçamento máximo de uma execução em laço (evita função longa demais).
// Rodadas curtas encadeadas: evita estourar o limite de processamento da função.
const ORCAMENTO_MS = 40_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Variação de templates: resolve o template aprovado na instância escolhida.
// REGRA DURA: se o item tem credor e a campanha tem variante desse credor, só
// pode sair o template daquele credor. Nunca cai no round-robin nem no fallback
// (isso fazia cliente UME receber o layout Novo Mundo).
function resolverTemplateId(job: any, instId: string, varianteIdx: number, credor?: string | null): string | null {
  const variantes = Array.isArray(job?.template_variantes) ? job.template_variantes : [];
  const cred = credor === 'ume' || credor === 'novo_mundo' || credor === 'odres_cred' ? credor : null;
  if (cred) {
    const porCredor = variantes.find((v: any) => v?.credor === cred);
    if (porCredor) {
      return porCredor?.template_id_by_instance?.[instId] || porCredor?.template_id || null;
    }
  }
  const n = variantes.length;
  if (n > 0) {
    const start = (((Number(varianteIdx) || 0) % n) + n) % n;
    for (let i = 0; i < n; i++) {
      const byInst = variantes[(start + i) % n]?.template_id_by_instance || {};
      if (byInst[instId]) return byInst[instId];
    }
  }
  return (job?.template_id_by_instance || {})[instId] || job?.template_id || null;
}

// Nome do template efetivamente usado (auditoria por destinatário).
function nomeTemplatePorId(job: any, tplId: string): string | null {
  const variantes = Array.isArray(job?.template_variantes) ? job.template_variantes : [];
  for (const v of variantes) {
    if (v?.template_id === tplId) return v?.nome_template ?? null;
    const byInst = v?.template_id_by_instance || {};
    if (Object.values(byInst).includes(tplId)) return v?.nome_template ?? null;
  }
  return job?.template_nome ?? null;
}




// Bloqueio TEMPORÁRIO (cota diária, freio de qualidade, quarentena, rate limit):
// a campanha não é encerrada — fica aguardando e o tick reavalia mais tarde.
function ehBloqueioTemporario(motivo: string): boolean {
  return /teto di[aá]rio|cota|quarentena|qualidade|freio|rate\s*limit|pausa/i.test(String(motivo || ''));
}

function esperaRateLimitMs(motivo: string): number {
  return retryDelay({ error: motivo }, 60_000);
}

// Próxima reavaliação: 5 min à frente, mas nunca depois das 08:00 BRT do
// próximo dia útil (o dia BRT zera os contadores de cota).
const REAVALIACAO_MS = 5 * 60 * 1000;
function proximaReavaliacao(): string {
  const agora = Date.now();
  const emBreve = agora + REAVALIACAO_MS;
  const nowBrt = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const offsetMs = agora - nowBrt.getTime();
  const abertura = new Date(nowBrt);
  abertura.setHours(8, 0, 0, 0);
  // Se já passou das 08:00 hoje, a próxima abertura é amanhã (pulando domingo).
  if (nowBrt.getTime() >= abertura.getTime()) abertura.setDate(abertura.getDate() + 1);
  while (abertura.getDay() === 0) abertura.setDate(abertura.getDate() + 1);
  const aberturaUtc = abertura.getTime() + offsetMs;
  // Dentro da janela do dia: reavalia em 5min. Fora dela: espera a abertura.
  const hh = nowBrt.getHours() + nowBrt.getMinutes() / 60;
  const dentroJanela = nowBrt.getDay() !== 0 && hh >= 8 && hh < 20;
  const alvo = dentroJanela ? Math.min(emBreve, aberturaUtc) : aberturaUtc;
  return new Date(alvo).toISOString();
}

async function encerrarJobSemDisponibilidade(job: any, motivo: string) {
  // Cota/qualidade: mantém a campanha viva em espera explícita, sem loop de erro.
  if (ehBloqueioTemporario(motivo)) {
    const retoma = proximaReavaliacao();
    const { data: esperando } = await supabase.from('envio_meta_job').update({
      status_motivo: `AGUARDANDO_COTA:${retoma}:${motivo}`,
      atual_telefone: null,
      atual_instancia: null,
      proximo_em: retoma,
    }).eq('id', job.id).eq('status', 'rodando').select('id').maybeSingle();
    if (esperando) await notificarEsperaCota(job.id, motivo, retoma);
    return;
  }

  const { data: transitioned } = await supabase.from('envio_meta_job').update({
    status: 'erro',
    status_motivo: motivo,
    concluido_em: new Date().toISOString(),
    atual_telefone: null,
    atual_instancia: null,
    proximo_em: null,
  }).eq('id', job.id).eq('status', 'rodando').select('id').maybeSingle();
  if (transitioned) {
    await notificarConclusao(job.id, 'erro', motivo);
  }
}

// Aviso único por campanha/dia quando ela entra em espera por cota.
async function notificarEsperaCota(jobId: string, motivo: string, retomaIso: string) {
  try {
    const { data: job } = await supabase
      .from('envio_meta_job')
      .select('nome_campanha, template_nome, total, enviados, erros')
      .eq('id', jobId).maybeSingle();
    if (!job) return;
    const restantes = Math.max(0, (job.total || 0) - (job.enviados || 0) - (job.erros || 0));
    const retomaBrt = new Date(retomaIso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    const diaBrt = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
    const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
    await notificarAdmin(supabase, {
      tipo: 'envio_meta_aguardando_cota',
      mensagem:
        `⏳ *Campanha aguardando cota*\n\n` +
        `Campanha: ${job.nome_campanha || job.template_nome || 'sem nome'}\n` +
        `Enviados: ${job.enviados || 0}/${job.total || 0} — restam ${restantes}\n` +
        `Motivo: ${motivo}\n\n` +
        `Ela retoma automaticamente em ${retomaBrt}. Nenhuma ação necessária.`,
      chaveIdempotencia: `envio_meta_cota_${jobId}_${diaBrt}`,
      umaVezPorChave: true,
    });
  } catch (e) {
    console.error('[tick] notificarEsperaCota falhou:', String(e).slice(0, 300));
  }
}



async function notificarConclusao(jobId: string, statusFinal: 'concluido' | 'erro', motivo?: string) {
  try {
    const { data: job } = await supabase
      .from('envio_meta_job')
      .select('*')
      .eq('id', jobId)
      .maybeSingle();
    if (!job) return;

    const { count: semWaCount } = await supabase
      .from('envio_meta_job_item')
      .select('id', { count: 'exact', head: true })
      .eq('job_id', jobId)
      .eq('status', 'sem_whatsapp');

    // Instâncias que ficaram restritas durante o job
    const { data: restritas } = await supabase
      .from('meta_whatsapp_instances')
      .select('nome, display_phone, pausa_automatica_motivo, pausa_automatica_ate')
      .in('id', job.instancia_ids || [])
      .eq('estado_pool', 'restrita')
      .gte('pausa_automatica_ate', job.iniciado_em);

    const total = job.total || 0;
    const enviados = job.enviados || 0;
    const erros = job.erros || 0;
    const semWa = semWaCount || 0;
    const template = job.template_nome || '—';
    const inicio = new Date(job.iniciado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    const fim = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

    const cabec = statusFinal === 'concluido'
      ? '✅ *Envio Meta concluído*'
      : `⚠️ *Envio Meta encerrado*${motivo ? ` — ${motivo}` : ''}`;

    let msg = `${cabec}\n\n` +
      `📄 Template: *${template}*\n` +
      `📊 Total: ${total}\n` +
      `✅ Enviados: ${enviados}\n` +
      `❌ Falharam: ${erros}\n` +
      (semWa > 0 ? `🚫 Sem WhatsApp: ${semWa}\n` : '') +
      `🕐 Início: ${inicio}\n` +
      `🕐 Fim: ${fim}\n\n`;

    if (restritas && restritas.length > 0) {
      msg += `🚫 *Instâncias restringidas durante o envio:*\n`;
      for (const r of restritas as any[]) {
        const label = r.nome || r.display_phone || 'instância';
        const fone = r.display_phone && r.nome ? ` (${r.display_phone})` : '';
        msg += `• ${label}${fone} — ${r.pausa_automatica_motivo || 'restrição Meta'}\n`;
      }
    } else {
      msg += `✅ Nenhuma instância restringida.`;
    }

    // Instâncias auto-ignoradas por falhas consecutivas neste job
    const bloqRun: string[] = Array.isArray(job.instancias_bloqueadas_run) ? job.instancias_bloqueadas_run : [];
    if (bloqRun.length > 0) {
      const { data: autoIgn } = await supabase
        .from('meta_whatsapp_instances')
        .select('id, nome, display_phone')
        .in('id', bloqRun);
      msg += `\n⚠️ *Instâncias auto-ignoradas por falhas consecutivas:*\n`;
      for (const r of (autoIgn || []) as any[]) {
        const label = r.nome || r.display_phone || 'instância';
        const fone = r.display_phone && r.nome ? ` (${r.display_phone})` : '';
        msg += `• ${label}${fone}\n`;
      }
    }

    // Campanha cancelada/pausada pelo usuário não gera aviso
    if (job.status === 'cancelado' || job.status === 'pausado') return;

    const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
    await notificarAdmin(supabase, {
      tipo: 'envio_meta_concluido',
      mensagem: msg,
      // Uma única mensagem por campanha, independente do desfecho
      chaveIdempotencia: `envio_meta_job_fim_${jobId}`,
      umaVezPorChave: true,
    });
  } catch (e) {
    console.error('[tick] notificarConclusao falhou:', String(e).slice(0, 300));
  }
}


// Intervalo mínimo entre rodadas de checagem de saúde por job (persistido no
// próprio job para não repetir a cada nova execução da função).
const INTERVALO_CHECAGEM_SAUDE_MS = 5 * 60_000;

// Dispara a releitura de saúde na Meta SEM esperar resposta: o envio nunca fica
// parado esperando a Meta. A decisão usa a última leitura já gravada no banco.
function dispararChecagemSaude(ids: string[]) {
  for (const id of ids) {
    fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/check-meta-instance-health`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify({ instancia_id: id }),
    }).catch(() => null);
  }
}

function passouIntervalo(ts: string | null | undefined): boolean {
  const t = ts ? new Date(ts).getTime() : 0;
  return Date.now() - t > INTERVALO_CHECAGEM_SAUDE_MS;
}

// Tira do rodízio, no meio da campanha, qualquer número cuja qualidade tenha
// caído para YELLOW ou RED. Persiste em instancias_bloqueadas_run e avisa o admin.
// Números que JÁ estavam com qualidade baixa quando o usuário confirmou o aviso
// de risco (instancias_risco_aceito) não são retirados por esse motivo — a
// escolha foi consciente. Todos os demais saem sempre.
// Cache em memória da última avaliação de qualidade por job (TTL curto). Evita
// uma consulta ao banco por mensagem quando o delay configurado é de poucos
// segundos — a saída de YELLOW/RED continua acontecendo, só não a cada item.
const CACHE_QUALIDADE_MS = 120_000;
const cacheQualidade = new Map<string, number>();

async function removerInstanciasComQuedaQualidade(job: any, bloqueadasRun: string[]): Promise<string[]> {
  if (job.user_id === THIAGO_NOGUEIRA_USER_ID) return [...bloqueadasRun];
  const todas: string[] = Array.isArray(job.instancia_ids) ? job.instancia_ids : [];
  const riscoAceito: string[] = Array.isArray(job.instancias_risco_aceito) ? job.instancias_risco_aceito : [];
  const candidatas = todas.filter((id) => !bloqueadasRun.includes(id));
  if (candidatas.length === 0) return [...bloqueadasRun];

  const ultima = cacheQualidade.get(job.id) || 0;
  if (Date.now() - ultima < CACHE_QUALIDADE_MS) return [...bloqueadasRun];
  cacheQualidade.set(job.id, Date.now());




  try {
    // Atualiza a saúde das instâncias do job, no máximo a cada 5 min, sem bloquear.
    if (passouIntervalo(job.saude_checada_em)) {
      job.saude_checada_em = new Date().toISOString();
      await supabase.from('envio_meta_job')
        .update({ saude_checada_em: job.saude_checada_em })
        .eq('id', job.id);
      dispararChecagemSaude(candidatas);
    }




    const { data: insts } = await supabase
      .from('meta_whatsapp_instances')
      .select('id, nome, display_phone, saude_quality, saude_status')
      .in('id', candidatas);

    const ruins = (insts || []).filter((i: any) => {
      if (riscoAceito.includes(i.id)) return false;
      if (isNovoMundo3144Connected(i)) return false;
      const q = String(i.saude_quality || '').toUpperCase();
      return q === 'YELLOW' || q === 'RED';
    });

    if (ruins.length === 0) return [...bloqueadasRun];


    const novasBloqueadas = Array.from(new Set([...bloqueadasRun, ...ruins.map((i: any) => i.id)]));
    await supabase.from('envio_meta_job')
      .update({ instancias_bloqueadas_run: novasBloqueadas })
      .eq('id', job.id);
    job.instancias_bloqueadas_run = novasBloqueadas;

    try {
      const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
      for (const i of ruins as any[]) {
        const q = String(i.saude_quality || '').toUpperCase();
        const label = i.nome || i.display_phone || 'instância';
        const fone = i.display_phone && i.nome ? ` (${i.display_phone})` : '';
        await notificarAdmin(supabase, {
          tipo: 'envio_meta_qualidade_saiu',
          mensagem: `⚠️ *Número retirado da campanha*\n\n📱 ${label}${fone}\n📉 Qualidade caiu para *${q}*\n📄 Template: ${job.template_nome || '—'}\n\nO envio continua nas demais instâncias.`,
          chaveIdempotencia: `envio_meta_qualidade_${job.id}_${i.id}`,
          umaVezPorChave: true,
        });
      }
    } catch (e) {
      console.error('[tick] aviso de queda de qualidade falhou:', String(e).slice(0, 200));
    }

    return novasBloqueadas;
  } catch (e) {
    console.error('[tick] removerInstanciasComQuedaQualidade falhou:', String(e).slice(0, 300));
    return [...bloqueadasRun];
  }
}


// Motivos de saída TEMPORÁRIOS: conta/BM travada, pendência de pagamento,
// limite momentâneo, rate limit. Nesses casos a instância pode voltar ao
// rodízio assim que a Meta confirmar que está liberada e GREEN.
function motivoTemporario(motivo: string): boolean {
  const s = String(motivo || '').toLowerCase();
  if (!s) return false;
  return (
    s.includes('business account') ||
    s.includes('locked') ||
    s.includes('#131031') ||
    s.includes('#131042') ||
    s.includes('#131049') ||
    s.includes('#130429') ||
    s.includes('#368') ||
    s.includes('payment') ||
    s.includes('billing') ||
    s.includes('pagamento') ||
    s.includes('rate limit') ||
    s.includes('throughput') ||
    s.includes('temporar')
  );
}

// Recoloca no rodízio as instâncias que saíram por motivo temporário e que a
// Meta agora confirma disponíveis e GREEN. Retorna a lista de bloqueadas
// atualizada. YELLOW/RED e bloqueios reais continuam sempre fora.

async function reabilitarInstanciasRecuperadas(job: any, bloqueadasRun: string[]): Promise<string[]> {
  if (bloqueadasRun.length === 0) return bloqueadasRun;
  if (!passouIntervalo(job.reabilitacao_checada_em)) return bloqueadasRun;
  job.reabilitacao_checada_em = new Date().toISOString();
  await supabase.from('envio_meta_job')
    .update({ reabilitacao_checada_em: job.reabilitacao_checada_em })
    .eq('id', job.id);

  try {
    const falhas: Record<string, any> =
      (job.falhas_por_instancia_run && typeof job.falhas_por_instancia_run === 'object')
        ? { ...job.falhas_por_instancia_run } : {};

    // Sem motivo gravado (campanhas antigas) também entra na reavaliação:
    // a liberação só acontece se a Meta confirmar GREEN e disponível.
    const candidatas = bloqueadasRun.filter((id) => {
      const m = String(falhas[`mot:${id}`] || '').trim();
      return !m || motivoTemporario(m);
    });
    if (candidatas.length === 0) return bloqueadasRun;

    // Releitura na Meta em paralelo, sem esperar: usa o estado já persistido.
    dispararChecagemSaude(candidatas);


    const { data: insts } = await supabase
      .from('meta_whatsapp_instances')
      .select('id, nome, display_phone, saude_quality, saude_status, pausa_automatica_ate, pausa_automatica_motivo, estado_pool, ativo, pool_fora_manual')
      .in('id', candidatas);

    const riscoAceito: string[] = Array.isArray(job.instancias_risco_aceito) ? job.instancias_risco_aceito : [];
    const liberadas = (insts || []).filter((i: any) => {
      if (i.ativo === false) return false;
      if (i.pool_fora_manual === true && job.user_id !== THIAGO_NOGUEIRA_USER_ID) return false;
      const liberar3144 = isNovoMundo3144Connected(i) && isDisplayNameOrQualityRestriction(i.pausa_automatica_motivo);
      const q = String(i.saude_quality || '').toUpperCase();
      // Números aceitos com risco desde o início podem voltar sem estar GREEN.
      if (q !== 'GREEN' && !riscoAceito.includes(i.id) && job.user_id !== THIAGO_NOGUEIRA_USER_ID && !liberar3144) return false;


      const st = String(i.saude_status || '').toUpperCase();
      if (['BANNED', 'RESTRICTED', 'FLAGGED', 'DISABLED'].some((x) => st.includes(x)) && job.user_id !== THIAGO_NOGUEIRA_USER_ID) return false;
      if (String(i.estado_pool || '') !== 'ativo' && job.user_id !== THIAGO_NOGUEIRA_USER_ID && !liberar3144) return false;
      if (i.pausa_automatica_ate && new Date(i.pausa_automatica_ate).getTime() > Date.now() && job.user_id !== THIAGO_NOGUEIRA_USER_ID && !liberar3144) return false;
      return true;
    });
    if (liberadas.length === 0) return bloqueadasRun;

    const voltar = liberadas.map((i: any) => i.id);
    const novasBloqueadas = bloqueadasRun.filter((id) => !voltar.includes(id));
    for (const id of voltar) {
      delete falhas[`dlv:${id}`];
      delete falhas[id];
      delete falhas[`mot:${id}`];
    }

    await supabase.from('envio_meta_job').update({
      instancias_bloqueadas_run: novasBloqueadas,
      falhas_por_instancia_run: falhas,
    }).eq('id', job.id);
    job.instancias_bloqueadas_run = novasBloqueadas;
    job.falhas_por_instancia_run = falhas;

    try {
      const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
      for (const i of liberadas as any[]) {
        const label = i.nome || i.display_phone || 'instância';
        const fone = i.display_phone && i.nome ? ` (${i.display_phone})` : '';
        await notificarAdmin(supabase, {
          tipo: 'envio_meta_instancia_recolocada',
          mensagem:
            `✅ *Número recolocado na campanha*\n\n📱 ${label}${fone}\n` +
            `↩️ Havia saído por: ${String(falhas[`mot:${i.id}`] || 'bloqueio temporário da Meta')}\n` +
            `🟢 A Meta confirmou que está liberado e com qualidade GREEN\n` +
            `📄 Campanha: ${job.nome_campanha || job.template_nome || '—'}\n\nO envio volta a usar este número.`,
          chaveIdempotencia: `envio_meta_recolocada_${job.id}_${i.id}_${new Date().toISOString().slice(0, 13)}`,
          umaVezPorChave: true,
        });
      }
    } catch (e) {
      console.error('[tick] aviso de recolocação falhou:', String(e).slice(0, 200));
    }

    console.log('[tick] instâncias recolocadas no rodízio:', voltar.join(','));
    return novasBloqueadas;
  } catch (e) {
    console.error('[tick] reabilitarInstanciasRecuperadas falhou:', String(e).slice(0, 300));
    return bloqueadasRun;
  }
}



// ===== Validação de WhatsApp durante o envio =====
// Valida um lote de pendentes com TODAS as instâncias UAZAPI conectadas.
// Sem WhatsApp -> item marcado como 'sem_whatsapp' (não é enviado, não é erro).
// Erro de validação / nenhuma UAZAPI conectada -> segue o envio normalmente.
const VAL_LOTE = 100;

// Guarda de concorrência: uma validação por job de cada vez (a validação roda em
// segundo plano, sem travar a fila de envio).
const validandoJobs = new Set<string>();

function validarEmSegundoPlano(job: any) {
  if (validandoJobs.has(job.id)) return;
  validandoJobs.add(job.id);
  validarLotePendentes(job).finally(() => validandoJobs.delete(job.id));
}

async function validarLotePendentes(job: any): Promise<void> {
  try {
    const { data: itens } = await supabase
      .from('envio_meta_job_item')
      .select('id, telefone')
      .eq('job_id', job.id)
      .eq('status', 'pendente')
      .is('wa_validado', null)
      .order('ordem', { ascending: true })
      .limit(VAL_LOTE);
    if (!itens || itens.length === 0) return;

    const resp = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/uazapi-validar-numeros`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify({ numbers: itens.map((i: any) => i.telefone) }),
    });
    const data = await resp.json().catch(() => null);

    if (!data || data.sem_validadores) {
      console.log('[tick val] sem UAZAPI conectada — envio segue sem validação');
      const ids = itens.map((i: any) => i.id);
      await supabase.from('envio_meta_job_item').update({ wa_validado: 'erro' }).in('id', ids);
      return;
    }

    const invalidos = new Set((data.invalid || []).map((t: string) => telefoneMeta(t)).filter(Boolean));
    const validos = new Set((data.valid || []).map((t: string) => telefoneMeta(t)).filter(Boolean));

    const idsSem: string[] = [];
    const idsOk: string[] = [];
    const idsErro: string[] = [];
    for (const it of itens as any[]) {
      const k = telefoneMeta(it.telefone);
      if (k?.startsWith('55') && invalidos.has(k)) idsSem.push(it.id);
      else if (validos.has(k)) idsOk.push(it.id);
      else idsErro.push(it.id);
    }

    if (idsOk.length) await supabase.from('envio_meta_job_item').update({ wa_validado: 'sim' }).in('id', idsOk);
    if (idsErro.length) await supabase.from('envio_meta_job_item').update({ wa_validado: 'erro' }).in('id', idsErro);
    if (idsSem.length) {
      await supabase.from('envio_meta_job_item').update({
        wa_validado: 'nao',
        status: 'sem_whatsapp',
        erro: 'Número sem WhatsApp (validado na UAZAPI durante o envio)',
        processado_em: new Date().toISOString(),
      }).in('id', idsSem);
      const { data: cur } = await supabase.from('envio_meta_job').select('sem_whatsapp').eq('id', job.id).maybeSingle();
      await supabase.from('envio_meta_job')
        .update({ sem_whatsapp: (cur?.sem_whatsapp || 0) + idsSem.length })
        .eq('id', job.id);
      const telefonesSem = (itens as any[])
        .filter((it) => idsSem.includes(it.id))
        .map((it) => String(it.telefone || ''));
      const { error: registrarErro } = await supabase.rpc('registrar_sem_whatsapp_verificados', {
        _telefones: telefonesSem,
      });
      if (registrarErro) console.error('[tick val] falha ao registrar sem WhatsApp:', registrarErro.message);
    }
    console.log(`[tick val] job=${job.id} ok=${idsOk.length} sem=${idsSem.length} erro=${idsErro.length}`);
  } catch (e) {
    console.error('[tick val] falhou (envio segue):', String(e).slice(0, 300));
  }
}

async function processarItem(job: any, opts: { ignorarProximoEm?: boolean } = {}): Promise<ItemResult> {
  const startedAt = Date.now();

  // O status do job já vem do claim/renovação da trava — não repetir a consulta.
  if (!job || job.status !== 'rodando') return { advanced: false, stop: true };

  // No laço interno quem controla o relógio é a própria execução (já dormiu o
  // delay exato), então o proximo_em gravado no banco não deve barrar o envio.
  if (!opts.ignorarProximoEm) {
    const proxMs = job.proximo_em ? new Date(job.proximo_em).getTime() - Date.now() : 0;
    if (proxMs > 0) return { advanced: false, waitMs: proxMs };
  }


  const buscarPendente = async () => await supabase
    .from('envio_meta_job_item')
    .select('id, ordem, telefone, nome, cpf, atraso, saldo, vars, tentativas, variante_idx, credor, wa_validado')
    .eq('job_id', job.id)
    .eq('status', 'pendente')
    .order('ordem', { ascending: true })
    .limit(1)
    .maybeSingle();

  let { data: pend, error: pendErr } = await buscarPendente();
  if (pendErr) { console.error('[tick pendErr]', pendErr); return { advanced: false, waitMs: delayUsuarioMs(job) }; }

  if (pend && bloquearItemLembreteNovoMundo(job, pend)) {
    const { data: cancelado, error: erroCancelado } = await supabase.from('envio_meta_job_item').update({
      status: 'erro', erro: BLOQUEIO_LEMBRETE_NOVO_MUNDO, processado_em: new Date().toISOString(),
    }).eq('id', pend.id).eq('status', 'pendente').select('id').maybeSingle();
    if (erroCancelado) throw erroCancelado;
    if (cancelado) {
      const { error } = await supabase.rpc('envio_meta_job_bump', { _job_id: job.id, _enviados_inc: 0, _erros_inc: 1, _proximo_em: new Date(Date.now() + 1_000).toISOString() });
      if (error) throw error;
    }
    return { advanced: !!cancelado, delayMs: 1_000 };
  }

  const varsPendente = ((pend as any)?.vars && typeof (pend as any).vars === 'object') ? (pend as any).vars : {};
  const renovacaoAnualPendente = typeof varsPendente.certificado_instancia_id === 'string' && varsPendente.certificado_tipo_oferta === 'renovacao_anual';
  const horarioBrt = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  if (pend && renovacaoAnualPendente && horarioBrt.getHours() >= 16) {
    const motivo = 'Janela diária encerrada às 16h; contatos não enviados não serão reaproveitados amanhã';
    const { data: restantes } = await supabase.from('envio_meta_job_item')
      .select('id,vars').eq('job_id', job.id).eq('status', 'pendente').limit(1000);
    const itemIds = (restantes ?? []).map((item: any) => item.id);
    const reservaIds = (restantes ?? []).map((item: any) => item.vars?.certificado_envio_id).filter((id: unknown): id is string => typeof id === 'string');
    if (itemIds.length) {
      await supabase.from('envio_meta_job_item').update({ status: 'erro', erro: motivo, processado_em: new Date().toISOString() }).in('id', itemIds);
    }
    if (reservaIds.length) {
      await supabase.from('certificado_prospeccao_envios').update({ status: 'falha', erro: motivo, updated_at: new Date().toISOString() }).in('id', reservaIds).eq('status', 'reservado');
    }
    const { data: encerrado } = await supabase.from('envio_meta_job').update({
      status: 'erro', status_motivo: motivo, erros: Number(job.erros ?? 0) + itemIds.length,
      concluido_em: new Date().toISOString(), proximo_em: null, atual_telefone: null, atual_instancia: null,
    }).eq('id', job.id).eq('status', 'rodando').select('id').maybeSingle();
    if (encerrado) await notificarConclusao(job.id, 'erro', motivo);
    return { advanced: false, stop: true };
  }

  // Validação de WhatsApp durante o envio: roda em SEGUNDO PLANO para não
  // atrasar o ritmo configurado. Quem for marcado como sem WhatsApp sai da fila
  // de pendentes e não recebe mensagem.
  if (pend && job.validar_no_envio !== false && !(pend as any).wa_validado) {
    validarEmSegundoPlano(job);
  }



  if (!pend) {
    // Campanha recém-criada ainda gravando os contatos: outra rodada (de outra campanha ou do
    // agendador) pode chegar antes do fim da gravação. Não encerra enquanto faltarem itens.
    const criadoMs = new Date(job.created_at ?? 0).getTime();
    if (Number.isFinite(criadoMs) && Date.now() - criadoMs < 10 * 60_000) {
      const { count: nItens } = await supabase.from('envio_meta_job_item')
        .select('id', { count: 'exact', head: true }).eq('job_id', job.id);
      if ((nItens ?? 0) < Number(job.total ?? 0)) return { advanced: false, waitMs: 5_000 };
    }
    const { data: transitioned } = await supabase.from('envio_meta_job').update({
      status: 'concluido',
      concluido_em: new Date().toISOString(),
      atual_telefone: null,
      atual_instancia: null,
      proximo_em: null,
    }).eq('id', job.id).eq('status', 'rodando').select('id').maybeSingle();
    if (transitioned) {
      await notificarConclusao(job.id, 'concluido');
    }
    return { advanced: false, done: true };
  }



  // Remove instâncias auto-bloqueadas por falhas consecutivas neste job
  const bloqueadasBrutas: string[] = Array.isArray(job.instancias_bloqueadas_run) ? job.instancias_bloqueadas_run : [];
  // Recoloca no rodízio quem saiu por bloqueio TEMPORÁRIO da Meta e já está liberado
  const bloqueadasRun: string[] = await reabilitarInstanciasRecuperadas(job, bloqueadasBrutas);
  // Instâncias que já falharam para ESTE contato (não repetir o mesmo número no mesmo chip)
  const varsPend = varsPendente;
  const exclItem: string[] = Array.isArray(varsPend._inst_excluidas) ? varsPend._inst_excluidas : [];

  // ===== Saída automática por queda de qualidade (YELLOW/RED) durante o job =====
  // Vale mesmo com a chave global "Liberar YELLOW/RED": um número que piora
  // durante a campanha sai do rodízio imediatamente.
  const bloqueadasQualidade = await removerInstanciasComQuedaQualidade(job, bloqueadasRun);

  const instanciaCertificado = typeof varsPend.certificado_instancia_id === 'string' ? varsPend.certificado_instancia_id : null;
  const ehRenovacaoAnual = instanciaCertificado && varsPend.certificado_tipo_oferta === 'renovacao_anual';
  const instanciasPermitidas: string[] = instanciaCertificado ? [instanciaCertificado] : (job.instancia_ids || []);
  const instanciaIdsDisponiveis: string[] = instanciasPermitidas
    .filter((id: string) => !bloqueadasQualidade.includes(id) && !exclItem.includes(id));
  if (instanciaIdsDisponiveis.length === 0) {
    if (instanciaCertificado) {
      // Cada reserva do Certificado pertence a um único número. Uma recusa deste
      // número não deve encerrar as reservas dos outros números do mesmo job.
      const motivo = 'Instância reservada indisponível ou recusada pela Meta; nenhum envio confirmado';
      await supabase.from('envio_meta_job_item').update({
        status: 'erro', erro: motivo, processado_em: new Date().toISOString(),
      }).eq('id', pend.id).eq('status', 'pendente');
      if (typeof varsPend.certificado_envio_id === 'string') {
        await supabase.from('certificado_prospeccao_envios').update({
          status: 'falha', erro: motivo, updated_at: new Date().toISOString(),
        }).eq('id', varsPend.certificado_envio_id).eq('status', 'reservado');
      }
      await supabase.rpc('envio_meta_job_bump', {
        _job_id: job.id, _enviados_inc: 0, _erros_inc: 1,
        _proximo_em: new Date(Date.now() + 1_000).toISOString(),
      });
      return { advanced: true, delayMs: 1_000 };
    }
    // Se sobrou instância no job mas nenhuma serve para este contato, marca só o item como erro
    const restaNoJob = instanciasPermitidas.filter((id: string) => !bloqueadasQualidade.includes(id));
    if (restaNoJob.length > 0) {
      await supabase.from('envio_meta_job_item').update({
        status: 'erro',
        erro: 'Todas as instâncias disponíveis já falharam na entrega para este contato',
        processado_em: new Date().toISOString(),
      }).eq('id', pend.id);
      return { advanced: true, delayMs: 1_000 };
    }
    await encerrarJobSemDisponibilidade(job, 'Todas as instâncias selecionadas saíram do envio (falhas consecutivas ou qualidade YELLOW/RED)');
    return { advanced: false, stop: true };
  }

   const pickResp = await handlePickMetaInstance(new Request('http://internal/pick-meta-instance', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
    },
    body: JSON.stringify({
      instancia_ids: instanciaIdsDisponiveis,
      job_id: job.id,
      user_id: job.user_id,
      excluir_id: job.ultima_instancia_id || null,
      excluir_ids: exclItem,
      ignorar_pausa_qualidade: job.modo_rajada === true || job.permitir_qualidade_baixa === true,
      liberacao_total_parceiro: job.user_id === THIAGO_NOGUEIRA_USER_ID,
      contexto: 'campanha',
    }),


   })).then((r) => r.json()).catch((e) => ({ success: false, error: String(e) }));

  if (!pickResp?.success) {
    const blocked = pickResp?.blocked;
    if (blocked === 'domingo' || blocked === 'horario') {
      const waitMs = await esperaAteJanela(supabase);

      await supabase.from('envio_meta_job').update({
        proximo_em: new Date(Date.now() + waitMs).toISOString(),
        status_motivo: pickResp?.error || blocked,
      }).eq('id', job.id);
      return { advanced: false, waitMs };
    }
    if (blocked === 'sem_disponivel') {
      if (instanciaCertificado) {
        const motivo = pickResp?.error || 'Instância reservada indisponível; nenhum envio confirmado';
        await supabase.from('envio_meta_job_item').update({
          status: 'erro',
          erro: motivo,
          processado_em: new Date().toISOString(),
        }).eq('id', pend.id).eq('status', 'pendente');
        if (typeof varsPend.certificado_envio_id === 'string') {
          await supabase.from('certificado_prospeccao_envios').update({
            status: 'falha',
            erro: motivo,
            updated_at: new Date().toISOString(),
          }).eq('id', varsPend.certificado_envio_id).eq('status', 'reservado');
        }
        await supabase.rpc('envio_meta_job_bump', {
          _job_id: job.id,
          _enviados_inc: 0,
          _erros_inc: 1,
          _proximo_em: new Date(Date.now() + 1_000).toISOString(),
        });
        return { advanced: true, delayMs: 1_000 };
      }
      await encerrarJobSemDisponibilidade(job, pickResp?.error || 'Nenhuma instância disponível para envio');
      return { advanced: false, stop: true };
    }
    // erro transitório genérico → respeita delay do usuário
    const waitMs = /rate\s*limit|retry\s+after/i.test(String(pickResp?.error || '')) ? retryDelay(pickResp) : delayUsuarioMs(job);
    await supabase.from('envio_meta_job').update({
      proximo_em: new Date(Date.now() + waitMs).toISOString(),
      status_motivo: pickResp?.error || blocked || 'Não foi possível selecionar o próximo número',
    }).eq('id', job.id);
    return { advanced: false, waitMs };
  }

  const instId: string = pickResp.instancia_id;
  const instNome: string = pickResp.nome;

  const { data: reserved, error: reservErr } = await supabase
    .from('envio_meta_job_item')
    .update({ status: 'processando', instancia_id: instId, instancia_nome: instNome })
    .eq('id', pend.id)
    .eq('status', 'pendente')
    .select('id')
    .maybeSingle();
  if (reservErr || !reserved) return { advanced: false, waitMs: 1_000, conflito: true };

  if (!(await jobEstaRodando(job.id))) {
    await supabase.from('envio_meta_job_item')
      .update({ status: 'pendente', instancia_id: null, instancia_nome: null })
      .eq('id', pend.id)
      .eq('status', 'processando');
    return { advanced: false, stop: true };
  }

  await supabase.from('envio_meta_job').update({
    atual_telefone: pend.telefone,
    atual_instancia: instNome,
  }).eq('id', job.id);

  const tplId = resolverTemplateId(job, instId, Number((pend as any).variante_idx || 0), (pend as any).credor);
  if (!tplId) {
    // Sem template do credor da linha nesta instância: não enviar nada em vez de
    // usar o layout do credor errado.
    const msg = `Template do credor ${(pend as any).credor} não aprovado na instância ${instNome} — envio bloqueado para não usar o layout do outro credor.`;
    console.error('[tick] template do credor indisponível', pend.id, msg);
    await supabase.from('envio_meta_job_item')
      .update({ status: 'erro', erro: msg, processado_em: new Date().toISOString() })
      .eq('id', pend.id);
    await supabase.rpc('envio_meta_job_bump', {
      _job_id: job.id, _enviados_inc: 0, _erros_inc: 1,
      _proximo_em: new Date(Date.now() + 1_000).toISOString(),
    });
    return { advanced: true, delayMs: 1_000 };
  }
  await supabase.from('envio_meta_job_item')
    .update({ template_id_resolvido: tplId }).eq('id', pend.id);

  const ofertaValidada = revalidarOfertaCampanha(job, pend, nomeTemplatePorId(job, tplId));
  if (ofertaValidada.erro) {
    const { error } = await supabase.from('envio_meta_job_item').update({ status: 'erro', erro: ofertaValidada.erro, processado_em: new Date().toISOString() }).eq('id', pend.id).eq('status', 'processando');
    if (error) throw error;
    await supabase.rpc('envio_meta_job_bump', { _job_id: job.id, _enviados_inc: 0, _erros_inc: 1, _proximo_em: new Date(Date.now() + 1_000).toISOString() });
    return { advanced: true, delayMs: 1_000 };
  }
  if (JSON.stringify(ofertaValidada.vars) !== JSON.stringify(pend.vars || {})) {
    const { error } = await supabase.from('envio_meta_job_item').update({ vars: ofertaValidada.vars }).eq('id', pend.id).eq('status', 'processando');
    if (error) throw error;
    pend.vars = ofertaValidada.vars;
  }

  // Reserva custo estimado ANTES do envio. A atualização atômica impede duas
  // campanhas de ultrapassarem juntas o teto compartilhado de aquecimento.
  if (ehRenovacaoAnual) {
    const dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const { data: orc, error: orcError } = await supabase.from('meta_aquecimento_orcamento')
      .select('custo_utility,custo_marketing').eq('dia', dia).maybeSingle();
    const { data: templateCusto, error: tplError } = await supabase.from('meta_whatsapp_templates')
      .select('categoria').eq('id', tplId).maybeSingle();
    if (orcError || tplError || !templateCusto) {
      await supabase.from('envio_meta_job_item').update({ status: 'pendente', instancia_id: null, instancia_nome: null }).eq('id', pend.id).eq('status', 'processando');
      await supabase.from('envio_meta_job').update({ status: 'pausado', status_motivo: 'Orçamento indisponível; envio interrompido por segurança', proximo_em: null }).eq('id', job.id);
      return { advanced: false, stop: true };
    }
    const categoria = String(templateCusto.categoria ?? '').toUpperCase();
    const custo = categoria === 'MARKETING' ? Number(orc?.custo_marketing ?? 0.20) : Number(orc?.custo_utility ?? 0.04);
    const { data: reservado, error: reservaErro } = await supabase.rpc('certificado_reservar_orcamento_envio', { p_dia: dia, p_custo: custo });
    if (reservaErro || reservado !== true) {
      await supabase.from('envio_meta_job_item').update({ status: 'pendente', instancia_id: null, instancia_nome: null }).eq('id', pend.id).eq('status', 'processando');
      await supabase.from('envio_meta_job').update({ status: 'pausado', status_motivo: reservaErro ? 'Orçamento indisponível; envio interrompido por segurança' : 'Limite diário de R$ 120 atingido', proximo_em: null }).eq('id', job.id);
      return { advanced: false, stop: true };
    }
  }

  const cliente = {
    telefone: pend.telefone,
    nome: pend.nome,
    cpf: pend.cpf,
    atraso: pend.atraso,
    saldo: pend.saldo,
    vars: (pend as any).vars || {},
  };

  const MAX_TENTATIVAS_ITEM = 3;
  const tentativasAtual = Number((pend as any).tentativas || 0);

  let ok = false;
  let waIdOk: string | null = null;
  let erroMsg: string | null = null;
  let idsBloqueadosPorBm: string[] = [];
  try {
    const sendResp = await handleSendWhatsAppMeta(new Request('http://internal/send-whatsapp-meta', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify({ template_id: tplId, instancia_id: instId, cliente, user_id: job.user_id, folder_id: job.folder_id ?? null, atendente_nome: job.folder_id === '9267b296-24e6-425d-9f0e-0e4114c782d9' ? 'Clara Ribeiro de Souza' : undefined, credor: (pend as any).credor ?? job.credor ?? null, liberacao_total_parceiro: job.user_id === THIAGO_NOGUEIRA_USER_ID, ignorar_trava_diaria: job.permitir_reenvio_recente === true }),
    })).then((r) => r.json());

    if (sendResp?.tier_full || sendResp?.pool_blocked || sendResp?.pool_paused || sendResp?.bm_quota_blocked) {
      await supabase.from('envio_meta_job_item')
        .update({ status: 'pendente', instancia_id: null, instancia_nome: null })
        .eq('id', pend.id);
      const waitMs = delayUsuarioMs(job);
      await supabase.from('envio_meta_job').update({
        proximo_em: new Date(Date.now() + waitMs).toISOString(),
        status_motivo: sendResp?.error || 'instância indisponível',
      }).eq('id', job.id);
      return { advanced: false, waitMs };
    }
    if (sendResp?.blocked === 'domingo' || sendResp?.blocked === 'horario') {
      await supabase.from('envio_meta_job_item')
        .update({ status: 'pendente', instancia_id: null, instancia_nome: null })
        .eq('id', pend.id);
      const waitMs = await esperaAteJanela(supabase);
      await supabase.from('envio_meta_job').update({
        proximo_em: new Date(Date.now() + waitMs).toISOString(),
        status_motivo: sendResp.error,
      }).eq('id', job.id);
      return { advanced: false, waitMs };
    }
    if (sendResp?.success) {
      ok = true;
      waIdOk = sendResp?.waId || null;
    } else {
      erroMsg = sendResp?.rate_limited ? `Rate limit: retry after ${retryDelay(sendResp)}ms` : sendResp?.error || 'falha';
      idsBloqueadosPorBm = Array.isArray(sendResp?.bm_blocked_instance_ids)
        ? sendResp.bm_blocked_instance_ids.filter((id: unknown) => typeof id === 'string')
        : [];
    }
  } catch (e) {
    erroMsg = e instanceof Error ? e.message : String(e);
  }

  // Rate limit é uma espera temporária do serviço, não uma falha do número.
  // Mantém o contato pendente, preserva a instância no rodízio e retoma no
  // prazo informado pela própria Meta.
  if (!ok && /rate\s*limit|retry\s+after/i.test(String(erroMsg || ''))) {
    const waitMs = esperaRateLimitMs(String(erroMsg || ''));
    const retomaEm = new Date(Date.now() + waitMs).toISOString();
    await supabase.from('envio_meta_job_item').update({
      status: 'pendente',
      instancia_id: null,
      instancia_nome: null,
      erro: null,
    }).eq('id', pend.id);

    await supabase.from('envio_meta_job').update({
      proximo_em: retomaEm,
      status_motivo: `Aguardando liberação temporária do serviço até ${retomaEm}`,
    }).eq('id', job.id);
    return { advanced: false, waitMs };
  }

  // Só retira uma instância após repetição de falhas atribuíveis a ela.
  // Erro isolado de destinatário não pode interromper uma campanha saudável.
  const MAX_FALHAS_CONSECUTIVAS = 3;
  const falhasMap: Record<string, number> = (job.falhas_por_instancia_run && typeof job.falhas_por_instancia_run === 'object')
    ? { ...job.falhas_por_instancia_run } : {};
  const bloqueadasRunAtual: string[] = Array.isArray(job.instancias_bloqueadas_run)
    ? [...job.instancias_bloqueadas_run] : [];

  // #131053 (Media upload error) é falha da mídia do template, não da instância:
  // o contato volta pra fila mas a instância NÃO é bloqueada.
  const erroDeMidia = !ok && /#131053|media upload error/i.test(String(erroMsg || ''));
  const erroDoDestinatario = !ok && /#131026|#131051|message undeliverable|recipient|n[uú]mero inv[aá]lido|n[aã]o possui whatsapp|trava di[aá]ria/i.test(String(erroMsg || ''));

  if (ok || erroDeMidia || erroDoDestinatario) {
    if (ok && falhasMap[instId]) delete falhasMap[instId];
  } else {
    falhasMap[instId] = (falhasMap[instId] || 0) + 1;
    if (job.user_id !== THIAGO_NOGUEIRA_USER_ID && idsBloqueadosPorBm.length > 0) {
      for (const id of idsBloqueadosPorBm) {
        if (!(job.instancia_ids || []).includes(id)) continue;
        if (!bloqueadasRunAtual.includes(id)) bloqueadasRunAtual.push(id);
        (falhasMap as Record<string, number | string>)[`mot:${id}`] = 'Business Account locked (#131031) — número recusado pela Meta';
      }
    }
    if (job.user_id !== THIAGO_NOGUEIRA_USER_ID && falhasMap[instId] >= MAX_FALHAS_CONSECUTIVAS && !bloqueadasRunAtual.includes(instId)) {
      bloqueadasRunAtual.push(instId);
      delete falhasMap[instId];
    }
  }


  // Verifica se ainda restam instâncias disponíveis para tentar outra vez
  const restantesDisponiveis = (job.instancia_ids || []).filter((id: string) => !bloqueadasRunAtual.includes(id));

  // Guardrail: se nenhuma instância ainda conseguiu enviar (enviados===0)
  // e TODAS as instâncias já falharam ao menos uma vez, encerra o job.
  const todasInstancias: string[] = Array.isArray(job.instancia_ids) ? job.instancia_ids : [];
  const instanciasQueJaFalharam = new Set<string>([
    ...bloqueadasRunAtual,
    ...Object.keys(falhasMap),
  ]);
  const todasFalharamSemSucesso = !instanciaCertificado && job.user_id !== THIAGO_NOGUEIRA_USER_ID &&
    !ok &&
    (job.enviados || 0) === 0 &&
    todasInstancias.length > 0 &&
    todasInstancias.every((id) => instanciasQueJaFalharam.has(id));

  if (todasFalharamSemSucesso) {
    // Marca este item como erro definitivo e persiste contadores antes de encerrar
    await supabase.from('envio_meta_job_item').update({
      status: 'erro',
      erro: erroMsg,
      processado_em: new Date().toISOString(),
      tentativas: tentativasAtual + 1,
    }).eq('id', pend.id);
    await supabase.from('envio_meta_job').update({
      falhas_por_instancia_run: falhasMap,
      instancias_bloqueadas_run: bloqueadasRunAtual,
    }).eq('id', job.id);
    await encerrarJobSemDisponibilidade(
      job,
      'Nenhuma instância conseguiu enviar — todas falharam pelo menos uma vez sem nenhum sucesso',
    );
    return { advanced: false, stop: true };
  }

  // Retry por item: em QUALQUER falha, se ainda houver outra instância
  // disponível e não estourou o teto, devolve pra fila pra outra instância tentar
  const proximasTentativas = tentativasAtual + (ok ? 0 : 1);
  const podeReenfileirar = !instanciaCertificado && !ok && !erroDoDestinatario && proximasTentativas < MAX_TENTATIVAS_ITEM && restantesDisponiveis.length > 0;


  if (podeReenfileirar) {
    const varsAtual = ((pend as any).vars && typeof (pend as any).vars === 'object')
      ? { ...(pend as any).vars }
      : {};
    const exclAtual = Array.isArray(varsAtual._inst_excluidas) ? varsAtual._inst_excluidas : [];
    varsAtual._inst_excluidas = Array.from(new Set([
      ...exclAtual,
      instId,
      ...idsBloqueadosPorBm,
    ]));
    await supabase.from('envio_meta_job_item').update({
      status: 'pendente',
      instancia_id: null,
      instancia_nome: null,
      erro: erroMsg,
      tentativas: proximasTentativas,
      vars: varsAtual,
    }).eq('id', pend.id);
  } else {


    await supabase.from('envio_meta_job_item').update({
      status: ok ? 'enviado' : 'erro',
      erro: ok ? null : erroMsg,
      processado_em: new Date().toISOString(),
      tentativas: proximasTentativas,
      wa_message_id: ok ? waIdOk : (pend as any).wa_message_id ?? null,
      template_nome_enviado: ok ? nomeTemplatePorId(job, tplId) : null,
    }).eq('id', pend.id);


    // Higiene de base: número inválido/inexistente vai para supressão
    // (não faz sentido queimar qualidade tentando de novo).
    const erroLower = String(erroMsg || '').toLowerCase();
    const numeroInvalido = !ok && (
      erroLower.includes('não existe') ||
      erroLower.includes('nao existe') ||
      erroLower.includes('não possui whatsapp') ||
      erroLower.includes('invalid') ||
      erroLower.includes('131026') ||
      erroLower.includes('131051')
    );
    if (numeroInvalido) {
      const dig = String((pend as any).telefone || '').replace(/\D+/g, '');
      const sufixo = dig.length >= 8 ? dig.slice(-8) : dig;
      if (sufixo) {
        const semWhats = erroLower.includes('131026') || erroLower.includes('não possui whatsapp') ||
          erroLower.includes('nao possui whatsapp') || erroLower.includes('message undeliverable');
        if (semWhats) {
          // Sem WhatsApp confirmado pela Meta: entra na blacklist permanente (não sobrescreve bloqueios anteriores).
          const { error: regErr } = await supabase.rpc('registrar_sem_whatsapp_verificados', { _telefones: [dig] });
          if (regErr) console.error('[tick] falha ao registrar sem WhatsApp:', regErr.message);
        } else {
          await supabase.from('meta_destinatario_supressao').upsert({
            telefone_sufixo: sufixo,
            telefone: dig,
            motivo: `entrega impossível: ${String(erroMsg || '').slice(0, 160)}`,
            categoria: 'supressao',
            criado_em: new Date().toISOString(),
          }, { onConflict: 'telefone_sufixo', ignoreDuplicates: true });
        }
      }
    }
  }

  const certificadoEnvioId = typeof varsPend.certificado_envio_id === 'string' ? varsPend.certificado_envio_id : null;
  const certificadoLeadId = typeof varsPend.certificado_lead_id === 'string' ? varsPend.certificado_lead_id : null;
  if (certificadoEnvioId && !podeReenfileirar) {
    await supabase.from('certificado_prospeccao_envios').update({
      instancia_id: instId,
      status: ok ? 'enviado' : 'falha',
      wa_message_id: ok ? waIdOk : null,
      erro: ok ? null : erroMsg,
      enviado_em: ok ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    }).eq('id', certificadoEnvioId);
    if (ok && certificadoLeadId) {
      await supabase.from('certificado_leads').update({ situacao: 'enviado', updated_at: new Date().toISOString() }).eq('id', certificadoLeadId);
    }
  }


  const lo = Math.max(1, job.min_seg || 30);
  const hi = Math.max(lo, job.max_seg || 90);
  const delaySec = Math.floor(Math.random() * (hi - lo + 1)) + lo;
  // Nada foi entregue a este contato quando ele volta pra fila: a nova tentativa
  // em outra instância não precisa gastar o delay cheio configurado.
  const delayMs = podeReenfileirar
    ? Math.min(delaySec * 1000, 1_000 + Math.floor(Math.random() * 1_000))
    : delaySec * 1000;

  const proximoEm = new Date(Date.now() + remainingDelay(startedAt, delayMs, Date.now())).toISOString();

  // Persiste os contadores/bloqueios de instâncias no job
  const updateJob: Record<string, unknown> = {
    falhas_por_instancia_run: falhasMap,
    instancias_bloqueadas_run: bloqueadasRunAtual,
  };
  if (ok) updateJob.ultima_instancia_id = instId;
  await supabase.from('envio_meta_job').update(updateJob).eq('id', job.id);

  // Se todas as instâncias foram bloqueadas → encerra o job
  if (!instanciaCertificado && job.user_id !== THIAGO_NOGUEIRA_USER_ID && restantesDisponiveis.length === 0 && bloqueadasRunAtual.length > 0) {
    await encerrarJobSemDisponibilidade(job, 'Todas as instâncias selecionadas foram ignoradas por falhas consecutivas');
    return { advanced: false, stop: true };
  }

  const contarErro = !ok && !podeReenfileirar;
  const { error: rpcErr } = await supabase.rpc('envio_meta_job_bump', {
    _job_id: job.id,
    _enviados_inc: ok ? 1 : 0,
    _erros_inc: contarErro ? 1 : 0,
    _proximo_em: proximoEm,
  });
  if (rpcErr) {
    await supabase.from('envio_meta_job').update({
      enviados: (job.enviados || 0) + (ok ? 1 : 0),
      erros: (job.erros || 0) + (contarErro ? 1 : 0),
      proximo_em: proximoEm,
      status_motivo: null,
    }).eq('id', job.id);
  }

  return { advanced: true, delayMs };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  const __caller = await requireCaller(req, { scheduler: true, user: 'admin' });
  if (__caller instanceof Response) return __caller;
  try {
    let body: any = {};
    try { body = await req.json(); } catch {}
    const jobId: string | undefined = body?.job_id;
    let processadosTotal = 0;
    let claimedTotal = 0;
    const continuarJobs: string[] = [];
    const maxClaims = jobId ? 1 : 10;

    for (let i = 0; i < maxClaims; i++) {
      const { data: claimed, error: claimError } = await supabase.rpc('envio_meta_claim_due_job', {
        _job_id: jobId || null,
        _lock_seconds: 45,
      });
      if (claimError) throw claimError;
      if (!claimed?.id) break;
      claimedTotal++;

      // Campanha agendada em modo rajada: quando a hora chega, delega aos workers
      // paralelos por instância em vez de processar serialmente aqui.
      if (claimed.modo_rajada === true) {
        const instIds: string[] = Array.isArray(claimed.instancia_ids) ? claimed.instancia_ids : [];
        await supabase
          .from('envio_meta_job')
          .update({ status_motivo: null, worker_lock_token: null, worker_locked_until: null })
          .eq('id', claimed.id)
          .eq('worker_lock_token', claimed.worker_lock_token);
        for (const instId of instIds) {
          fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/envio-meta-massa-burst`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
            },
            body: JSON.stringify({ job_id: claimed.id, instancia_id: instId }),
          }).catch(() => {});
        }
        if (jobId) break;
        continue;
      }

      try {
        await destravarItensPresos(claimed.id);
        const t0 = Date.now();

        const result = await processarItem(claimed);
        let ultimoInicio = t0;
        console.log('[tick cadence]', JSON.stringify({ job_id: claimed.id, processamento_ms: Date.now() - t0, configured_ms: result.advanced ? result.delayMs : null }));
        if (result.advanced) processadosTotal++;

        // Delay curto (ex.: 3–6s) é menor que a granularidade do agendador
        // (10s) e menor que o tempo gasto em cada envio. Aqui a própria execução
        // aguarda o delay exato DESCONTANDO o tempo já gasto no processamento,
        // de modo que o intervalo real entre mensagens seja o configurado.
        if (result.advanced) {
          const inicioLoop = Date.now();
          let delayMs = result.delayMs;
          let esgotouOrcamento = false;
          let parar = false;
          // Horário em que o PRÓXIMO envio pode começar (compartilhado entre as faixas).
          let proximoInicio = ultimoInicio + delayMs;

          const faixa = async () => {
            while (!parar) {
              if (!(delayMs > 0 && delayMs <= DELAY_CURTO_MS)) { parar = true; break; }
              const espera = proximoInicio - Date.now();
              if (espera > 0) { await sleep(espera); continue; }
              if (Date.now() - inicioLoop + delayMs >= ORCAMENTO_MS) { esgotouOrcamento = true; parar = true; break; }
              // Reserva este horário antes de qualquer espera de rede.
              const inicioSlot = Date.now();
              proximoInicio = inicioSlot + delayMs;

              // Renova a trava para que outro tick não roube a campanha no meio do laço.
              const { data: renovado } = await supabase
                .from('envio_meta_job')
                .update({ worker_locked_until: new Date(Date.now() + 45_000).toISOString() })
                .eq('id', claimed.id)
                .eq('worker_lock_token', claimed.worker_lock_token)
                .eq('status', 'rodando')
                .select('*')
                .maybeSingle();
              if (!renovado) { parar = true; break; } // pausado, cancelado, concluído ou trava perdida

              const proximo = await processarItem(
                { ...renovado, worker_lock_token: claimed.worker_lock_token },
                { ignorarProximoEm: true },
              );
              if (!proximo.advanced) {
                // Outra faixa pegou o mesmo contato: tenta o seguinte sem gastar o intervalo.
                if (proximo.conflito) { proximoInicio = Math.min(proximoInicio, Date.now()); continue; }
                // Espera curta (instância momentaneamente ocupada, rate limit breve):
                // segura todas as faixas pelo tempo pedido em vez de encerrar a rodada.
                if (!proximo.stop && !proximo.done && proximo.waitMs && proximo.waitMs <= 15_000) {
                  proximoInicio = Math.max(proximoInicio, Date.now() + proximo.waitMs);
                  continue;
                }
                parar = true;
                break;
              }
              processadosTotal++;
              delayMs = proximo.delayMs;
            }
          };

          await Promise.all(Array.from({ length: ENVIOS_SIMULTANEOS }, () => faixa()));
          // Orçamento da execução acabou com a campanha ainda andando: encadeia
          // a próxima execução já, em vez de esperar o agendador (~1 min parado).
          if (esgotouOrcamento) continuarJobs.push(claimed.id);
        }
      } catch (e) {
        console.error('[tick job]', claimed.id, e);
      } finally {
        // Libera somente a trava adquirida por esta execução. Se a função cair,
        // o TTL da trava permite recuperação automática pelo próximo tick.
        await supabase
          .from('envio_meta_job')
          .update({ worker_lock_token: null, worker_locked_until: null })
          .eq('id', claimed.id)
          .eq('worker_lock_token', claimed.worker_lock_token);
      }

      if (jobId) break;
    }

    // Encadeia logo a próxima rodada das campanhas que só pararam por tempo.
    // A trava já foi liberada acima; a chamada é aguardada só até ser aceita.
    for (const id of continuarJobs) {
      try {
        await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/envio-meta-massa-tick`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
          },
          body: JSON.stringify({ job_id: id }),
          signal: AbortSignal.timeout(2_000),
        });
      } catch { /* timeout esperado: a nova execução segue sozinha */ }
    }

    return new Response(JSON.stringify({ success: true, jobs: claimedTotal, processados: processadosTotal }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('[envio-meta-massa-tick]', e);
    return new Response(JSON.stringify({ success: false, error: e instanceof Error ? e.message : 'erro' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
