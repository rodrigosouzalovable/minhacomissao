// Escolhe a melhor instância Meta para o próximo envio baseado em score de saúde.
// Regras: só considera estado_pool='ativo', não pausada, dentro do horário e cota.
// Fórmula: quality × tier × idade × (1 - uso_hoje/cota_efetiva)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.88.0';
import { carregarCotasBm, motivoBloqueioBm, OWNER_COTAS } from './bm-cotas.ts';
import { enviadosHojeBrtLote, tetoBase } from './meta-freio.ts';
import { THIAGO_NOGUEIRA_USER_ID, instanciasLiberadasThiago } from './thiago-meta-override.ts';
import { isDisplayNameOrQualityRestriction, isNovoMundo3144Connected } from './novo-mundo-3144.ts';
import { classifyMessagingHealth, hasBan, isQualityOnlyHold } from './meta-messaging-health.ts';
import { escolherPorMenorUso } from './meta-distribuicao-campanha.ts';


const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function pesoQualidade(q: string | null, ignorarQualidade = false): number {
  const v = String(q || '').toUpperCase();
  if (v === 'GREEN') return 100;
  if (v === 'UNKNOWN' || v === '') return 60;
  if (ignorarQualidade) return 30; // YELLOW/RED permitidos (mesmo peso do YELLOW throttled)
  return 0; // YELLOW/RED bloqueado
}

function pesoTier(t: string | null): number {
  const v = String(t || '').toUpperCase();
  if (v.includes('UNLIMITED')) return 1000;
  if (v.includes('100K')) return 400;
  if (v.includes('10K')) return 40;
  if (v.includes('1K')) return 4;
  return 1; // TIER_250 e default
}
function fatorIdade(dias: number): number {
  if (dias < 7) return 0.3;
  if (dias < 30) return 0.7;
  return 1.0;
}
function cotaFase(fase: string, cfg: any): number {
  switch (fase) {
    case 'fase1': return cfg?.cota_fase1 || 20;
    case 'fase2': return cfg?.cota_fase2 || 50;
    case 'fase3': return cfg?.cota_fase3 || 150;
    case 'fase4': return cfg?.cota_fase4 || 400;
    case 'livre': return 999999;
    default: return 0; // aguardando
  }
}
function faseFromDias(d: number): string {
  if (d < 1) return 'fase1';
  if (d <= 3) return 'fase1';
  if (d <= 7) return 'fase2';
  if (d <= 14) return 'fase3';
  if (d <= 21) return 'fase4';
  return 'livre';
}

// Máximo de envios por número/dia em campanhas, para proteger a qualidade.
const TETO_PROTECAO_CAMPANHA_DIA = 300;

export async function handlePickMetaInstance(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  // Internal-only: campaign workers call this with the service-role key.
  const serviceKeyPick = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (!serviceKeyPick || (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim() !== serviceKeyPick) {
    return new Response(JSON.stringify({ success: false, error: 'Não autorizado' }), {
      status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
  try {
    const reqBody = await req.json();
    const { instancia_ids, user_id, excluir_id, excluir_ids, ignorar_pausa_qualidade } = reqBody;
    const authToken = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const chamadaInterna = authToken === Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const solicitaLiberacaoThiago = chamadaInterna && user_id === THIAGO_NOGUEIRA_USER_ID && reqBody?.liberacao_total_parceiro === true;
    // contexto 'aquecimento' = recuperação/aquecimento interno (YELLOW/RED permitidos).
    // Qualquer outro valor é tratado como CAMPANHA: exige GREEN confirmado.
    const modoCampanha = String(reqBody?.contexto || 'campanha') !== 'aquecimento';
    let ignoraQualidadeGlobal = !modoCampanha && ignorar_pausa_qualidade === true;
    // Preenchido após ler a config: chave global "Liberar YELLOW/RED".
    let liberacaoQualidadeGlobal = false;

    const excluidas: string[] = Array.isArray(excluir_ids) ? excluir_ids : [];

    if (!Array.isArray(instancia_ids) || instancia_ids.length === 0) {
      return new Response(JSON.stringify({ success: false, error: 'instancia_ids obrigatório' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }


    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const liberadasThiago = solicitaLiberacaoThiago
      ? await instanciasLiberadasThiago(supabase, user_id, instancia_ids)
      : new Set<string>();

    const { data: cfg } = await supabase.from('meta_envio_pool_config').select('*').eq('id', 1).maybeSingle();
    // Chave global "Liberar YELLOW/RED": quando ligada vale para TODOS os contextos,
    // inclusive campanha — YELLOW/RED/UNKNOWN/sem leitura podem disparar.
    liberacaoQualidadeGlobal = cfg?.liberar_qualidade_global === true;
    if (liberacaoQualidadeGlobal) ignoraQualidadeGlobal = true;


    // Bloqueio de domingo/horário BRT
    const nowBrt = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
    const diaSemana = nowBrt.getDay(); // 0=domingo
    if (cfg?.bloquear_domingo && diaSemana === 0) {
      return new Response(JSON.stringify({ success: false, blocked: 'domingo', error: 'Envios bloqueados aos domingos' }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const hh = nowBrt.getHours() + nowBrt.getMinutes() / 60;
    const [hIni] = String(cfg?.horario_inicio || '08:00:00').split(':').map(Number);
    const [hFim] = String(cfg?.horario_fim || '20:00:00').split(':').map(Number);
    if (hh < hIni || hh >= hFim) {
      return new Response(JSON.stringify({ success: false, blocked: 'horario', error: `Fora do horário (${hIni}h–${hFim}h BRT)` }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Carrega instâncias candidatas
    const { data: insts } = await supabase
      .from('meta_whatsapp_instances').select('*')
      .in('id', instancia_ids).eq('ativo', true).eq('instancia_teste_aquecimento', false);

    if (!insts?.length) {
      return new Response(JSON.stringify({ success: false, error: 'nenhuma instância ativa' }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const hoje = new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();

    // Métricas de ontem por instância (guardrail ratio inbound e block-rate)
    const ontem = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const { data: metricasOntem } = await supabase
      .from('meta_instance_daily_metrics')
      .select('instancia_id, enviadas, inbound, bloqueadas, falharam')
      .in('instancia_id', instancia_ids)
      .eq('data', ontem);
    const metricaMap = new Map<string, any>();
    (metricasOntem || []).forEach((m: any) => metricaMap.set(m.instancia_id, m));

    const guardrailRatio = cfg?.guardrail_ratio_inbound !== false;
    const ratioMinPct = Number(cfg?.guardrail_ratio_min_pct ?? 5);
    const blockMaxPct = Number(cfg?.guardrail_block_rate_max_pct ?? 2);
    const volumeMinGuardrail = Number(cfg?.guardrail_volume_minimo ?? 50);

    // Freio de qualidade do dia (teto efetivo por instância)
    const freioAtivo = cfg?.freio_ativo !== false;
    const hojeBrt = new Date(
      new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }),
    ).toISOString().slice(0, 10);
    const { data: freioRows } = await supabase
      .from('meta_instance_freio_diario')
      .select('instancia_id, teto_efetivo, motivo_reducao, guardiao_faixa, guardiao_fator, guardiao_resposta_pct')
      .in('instancia_id', instancia_ids)
      .eq('dia', hojeBrt);
    const freioMap = new Map<string, any>();
    (freioRows || []).forEach((f: any) => freioMap.set(f.instancia_id, f));
    const cotaMaxHora = Math.max(1, Number(cfg?.cota_max_hora ?? 12));

    // Cotas por BM (janela móvel de 24h)
    const cotasBm = await carregarCotasBm(supabase, user_id);

    // Contagem de envios do dia/última hora de TODAS as candidatas em uma só
    // consulta (antes eram 2 consultas por instância, em fila — atrasava o envio).
    const usoMap = await enviadosHojeBrtLote(supabase, (insts || []).map((i: any) => i.id));
    const usoDia = (id: string) => usoMap.get(id) || 0;
    const usoHora = (id: string) => usoMap.get(`hora:${id}`) || 0;


    // Contagem hoje (fallback: enviados_hoje da própria row)
    const candidates: any[] = [];
    const descartados: string[] = [];
    const reprovadosGuardrail: any[] = [];
    for (const inst of insts) {
      const rotulo = inst.nome || inst.phone_number_id || inst.id;
      if (solicitaLiberacaoThiago && !liberadasThiago.has(inst.id)) {
        descartados.push(`${rotulo}: instância não vinculada ao parceiro autorizado`);
        continue;
      }
      const liberacaoTotalThiago = liberadasThiago.has(inst.id);
      const messagingHealth = classifyMessagingHealth(inst.saude_restricoes?.phone_health, inst.saude_restricoes?.waba_health);
      if (hasBan(inst.saude_ban_info) || messagingHealth.restriction) {
        descartados.push(`${rotulo}: ${hasBan(inst.saude_ban_info) ? 'banimento confirmado pela Meta' : messagingHealth.restriction}`);
        continue;
      }
      const liberar3144Conectada = isNovoMundo3144Connected(inst);
      const liberarPool3144 = liberar3144Conectada && isDisplayNameOrQualityRestriction(inst.pausa_automatica_motivo);
      if (inst.pool_fora_manual === true && !liberacaoTotalThiago) {
        descartados.push(`${rotulo}: fora do pool manualmente`);
        continue;
      }
      if (excluidas.includes(inst.id)) { descartados.push(`${rotulo}: já falhou na entrega para este contato`); continue; }
      // O nome de exibição é informativo: a tentativa segue e uma eventual
      // recusa real da Meta é registrada pelo envio.
      const motivoBm = motivoBloqueioBm(cotasBm, inst.meta_bm_id, user_id === OWNER_COTAS);
      if (motivoBm && !liberacaoTotalThiago) { descartados.push(`${rotulo}: ${motivoBm}`); continue; }

      // ===== CAMPANHA: só GREEN com leitura recente e bem-sucedida =====
      // (dispensado quando a chave "Liberar YELLOW/RED" está ligada)
      if (modoCampanha && !liberacaoQualidadeGlobal && !liberacaoTotalThiago && !liberar3144Conectada) {
        const qCamp = String(inst.saude_quality || '').toUpperCase();
        const checado = inst.saude_checked_at ? new Date(inst.saude_checked_at).getTime() : 0;
        const idadeH = checado ? (Date.now() - checado) / 3600000 : 9999;
        if (inst.qualidade_leitura_ok === false || !checado) {
          descartados.push(
            `${rotulo}: qualidade não confirmada — falha ao ler na Meta` +
            `${inst.qualidade_leitura_erro ? ` (${inst.qualidade_leitura_erro})` : ''}`,
          );
          continue;
        }
        if (idadeH > 6) {
          descartados.push(`${rotulo}: qualidade desatualizada (última leitura há ${Math.round(idadeH)}h)`);
          continue;
        }
        if (qCamp !== 'GREEN' && qCamp !== 'UNKNOWN' && qCamp !== '') {
          descartados.push(`${rotulo}: qualidade ${qCamp} — campanha exige GREEN ou desconhecida`);
          continue;
        }
      }

      const motivoPausaLower = String(inst.pausa_automatica_motivo || '').toLowerCase();
      const pausaPorQualidade = isQualityOnlyHold(inst.pausa_automatica_motivo) && messagingHealth.confirmed;
      const pausaPorStatus = motivoPausaLower.startsWith('status=');
      const pausaAtiva = !!inst.pausa_automatica_ate && new Date(inst.pausa_automatica_ate) > new Date();
      const estadoBloqueado = inst.estado_pool === 'restrita' || inst.estado_pool === 'pausado';
      // Liberação de PAUSA: botão "Retomar" OU instância sem pausa/restrição ativa.
      const ignoraQualidade =
        ignoraQualidadeGlobal ||
        ((!modoCampanha || liberacaoQualidadeGlobal) && inst.qualidade_liberada_manual === true) ||
        (!pausaAtiva && !estadoBloqueado);
      // Gate de QUALIDADE: em campanha nunca é ignorado (já validado acima).
      const ignoraQualidadeGate =
        (!modoCampanha || liberacaoQualidadeGlobal) &&
        (ignoraQualidadeGlobal || inst.qualidade_liberada_manual === true);




      if (inst.estado_pool && inst.estado_pool !== 'ativo' && !liberacaoTotalThiago && !liberarPool3144) {
        // A chave global libera estados causados por qualidade; status reais da Meta continuam bloqueando.
        const bloqueia = pausaPorStatus ||
          (inst.estado_pool === 'restrita' && !pausaPorQualidade) ||
          (inst.estado_pool === 'pausado' && !(ignoraQualidade && pausaPorQualidade));
        if (bloqueia) { descartados.push(`${rotulo}: estado do pool = ${inst.estado_pool}`); continue; }
      }
      if (inst.pausa_automatica_ate && new Date(inst.pausa_automatica_ate) > new Date() && !liberacaoTotalThiago && !liberarPool3144) {
        const bloqueia = !(ignoraQualidade && pausaPorQualidade);
        if (bloqueia) { descartados.push(`${rotulo}: pausada até ${new Date(inst.pausa_automatica_ate).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })} (${inst.pausa_automatica_motivo || 'sem motivo'})`); continue; }
        // pausa por status sempre bloqueia
        if (pausaPorStatus) { descartados.push(`${rotulo}: pausada por ${inst.pausa_automatica_motivo}`); continue; }
      }

      // Quarentena por queda de qualidade: fora do pool de campanha até a data.
      if (inst.quarentena_ate && new Date(inst.quarentena_ate) > new Date() && !ignoraQualidadeGlobal && !liberacaoTotalThiago && !liberar3144Conectada) {
        descartados.push(
          `${rotulo}: em quarentena até ${new Date(inst.quarentena_ate).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}` +
          `${inst.quarentena_motivo ? ` (${inst.quarentena_motivo})` : ''}`,
        );
        continue;
      }

      // Modo recuperação: número só faz aquecimento interno, nunca campanha.
      if (inst.recuperacao_ativa === true && !ignoraQualidadeGlobal && !liberacaoTotalThiago) {
        descartados.push(`${rotulo}: em recuperação de qualidade (aquecimento automático em andamento)`);
        continue;
      }



      // Reset diário (telemetria — não bloqueia envio)
      let uso = inst.enviados_hoje || 0;
      if (inst.ultimo_reset !== hoje) uso = 0;

      const diasAtivo = inst.data_ativacao_api
        ? Math.floor((Date.now() - new Date(inst.data_ativacao_api).getTime()) / 86400000) + 1
        : 0;
      const fase = inst.data_ativacao_api ? faseFromDias(diasAtivo) : 'livre';

      // ===== Teto diário efetivo + teto horário =====
      // Modo "sem teto": qualquer número liberado no pool envia até a cota da
      // própria Meta (tier), independente de GREEN/YELLOW/RED.
      const semTeto = cfg?.sem_teto_global === true;
      if (freioAtivo && !semTeto && !liberacaoTotalThiago) {
        const freio = freioMap.get(inst.id);
        const tetoDia = freio ? Number(freio.teto_efetivo) : tetoBase(inst, cfg, fase);
        const enviadosDia = usoDia(inst.id);
        if (tetoDia <= 0) {
          descartados.push(`${rotulo}: freio de qualidade — ${freio?.motivo_reducao || 'sem cota hoje'}`);
          continue;
        }
        if (enviadosDia >= tetoDia) {
          descartados.push(`${rotulo}: teto diário atingido (${enviadosDia}/${tetoDia})`);
          continue;
        }
        const naHora = usoHora(inst.id);
        if (naHora >= cotaMaxHora) {
          descartados.push(`${rotulo}: teto por hora atingido (${naHora}/${cotaMaxHora})`);
          continue;
        }
      } else if (semTeto) {
        // Única trava restante: a cota real da Meta do número.
        const cotaMeta = Number(inst.tier_diario || 0);
        if (cotaMeta > 0) {
          const enviadosDia = usoDia(inst.id);
          if (enviadosDia >= cotaMeta) {
            descartados.push(`${rotulo}: cota da Meta atingida (${enviadosDia}/${cotaMeta})`);
            continue;
          }
        }
      }

      // ===== Teto de proteção por número em campanhas =====
      // Espalha o volume entre mais números para reduzir denúncias e quedas
      // de qualidade; vale mesmo no modo "sem teto".
      if (String(reqBody?.contexto || '') === 'campanha' && !liberacaoTotalThiago && !liberar3144Conectada) {
        const enviadosDiaCap = usoDia(inst.id);
        if (enviadosDiaCap >= TETO_PROTECAO_CAMPANHA_DIA) {
          descartados.push(`${rotulo}: teto de proteção diário atingido (${enviadosDiaCap}/${TETO_PROTECAO_CAMPANHA_DIA})`);
          continue;
        }
      }

      // ===== Guardião de engajamento (taxa de resposta na janela curta) =====
      // No modo "sem teto", o guardião continua produzindo telemetria e
      // aquecimento, mas não reduz nem interrompe campanhas.
      const freioG = freioMap.get(inst.id);
      const fatorGuardiao = semTeto || liberacaoTotalThiago || freioG?.guardiao_fator == null
        ? 1
        : Number(freioG.guardiao_fator);
      if (fatorGuardiao <= 0) {
        descartados.push(
          `${rotulo}: fora da campanha hoje — ${freioG?.motivo_reducao || 'taxa de resposta muito baixa'}`,
        );
        continue;
      }
      if (fatorGuardiao < 1) {
        const cotaMetaG = Number(inst.tier_diario || 0);
        if (cotaMetaG > 0) {
          const tetoG = Math.max(1, Math.floor(cotaMetaG * fatorGuardiao));
          const enviadosDiaG = usoDia(inst.id);
          if (enviadosDiaG >= tetoG) {
            descartados.push(
              `${rotulo}: ritmo reduzido pelo guardião (${enviadosDiaG}/${tetoG}) — ${freioG?.motivo_reducao || 'resposta baixa'}`,
            );
            continue;
          }
        }
        const naHoraG = usoHora(inst.id);
        const limiteHoraG = Math.max(1, Math.floor(cotaMaxHora * fatorGuardiao));
        if (naHoraG >= limiteHoraG) {
          descartados.push(`${rotulo}: ritmo por hora reduzido pelo guardião (${naHoraG}/${limiteHoraG})`);
          continue;
        }
      }


      // Guardrails baseados em métricas de ontem.
      // Só bloqueios REAIS de usuário (mo.bloqueadas) reprovam a instância —
      // falhas técnicas (template, mídia, rede) apenas reduzem o teto de uso.
      const mo = metricaMap.get(inst.id);
      let tetoQualidade = 1.0 * fatorGuardiao;
      let reprovadaGuardrail: string | null = null;
      if (mo && mo.enviadas > volumeMinGuardrail) {
        const blockRate = (mo.bloqueadas || 0) / Math.max(1, mo.enviadas) * 100;
        if (blockRate > blockMaxPct) {
          reprovadaGuardrail = `${rotulo}: ${blockRate.toFixed(1)}% de bloqueios de usuário ontem (limite ${blockMaxPct}%)`;
        }
        const failRate = (mo.falharam || 0) / Math.max(1, mo.enviadas) * 100;
        if (failRate > blockMaxPct) tetoQualidade = Math.min(tetoQualidade, 0.5); // falha técnica: só reduz ritmo
      }
      if (guardrailRatio && mo && mo.enviadas > volumeMinGuardrail) {
        const ratio = mo.inbound / Math.max(1, mo.enviadas) * 100;
        if (ratio < ratioMinPct) tetoQualidade = 0.3; // sem inbound = teto 30% da cota
      }
      const q = pesoQualidade(inst.saude_quality, ignoraQualidadeGate || liberacaoTotalThiago);
      if (q === 0) { descartados.push(`${rotulo}: qualidade ${String(inst.saude_quality || 'desconhecida').toUpperCase()}`); continue; }
      if (String(inst.saude_quality || '').toUpperCase() === 'YELLOW') tetoQualidade = Math.min(tetoQualidade, 0.3);
      if (String(inst.saude_quality || '').toUpperCase() === 'RED' && ignoraQualidadeGate) tetoQualidade = Math.min(tetoQualidade, 0.3);

      const tierEfetivo = inst.messaging_limit_manual || inst.saude_tier;
      // Score prioriza chips com menos uso hoje para distribuição no round-robin.
      const score = q * pesoTier(tierEfetivo) * fatorIdade(diasAtivo) * tetoQualidade * (1 / (1 + uso));
      const candidato = { inst, score, fase, cota: 999999, uso, diasAtivo };
      if (reprovadaGuardrail) {
        descartados.push(reprovadaGuardrail);
        reprovadosGuardrail.push({ ...candidato, score: score * 0.3 });
        continue;
      }
      candidates.push(candidato);
    }

    // Fallback: se todo mundo caiu apenas no guardrail interno (e não em
    // qualidade/pausa/restrição da Meta), usa o melhor com ritmo reduzido.
    let usouFallbackGuardrail = false;
    if (!candidates.length && reprovadosGuardrail.length) {
      reprovadosGuardrail.sort((a, b) => b.score - a.score);
      candidates.push(reprovadosGuardrail[0]);
      usouFallbackGuardrail = true;
    }

    if (!candidates.length) {
      return new Response(JSON.stringify({
        success: false,
        blocked: 'sem_disponivel',
        error: descartados.length
          ? `Nenhuma instância disponível — ${descartados.join(' | ')}`
          : 'Nenhuma instância disponível (cota, pausa ou qualidade)',
        motivos: descartados,
      }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }


    candidates.sort((a, b) => b.score - a.score);
    // Round-robin estrito: se o chamador passar excluir_id (última instância usada)
    // e houver mais de um candidato, força alternância removendo essa instância do topo.
    let winner = candidates[0];
    if (excluir_id && candidates.length > 1 && winner.inst.id === excluir_id) {
      winner = candidates[1];
    }
    // Campanha: distribuição igual por número (menor uso na campanha);
    // YELLOW/RED limitados a 30% da média dos saudáveis.
    if (reqBody?.job_id && !usouFallbackGuardrail) {
      const { data: usoRows, error: usoErr } = await supabase.rpc('envio_meta_job_uso_instancias', { p_job_id: reqBody.job_id });
      if (!usoErr) {
        const usoJob = new Map<string, number>((usoRows || []).map((r: any) => [r.instancia_id, Number(r.enviados) || 0]));
        const escolhido = escolherPorMenorUso(
          candidates.map((c) => ({ id: c.inst.id, quality: c.inst.saude_quality, c })), usoJob, excluir_id,
        );
        if (!escolhido) {
          return new Response(JSON.stringify({ success: false, blocked: 'sem_disponivel', error: 'Números com qualidade baixa já atingiram o teto de 30% da média', motivos: descartados }), {
            status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
        winner = escolhido.c;
      }
    }

    // Cacheia score
    await supabase.from('meta_whatsapp_instances').update({
      score_saude_cache: winner.score,
      fase_rampup: winner.fase,
    }).eq('id', winner.inst.id);

    return new Response(JSON.stringify({
      success: true,
      instancia_id: winner.inst.id,
      nome: winner.inst.nome,
      score: winner.score,
      fase: winner.fase,
      cota_efetiva: winner.cota,
      enviados_hoje: winner.uso,
      dias_ativo: winner.diasAtivo,
      total_candidatos: candidates.length,
      fallback_guardrail: usouFallbackGuardrail,
      motivos_descartes: descartados,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ success: false, error: e instanceof Error ? e.message : 'erro' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}

