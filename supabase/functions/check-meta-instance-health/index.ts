import { ehTravaRecusaPagamento } from '../_shared/meta-recusa-pagamento.ts';
import { fetchMetaSyncPage, runBoundedSync } from '../_shared/meta-sync-bounded.ts';
import { classificarPagamento } from '../_shared/meta-pagamento-status.ts';
import { classifyMessagingHealth, isQualityOnlyHold } from '../_shared/meta-messaging-health.ts';
import { releaseNotificationState, qualityReadingLine } from '../_shared/meta-health-notification.ts';
// Verifica saúde das instâncias Meta WhatsApp via Graph API.
// Retorna status (CONNECTED/FLAGGED/RESTRICTED/etc), quality_rating, tier,
// e ban_info da WABA. Persiste snapshot em meta_whatsapp_instances.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { voltouParaGreen } from '../_shared/meta-voltou-green.ts';
import { idsInstanciasPermitidas, filtrarInstancias } from '../_shared/escopo-instancias.ts';
import { linhaBmInstancia } from '../_shared/rotulo-instancia.ts';
import { isNovoMundo3144 } from '../_shared/novo-mundo-3144.ts';
import { isInformationalDisplayNameLimit } from '../_shared/meta-name-status.ts';
import { accountViolationHealthConfirmed, accountViolationReleasable } from '../_shared/meta-account-violation.ts';
import { RECUPERACAO_OWNER_ID, RECUPERACAO_AGUARDA_DESBLOQUEIO, bloqueioRecuperacaoMeta } from '../_shared/meta-aquecimento-alvo.ts';

import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const GRAPH = 'https://graph.facebook.com/v21.0';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const deadline = new AbortController();
  const deadlineTimer = setTimeout(() => deadline.abort(), 100_000);
  try {
    const body = await req.json().catch(() => ({}));
    const instanciaId: string | undefined = body?.instancia_id;
    const instanciaIds: string[] = Array.isArray(body?.instancia_ids)
      ? Array.from(new Set(body.instancia_ids.filter((id: unknown): id is string => typeof id === 'string' && id.length > 0))).slice(0, 100)
      : [];

    const url = Deno.env.get('SUPABASE_URL');
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !key) throw new Error('Configuração do serviço indisponível');
    const clientFor = (signal: AbortSignal) => createClient(url, key, {
      global: { fetch: (input, init) => fetch(input, {
        ...init, signal: AbortSignal.any([signal, deadline.signal, AbortSignal.timeout(12_000), ...(init?.signal ? [init.signal] : [])]),
      }) },
    });
    const supabase = clientFor(deadline.signal);

    let query = supabase.from('meta_whatsapp_instances').select('*').eq('ativo', true);
    if (instanciaId) query = query.eq('id', instanciaId);
    else if (instanciaIds.length > 0) query = query.in('id', instanciaIds);
    const { data: instanciasRaw, error } = await query;
    if (error) throw error;

    const permitidas = await idsInstanciasPermitidas(req, supabase);
    const instancias = filtrarInstancias(instanciasRaw as any[], permitidas);
    const bmIds = [...new Set((instancias || []).map((inst: any) => inst.meta_bm_id).filter(Boolean))];
    const { data: bms } = bmIds.length > 0
      ? await supabase.from('meta_business_managers').select('id, business_id').in('id', bmIds)
      : { data: [] };
    const businessIdPorBm = new Map((bms || []).map((bm: any) => [String(bm.id), String(bm.business_id || '')]));

    const { data: cfg, error: configError } = await supabase.from('meta_envio_pool_config').select('*').eq('id', 1).maybeSingle();
    if (configError) throw configError;
    // Request-local cache: never reuse another owner's token or a stale health reading.
    const reads = new Map<string, Promise<{ ok: boolean; status: number; data: any }>>();
    const fetchJson = (url: string, token: string, signal: AbortSignal) => {
      const cacheKey = JSON.stringify([token, url]);
      let read = reads.get(cacheKey);
      if (!read) {
        read = fetchMetaSyncPage(url, token, AbortSignal.any([signal, deadline.signal]))
          .then(({ response, payload }) => ({ ok: response.ok, status: response.status, data: payload }));
        reads.set(cacheKey, read);
      }
      return read;
    };
    // Processa as instâncias em paralelo com concorrência limitada (evita 504).
    const CONCORRENCIA = 4;
    const verificar = async (inst: any, signal: AbortSignal) => {
      const supabase = clientFor(signal);
      const r: any = {
        instancia_id: inst.id,
        nome: inst.nome,
        display_phone: inst.display_phone,
      };
      try {
        const fields = [
          'display_phone_number', 'verified_name', 'quality_rating',
          'name_status', 'code_verification_status', 'status',
          'throughput', 'messaging_limit_tier', 'platform_type', 'account_mode',
        ].join(',');


        const businessId = String(inst.business_id || businessIdPorBm.get(String(inst.meta_bm_id)) || '');
        const optionalRead = (path: string | null) => path
          ? fetchJson(`${GRAPH}/${path}`, inst.access_token, signal).catch(() => ({ ok: false, status: 0, data: { error: { message: 'Consulta Meta inconclusiva' } } }))
          : Promise.resolve({ ok: false, status: 0, data: {} as any });
        const [phoneResp, wabaResp, listResp, restrResp, phoneHealth, businessResp] = await Promise.all([
          fetchJson(`${GRAPH}/${inst.phone_number_id}?fields=${fields}`, inst.access_token, signal),
          optionalRead(inst.waba_id ? `${inst.waba_id}?fields=account_review_status,business_verification_status,ban_info,name,status` : null),
          optionalRead(inst.waba_id ? `${inst.waba_id}/phone_numbers?fields=id,display_phone_number,quality_rating,messaging_limit_tier,name_status,status&limit=100` : null),
          optionalRead(inst.waba_id ? `${inst.waba_id}?fields=health_status` : null),
          optionalRead(`${inst.phone_number_id}?fields=health_status`),
          optionalRead(businessId ? `${businessId}?fields=whatsapp_business_manager_messaging_limit` : null),
        ]);
        signal.throwIfAborted();
        if (!phoneResp.ok) {
          r.error = phoneResp.data?.error?.message || `HTTP ${phoneResp.status}`;
          r.raw = phoneResp.data;
        } else {
          r.status = phoneResp.data.status || null;
          r.quality_rating = phoneResp.data.quality_rating || null;
          r.messaging_limit_tier = phoneResp.data.messaging_limit_tier || null;
          r.name_status = phoneResp.data.name_status || null;
          r.throughput = phoneResp.data.throughput || null;
          r.account_mode = phoneResp.data.account_mode || null;
          r.platform_type = phoneResp.data.platform_type || null;
          r.raw = phoneResp.data;
        }

        if (inst.waba_id) {

          if (wabaResp.ok) {
            r.waba = wabaResp.data;
            r.ban_info = wabaResp.data.ban_info || null;
          } else {
            r.waba_error = wabaResp.data?.error?.message || `HTTP ${wabaResp.status}`;
          }

          // Segunda fonte de qualidade: lista phone_numbers da WABA — é a mesma
          // origem do portfólio da Meta e às vezes traz a classificação real
          // quando a leitura direta do número devolve UNKNOWN.

          if (listResp.ok && Array.isArray(listResp.data?.data)) {
            const row = listResp.data.data.find((p: any) => String(p?.id) === String(inst.phone_number_id));
            if (row) {
              r.quality_lista = row.quality_rating || null;
              // Consolida pelo PIOR valor entre as duas leituras.
              const ordem: Record<string, number> = { GREEN: 3, YELLOW: 2, RED: 1 };
              const a = String(r.quality_rating || '').toUpperCase();
              const b = String(row.quality_rating || '').toUpperCase();
              const na = ordem[a] ?? 0;
              const nb = ordem[b] ?? 0;
              if (nb > 0 && (na === 0 || nb < na)) r.quality_rating = b;
              if (!r.status && row.status) r.status = row.status;
              if (!r.name_status && row.name_status) r.name_status = row.name_status;
              if (!r.messaging_limit_tier && row.messaging_limit_tier) r.messaging_limit_tier = row.messaging_limit_tier;
              if (!phoneResp.ok) {
                // A leitura direta falhou, mas a lista da WABA respondeu:
                // qualidade passa a ser considerada confirmada.
                r.error = undefined;
              }
            }
          } else if (!listResp.ok) {
            r.lista_error = listResp.data?.error?.message || `HTTP ${listResp.status}`;
          }

          // Restrições de envio da WABA (ex.: RESTRICTED_BIZ_INITIATED_MESSAGING).
          // Chamada separada porque o campo não existe em todas as contas/versões —
          // um erro aqui não pode derrubar o restante do check.

          if (restrResp.ok) r.waba_health = restrResp.data?.health_status || null;
        }


        // Restrição no próprio número (health_status), também isolada.

        if (phoneHealth.ok) r.phone_health = phoneHealth.data?.health_status || null;

        if (businessId) {

          if (businessResp.ok) {
            r.whatsapp_business_manager_messaging_limit = businessResp.data?.whatsapp_business_manager_messaging_limit || null;
            if (r.whatsapp_business_manager_messaging_limit) {
              r.messaging_limit_tier = r.whatsapp_business_manager_messaging_limit;
            }
          } else {
            r.business_limit_error = businessResp.data?.error?.message || `HTTP ${businessResp.status}`;
          }
        }

        // Restrição real de envio da Meta: can_send_message = BLOCKED/LIMITED
        // (na raiz ou em qualquer entidade: número, WABA, business, app).
        const restricoes: any = {
          phone_health: r.phone_health || null,
          waba_health: r.waba_health || null,
        };
        const RUIM = new Set(['BLOCKED', 'LIMITED', 'RESTRICTED']);
        const avaliaHealth = (h: any): boolean => {
          if (!h || typeof h !== 'object') return false;
          if (RUIM.has(String(h.can_send_message || '').toUpperCase())) return true;
          const ents = Array.isArray(h.entities) ? h.entities : [];
          return ents.some((e: any) => RUIM.has(String(e?.can_send_message || '').toUpperCase()));
        };
        const restritoMetaBruto = avaliaHealth(r.phone_health) || avaliaHealth(r.waba_health);

        // A Graph não expõe os dados do cartão, mas informa a elegibilidade de
        // envio por entidade. BUSINESS/WABA disponíveis confirmam que não há
        // bloqueio comercial ativo; limitações exclusivas do PHONE_NUMBER
        // (por exemplo, nome ainda não aprovado) devem ser reportadas à parte.
        const healthEntities = [
          ...(Array.isArray(r.phone_health?.entities) ? r.phone_health.entities : []),
          ...(Array.isArray(r.waba_health?.entities) ? r.waba_health.entities : []),
        ];
        const entidadeStatus = (tipo: string) => healthEntities
          .filter((e: any) => String(e?.entity_type || '').toUpperCase() === tipo)
          .map((e: any) => String(e?.can_send_message || '').toUpperCase())
          .filter(Boolean);
        const statusBusiness = entidadeStatus('BUSINESS');
        const statusWaba = entidadeStatus('WABA');
        const statusPhone = entidadeStatus('PHONE_NUMBER');
        const statusComercial = [...statusBusiness, ...statusWaba];
        const comercialBloqueado = statusComercial.some((s: string) => RUIM.has(s));
        const comercialDisponivel = statusBusiness.includes('AVAILABLE') && statusWaba.includes('AVAILABLE');
        // ACCOUNT_VIOLATION chega pelo webhook e pausa preventivamente toda a BM.
        // Para desfazer essa trava exigimos confirmação positiva (não apenas ausência
        // de erro) em todas as entidades relevantes retornadas pela própria Meta.
        const envioDisponivelConfirmado = accountViolationHealthConfirmed(
          r.phone_health, r.waba_health, String(inst.phone_number_id), String(inst.waba_id),
        );
        const motivoAnteriorPagamento = /#131042|payment|billing|eligibility|pagamento/i.test(
          String(inst.pausa_automatica_motivo || ''),
        );
        const pagamentoEstado = classificarPagamento(r.phone_health, r.waba_health);
        r.pagamento_status = pagamentoEstado === 'outra_restricao' ? 'nao_confirmado' : pagamentoEstado;
        r.pagamento_detalhe = r.pagamento_status === 'confirmado'
          ? 'A Meta informa BUSINESS e WABA disponíveis, sem bloqueio comercial ativo.'
          : r.pagamento_status === 'pendente'
            ? 'A Meta ainda informa restrição comercial na BUSINESS/WABA.'
            : pagamentoEstado === 'outra_restricao'
              ? 'A Meta confirmou outra restrição comercial, mas não confirmou pagamento irregular.'
              : 'A Meta não retornou informação suficiente para confirmar o pagamento.';
        r.limitacao_numero = !comercialBloqueado && avaliaHealth(r.phone_health)
          ? (r.phone_health?.entities || []).find((e: any) =>
              String(e?.entity_type || '').toUpperCase() === 'PHONE_NUMBER' &&
              RUIM.has(String(e?.can_send_message || '').toUpperCase())
            )?.additional_info?.[0] || 'O número possui outra limitação independente do pagamento.'
          : null;
        const nomeAtual = String(r.name_status || '').toUpperCase();
        const detalheLimitacao = String(r.limitacao_numero || '');
        const limitacaoNomeInformativa = isInformationalDisplayNameLimit(detalheLimitacao, nomeAtual);
        const messagingHealth = classifyMessagingHealth(r.phone_health, r.waba_health);
        const restritoMeta = !!messagingHealth.restriction;
        r.envio_health_confirmado = messagingHealth.confirmed;
        r.aviso_qualidade_cota = messagingHealth.qualityLimited;
        r.restrito_meta = restritoMeta;
        r.limitacao_nome_informativa = limitacaoNomeInformativa;
        const limitacaoPorQualidade = /quality|customer.*block|blocking your phone|spam|complaint|reputation/i.test(detalheLimitacao) ||
          ['YELLOW', 'RED'].includes(String(r.quality_rating || '').toUpperCase());
        const limitacaoPorNome = /name|display/i.test(detalheLimitacao);
        r.limitacao_tipo = limitacaoNomeInformativa
          ? 'nome_informativo'
          : r.limitacao_numero
          ? limitacaoPorNome
            ? 'nome'
            : limitacaoPorQualidade
              ? 'qualidade'
              : 'numero'
          : null;
        // LIMITED por qualidade/reputação não significa bloqueio total do envio.
        const telefoneLimitadoSomentePorQualidade = (r.phone_health?.entities || [])
          .filter((e: any) => String(e?.entity_type || '').toUpperCase() === 'PHONE_NUMBER')
          .every((e: any) => {
            const estado = String(e?.can_send_message || '').toUpperCase();
            return estado === 'AVAILABLE' ||
              (estado === 'LIMITED' && (e?.additional_info || []).some((info: unknown) =>
                /quality rating|messaging limit.*quality|reputation/i.test(String(info))));
          });
        const apenasQualidadeLimitada = messagingHealth.qualityLimited;
        r.limitacao_motivo = apenasQualidadeLimitada
          ? 'Aviso de qualidade/cota da Meta — o limite poderá diminuir se a qualidade não melhorar; não é bloqueio total'
          : messagingHealth.restriction || (limitacaoNomeInformativa
          ? null
          : r.limitacao_numero
          ? r.limitacao_tipo === 'nome'
            ? 'Nome de exibição ainda não aprovado pela Meta'
            : r.limitacao_tipo === 'qualidade'
              ? 'Restrição de qualidade/reputação confirmada pela Meta'
              : 'Restrição de envio no número confirmada pela Meta'
          : null);

        r.restricoes = restricoes;

        // Leitura de qualidade confirmada? (false = token inválido / API falhou)
        const leituraOk = !r.error && !!r.quality_rating;
        const updatePayload: any = {
          saude_status: r.status,
          saude_quality: r.quality_rating,
          saude_tier: r.messaging_limit_tier,
          saude_name_status: r.name_status,
          saude_throughput: r.throughput,
          saude_ban_info: r.ban_info,
          saude_restricoes: restricoes,
          saude_raw: { phone: r.raw, waba: r.waba || null, restricoes, quality_lista: r.quality_lista || null, pagamento_verificacao: { estado: pagamentoEstado, em: new Date().toISOString(), detalhe: r.pagamento_detalhe, phone: { status: r.status, quality_rating: r.quality_rating, health_status: r.phone_health } } },
          saude_checked_at: new Date().toISOString(),
          throughput_level: r.throughput?.level || null,
          meta_verified_name: r.raw?.verified_name || null,
          meta_name_status: r.name_status || null,
          qualidade_leitura_ok: leituraOk,
          qualidade_leitura_erro: leituraOk
            ? null
            : (r.error || r.lista_error || 'Meta não retornou a classificação de qualidade'),
        };
        // O telefone é devolvido pela Graph para o ID consultado: só essa fonte
        // permite completar testes antigos cujo cadastro não guardou o número.
        const telefoneGraph = String(r.raw?.display_phone_number || '').replace(/\D/g, '');
        if (phoneResp.ok && telefoneGraph.length >= 10 && telefoneGraph.length <= 15 &&
            (!inst.display_phone || String(inst.display_phone).replace(/\D/g, '').length < 10)) {
          updatePayload.display_phone = r.raw.display_phone_number;
        }



        // Se a Graph API retornou tier, marca origem como meta_api
        // (só sobrescreve source se ainda não há override manual do usuário)
        if (r.messaging_limit_tier) {
          updatePayload.messaging_limit_synced_at = new Date().toISOString();
          if (!inst.messaging_limit_manual) {
            updatePayload.messaging_limit_source = 'meta_api';
          }
        }

        // ===== Auto-pausa por qualidade =====
        const qual = String(r.quality_rating || '').toUpperCase();
        const dur = (cfg?.duracao_pausa_yellow_horas ?? 48) * 3600 * 1000;

        let notificarPausa: { motivo: string; alcance: 'numero' | 'waba' } | null = null;

        // Liberação global (chave "Liberar YELLOW/RED" do pool): não aplica
        // pausa por qualidade, quarentena nem modo recuperação.
        const liberacaoGlobal = cfg?.liberar_qualidade_global === true;
        const conectado3144 = isNovoMundo3144(inst.id) && String(r.status || '').toUpperCase() === 'CONNECTED';
        const liberadaManual = inst.qualidade_liberada_manual === true || liberacaoGlobal || conectado3144;
        const pausaViolacaoConta = String(inst.pausa_automatica_motivo || '').toLowerCase().includes('account_violation');

        if (!pausaViolacaoConta && !liberadaManual && cfg?.auto_pausa_yellow !== false && qual === 'YELLOW' && !inst.pausa_automatica_ate) {
          updatePayload.pausa_automatica_ate = new Date(Date.now() + dur).toISOString();
          updatePayload.pausa_automatica_motivo = 'quality=YELLOW';
          updatePayload.estado_pool = 'pausado';
          notificarPausa = { motivo: `Qualidade caiu para YELLOW (pausado por ${cfg?.duracao_pausa_yellow_horas ?? 48}h)`, alcance: 'numero' };
        }
        if (!pausaViolacaoConta && !liberadaManual && cfg?.auto_pausa_red_waba !== false && qual === 'RED' && !inst.pausa_automatica_ate) {
          updatePayload.pausa_automatica_ate = new Date(Date.now() + dur * 2).toISOString();
          updatePayload.pausa_automatica_motivo = 'quality=RED';
          updatePayload.estado_pool = 'pausado';
          notificarPausa = { motivo: `Qualidade RED — número pausado + WABA em risco`, alcance: 'waba' };
          // Pausa WABA inteira
          if (inst.waba_id) {
            await supabase.from('meta_whatsapp_instances').update({
              pausa_automatica_ate: new Date(Date.now() + dur).toISOString(),
              pausa_automatica_motivo: 'quality=RED em irmão',
              estado_pool: 'pausado',
            }).eq('waba_id', inst.waba_id).neq('id', inst.id).is('pausa_automatica_ate', null);
          }
        }
        const st = String(r.status || '').toUpperCase();
        if (!pausaViolacaoConta && (st === 'FLAGGED' || st === 'RESTRICTED' || st === 'BANNED') && !inst.pausa_automatica_ate) {
          updatePayload.pausa_automatica_ate = new Date(Date.now() + dur * 3).toISOString();
          updatePayload.pausa_automatica_motivo = `status=${st}`;
          updatePayload.estado_pool = 'pausado';
          notificarPausa = { motivo: `Status Meta = ${st} — pausa preventiva`, alcance: 'numero' };
        }

        // ===== Quarentena + recuperação automática por queda de qualidade =====
        // Número que cai para YELLOW/RED sai do pool de campanha por N dias,
        // entra em modo recuperação (aquecimento automático com os números UAZAPI
        // da pasta AQUECIMENTO) e volta com teto baixo (escada de retorno).
        const qualAnterior = String(inst.saude_quality || '').toUpperCase();
        const caiu = (qual === 'YELLOW' || qual === 'RED') && qualAnterior !== qual;
        const escada: number[] = Array.isArray(cfg?.escada_retorno) ? cfg.escada_retorno : [20, 40, 80];
        const recupAuto = cfg?.recuperacao_auto !== false;
        const msgsMin = Math.max(1, Number(cfg?.recuperacao_msgs_min_dia ?? 10));
        const msgsMax = Math.max(msgsMin, Number(cfg?.recuperacao_msgs_max_dia ?? 20));
        const msgsPiora = Math.max(1, Number(cfg?.recuperacao_msgs_dia_piora ?? 5));
        const diasGreenAlta = Math.max(1, Number(cfg?.recuperacao_dias_green_alta ?? 3));
        const hojeBrtDia = new Date(
          new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }),
        ).toISOString().slice(0, 10);

        // A saída do pool de campanha + quarentena por queda de qualidade vale
        // mesmo com a chave global "Liberar YELLOW/RED" ligada (ela só libera
        // seleção/envio manual). Liberação individual do número continua isentando.
        if (caiu && inst.qualidade_liberada_manual !== true) {
          const dias = Math.max(1, Number(cfg?.quarentena_dias ?? 7));
          const quarentenaAtual = inst.quarentena_ate ? new Date(inst.quarentena_ate).getTime() : 0;
          const novaQuarentena = Date.now() + dias * 86400000;
          if (novaQuarentena > quarentenaAtual) {
            updatePayload.quarentena_ate = new Date(novaQuarentena).toISOString();
            updatePayload.quarentena_motivo = `qualidade ${qual}`;
          }
          updatePayload.teto_escada = Number(escada[0] ?? 20);
          updatePayload.dias_green_consecutivos = 0;
          updatePayload.green_contado_dia = null;
        }

        // Inclui os números próprios com liberação manual ou antiga opção desligada.
        if (caiu && recupAuto && inst.user_id === RECUPERACAO_OWNER_ID &&
            inst.id !== RECUPERACAO_AGUARDA_DESBLOQUEIO &&
            inst.instancia_teste_aquecimento !== true && !inst.partner_client_id &&
            inst.provider === 'meta' && String(r.status).toUpperCase() === 'CONNECTED' &&
            !r.ban_info && (!restritoMeta || apenasQualidadeLimitada) && !pausaViolacaoConta &&
            !bloqueioRecuperacaoMeta(inst.pausa_automatica_motivo)) {
          const piorou = inst.recuperacao_ativa === true;
          updatePayload.recuperacao_ativa = true;
          updatePayload.recuperacao_desde = inst.recuperacao_desde || new Date().toISOString();
          updatePayload.recuperacao_msgs_meta_dia = piorou
            ? msgsPiora
            : Math.floor(msgsMin + Math.random() * (msgsMax - msgsMin + 1));
          updatePayload.recuperacao_proximo_envio_em = new Date().toISOString();
        }

        // ===== Reconciliação: YELLOW/RED que ficou fora do reaquecimento =====
        // O gatilho acima depende do instante exato da queda. Números que já
        // estavam em YELLOW/RED, que tiveram falha de leitura na hora da queda
        // ou que saíram do reaquecimento por recusa da Meta ficariam parados
        // para sempre. Aqui todo número próprio fora do verde volta ao
        // reaquecimento na checagem seguinte.
        let entrouPorVarredura = false;
        if (
          !pausaViolacaoConta && !caiu && (qual === 'YELLOW' || qual === 'RED') &&
          inst.recuperacao_ativa !== true &&
          inst.user_id === RECUPERACAO_OWNER_ID &&
          inst.id !== RECUPERACAO_AGUARDA_DESBLOQUEIO &&
          inst.instancia_teste_aquecimento !== true && !inst.partner_client_id &&
          inst.provider === 'meta' && String(r.status).toUpperCase() === 'CONNECTED' &&
          !r.ban_info && (!restritoMeta || apenasQualidadeLimitada) &&
          !bloqueioRecuperacaoMeta(inst.pausa_automatica_motivo) &&
          recupAuto
        ) {
          entrouPorVarredura = true;
          updatePayload.recuperacao_ativa = true;
          updatePayload.recuperacao_desde = inst.recuperacao_desde || new Date().toISOString();
          updatePayload.recuperacao_msgs_meta_dia = Math.floor(
            msgsMin + Math.random() * (msgsMax - msgsMin + 1),
          );
          updatePayload.recuperacao_proximo_envio_em = new Date().toISOString();
        }
        const { linhaPrevisao } = await import('../_shared/meta-recuperacao-aviso.ts');

        // ===== Volta para GREEN: conta os dias e encerra a recuperação =====
        let alertaRecuperado: string | null = null;
        let alertaProgressoGreen: { texto: string; dias: number } | null = null;
        if (leituraOk && qual === 'GREEN') {
          // Voltou de YELLOW/RED para GREEN: marca para reconferir quais
          // templates ainda faltam neste número e retomar a sincronização.
          if (qualAnterior === 'YELLOW' || qualAnterior === 'RED') {
            updatePayload.templates_resync_pendente = true;
          }
          const contadoHoje = inst.green_contado_dia === hojeBrtDia;
          const diasGreen = contadoHoje
            ? Number(inst.dias_green_consecutivos || 0)
            : Number(inst.dias_green_consecutivos || 0) + 1;
          if (!contadoHoje) {
            updatePayload.dias_green_consecutivos = diasGreen;
            updatePayload.green_contado_dia = hojeBrtDia;
          }

          const pausaPorViolacao = String(inst.pausa_automatica_motivo || '').toLowerCase().includes('account_violation');
          if (inst.recuperacao_ativa === true && diasGreen >= diasGreenAlta && !pausaPorViolacao) {
            updatePayload.recuperacao_ativa = false;
            updatePayload.recuperacao_msgs_meta_dia = null;
            updatePayload.quarentena_ate = null;
            updatePayload.quarentena_motivo = null;
            if (inst.pool_fora_manual !== true) updatePayload.estado_pool = 'ativo';
            alertaRecuperado =
              `✅ *Número recuperado — qualidade GREEN*\n\n` +
              `Número: *${inst.nome || inst.display_phone}*\n` +
              `${await linhaBmInstancia(supabase, inst)}\n` +
              `${diasGreen} dias seguidos em GREEN. Aquecimento automático encerrado; ` +
              (inst.pool_fora_manual === true
                ? `o número permanece fora do pool por decisão manual.`
                : `o número volta ao pool com teto de ${inst.teto_escada ?? escada[0] ?? 20}/dia e sobe em escada.`);
          } else if (inst.recuperacao_ativa === true && !contadoHoje) {
            // Voltou/segue em GREEN mas ainda não completou os dias necessários
            alertaProgressoGreen = {
              dias: diasGreen,
              texto:
                `🟢 *Qualidade em GREEN* (${diasGreen}/${diasGreenAlta} dias)\n\n` +
                `Número: *${inst.nome || inst.display_phone}*\n` +
                `${await linhaBmInstancia(supabase, inst)}\n` +
                (qualAnterior && qualAnterior !== 'GREEN'
                  ? `Subiu de ${qualAnterior} para GREEN na leitura da Meta; isso não comprova a causa da melhora.\n`
                  : `A leitura da Meta continua GREEN.\n`) +
                `O aquecimento continua até completar ${diasGreenAlta} dias seguidos.\n` +
                `${linhaPrevisao(qual, diasGreen, diasGreenAlta)}`,
            };
          }
        } else if (qual === 'YELLOW' || qual === 'RED') {
          updatePayload.dias_green_consecutivos = 0;
          updatePayload.green_contado_dia = null;
        }
        // Alerta imediato de degradação (1 aviso por número por dia)
        let alertaQueda: string | null = null;
        if (caiu) {
          const piorouEmRecup = inst.recuperacao_ativa === true;
          alertaQueda =
            `⚠️ *Qualidade caiu para ${qual}*\n\n` +
            `Número: *${inst.nome || inst.display_phone}*\n` +
            `${await linhaBmInstancia(supabase, inst)}\n` +
            `Antes: ${qualAnterior || 'desconhecida'} → Agora: ${qual}\n` +
            (piorouEmRecup
              ? `❗ Já estava em recuperação e piorou — volume do aquecimento reduzido para ${updatePayload.recuperacao_msgs_meta_dia}/dia. Sinal de bloqueio/denúncia real: vale revisar base e conteúdo.\n`
              : '') +
            (updatePayload.quarentena_ate
              ? `Quarentena até ${new Date(updatePayload.quarentena_ate).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })} (fora das campanhas; segue atendendo conversas recebidas).\n`
              : '') +
            (updatePayload.recuperacao_ativa
                ? `🔥 Recuperação ligada: até ${updatePayload.recuperacao_msgs_meta_dia} mensagens/dia somente para UAZAPI conectados da caixa AQUECIMENTO (08h–19h, intervalos de 20–40 min).\n`
              : `ℹ️ Aquecimento automático não está liberado para este número.\n`) +
            `Volta com teto de ${escada[0] ?? 20}/dia e sobe em escada se ficar GREEN.\n` +
            `${linhaPrevisao(qual, 0, diasGreenAlta)}`;
        }



        // ===== Auto-liberação de bloqueio real da Meta =====
        // Só devolve o número ao pool quando está realmente saudável:
        // CONNECTED, sem ban_info, qualidade GREEN, sem quarentena ativa e sem
        // restrição de envio informada pela Meta. Se o bloqueio saiu mas a
        // qualidade continua YELLOW/RED (ou a conta segue restrita), o número
        // permanece fora das campanhas e em aquecimento automático.
        const { ehMotivoBloqueioMeta, ehMotivoPagamento, ehMotivoViolacaoConta } = await import('../_shared/meta-conta-bloqueada.ts');
        const motivoAtual = String(inst.pausa_automatica_motivo || '');
        const eraBloqueioMeta = ehMotivoBloqueioMeta(motivoAtual);
        const eraPagamento = ehMotivoPagamento(motivoAtual);
        const eraViolacaoConta = ehMotivoViolacaoConta(motivoAtual);
        const semBanAgora = !r.ban_info ||
          (typeof r.ban_info === 'object' && Object.keys(r.ban_info).length === 0);
        const graphOk = !r.error && st === 'CONNECTED' && semBanAgora;
        const quarentenaAlvo = updatePayload.quarentena_ate !== undefined
          ? updatePayload.quarentena_ate
          : inst.quarentena_ate;
        const quarentenaAtiva = !!quarentenaAlvo && new Date(quarentenaAlvo).getTime() > Date.now();
        // A liberação global ignora somente a cor de qualidade; nunca pode
        // ignorar uma limitação explícita de envio retornada pela Meta.
        const saudavel = (liberacaoGlobal || qual === 'GREEN') && (!quarentenaAtiva || liberacaoGlobal) && !restritoMeta && messagingHealth.confirmed;
        const violacaoContaLiberavel = eraViolacaoConta && accountViolationReleasable({
          status: st, quality: qual, banInfo: r.ban_info,
          graphOk: graphOk && !r.waba_error && phoneResp.ok,
          quarantineActive: quarentenaAtiva, recoveryActive: inst.recuperacao_ativa === true,
          healthConfirmed: envioDisponivelConfirmado,
        });

        const liberarLimitacao3144 = conectado3144 && graphOk && !comercialBloqueado && (
          !r.limitacao_numero || ['nome', 'qualidade'].includes(String(r.limitacao_tipo || ''))
        );

        // Limitações que mencionam apenas o nome são informativas para todas as
        // instâncias. Outras limitações explícitas continuam restringindo.
        if (r.limitacao_numero && !apenasQualidadeLimitada && !limitacaoNomeInformativa && !pausaViolacaoConta && !liberarLimitacao3144) {
          updatePayload.estado_pool = 'restrita';
          updatePayload.pausa_automatica_motivo = r.limitacao_motivo;
        }

        if (liberarLimitacao3144 && !eraViolacaoConta) {
          updatePayload.pausa_automatica_ate = null;
          updatePayload.pausa_automatica_motivo = null;
          updatePayload.quarentena_ate = null;
          updatePayload.quarentena_motivo = null;
          updatePayload.estado_pool = inst.pool_fora_manual === true ? 'fora_manual' : 'ativo';
          r.liberada = inst.pool_fora_manual !== true;
          r.liberada_parcial = inst.pool_fora_manual === true;
        }

        const eraLimitacaoNumero = /nome de exibição|display name|restrição de qualidade|restricao de qualidade|restrição de envio no número|restricao de envio no numero/i.test(motivoAtual);
        // Clear only quality holds, never a simultaneous account/security/manual hold.
        if (graphOk && messagingHealth.confirmed && liberadaManual &&
            isQualityOnlyHold(motivoAtual) && !eraViolacaoConta && !notificarPausa) {
          updatePayload.pausa_automatica_ate = null;
          updatePayload.pausa_automatica_motivo = null;
          updatePayload.estado_pool = inst.pool_fora_manual === true ? 'fora_manual' : 'ativo';
          r.liberada = inst.pool_fora_manual !== true;
        }
        if (
          (eraBloqueioMeta || eraLimitacaoNumero) &&
          (!eraViolacaoConta || violacaoContaLiberavel) &&
          graphOk && (!eraPagamento || r.pagamento_status === 'confirmado') && !notificarPausa && !liberarLimitacao3144 &&
          !ehTravaRecusaPagamento(motivoAtual, inst.pausa_automatica_ate)
        ) {
          updatePayload.pausa_automatica_ate = null;
          updatePayload.pausa_automatica_motivo = null;
          const aptaComNomeSemRevisao = limitacaoNomeInformativa &&
            (qual === 'GREEN' || qual === 'UNKNOWN' || !qual) && !quarentenaAtiva;
          if (saudavel || aptaComNomeSemRevisao) {
            if (inst.pool_fora_manual === true) {
              updatePayload.estado_pool = 'fora_manual';
              r.liberada_parcial = true;
              r.fora_pool_manual = true;
            } else {
              updatePayload.estado_pool = 'ativo';
              r.liberada = true;
            }
          } else {
            // Bloqueio saiu, mas o número não está apto: fica restrito.
            updatePayload.estado_pool = 'restrita';
            updatePayload.pausa_automatica_motivo = r.limitacao_motivo;
            r.liberada_parcial = true;
          }
          r.liberada_pagamento = eraPagamento;
        }


        // Reconcile the obsolete blanket LIMITED label without clearing any independent hold.
        if (graphOk && messagingHealth.qualityLimited && !notificarPausa &&
            /^Restrição de mensagens na PHONE_NUMBER confirmada pela Meta \(LIMITED\)$/.test(motivoAtual)) {
          updatePayload.pausa_automatica_motivo = r.limitacao_motivo;
        }
        signal.throwIfAborted();
        deadline.signal.throwIfAborted();
        const { error: snapshotError } = await supabase.from('meta_whatsapp_instances').update(updatePayload).eq('id', inst.id);
        if (snapshotError) throw snapshotError;
        // Voltou de YELLOW/RED para GREEN: enfileira já os Utility obrigatórios faltantes.
        if (leituraOk && voltouParaGreen(inst.saude_quality, qual)) {
          supabase.functions.invoke('meta-templates-auditar-instancias', {
            headers: { Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}` },
            body: { auto: true, dry_run: false, instancia_id: inst.id },
          }).catch((e: unknown) => console.warn('auditoria pós-GREEN falhou', inst.id, e));
        }
        if (inst.meta_bm_id && r.whatsapp_business_manager_messaging_limit) {
          const tierTexto = String(r.whatsapp_business_manager_messaging_limit).toUpperCase();
          const matchTier = tierTexto.match(/(\d+(?:[.,]\d+)?)\s*([KM])?/);
          if (matchTier) {
            const numero = Number(matchTier[1].replace(',', '.'));
            const multiplicador = matchTier[2] === 'M' ? 1_000_000 : matchTier[2] === 'K' ? 1_000 : 1;
            const tierOficial = numero * multiplicador;
            if (Number.isFinite(tierOficial) && tierOficial > 0) {
              await supabase.from('meta_business_managers').update({
                tier_diario: tierOficial,
                atualizado_em: new Date().toISOString(),
              }).eq('id', inst.meta_bm_id).eq('tier_manual', false);
            }
          }
        }

        if (entrouPorVarredura) {
          r.reaquecimento_religado = true;
          try {
            const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
            const hojeIdem = new Date().toISOString().slice(0, 10);
            await notificarAdmin(supabase, {
              tipo: 'meta_aquecimento_religado',
              mensagem:
                `🔥 *Reaquecimento religado automaticamente*\n\n` +
                `Número: *${inst.nome || inst.display_phone}*\n` +
                `${await linhaBmInstancia(supabase, inst)}\n` +
                `Qualidade atual: ${qual}\n` +
                `Estava fora do reaquecimento e voltou pela varredura automática. ` +
                `Meta de hoje: ${updatePayload.recuperacao_msgs_meta_dia} mensagens para os números UAZAPI da caixa AQUECIMENTO (08h–19h, 20–40 min entre envios).\n` +
                `${linhaPrevisao(qual, 0, diasGreenAlta)}`,
              chaveIdempotencia: `meta_aquec_religado_${inst.id}_${hojeIdem}`,
              umaVezPorChave: true,
              destinatarios: ['5562991672674'],
            });
          } catch (e) {
            console.log('[health] aviso de religamento falhou:', String(e).slice(0, 200));
          }
        }



        if (r.liberada || r.liberada_parcial) {
          try {
            const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
            const bmLinha = await linhaBmInstancia(supabase, inst);
            const hojeBrt = new Date().toISOString().slice(0, 10);
            const aviso = releaseNotificationState({ quality: qual, readingConfirmed: leituraOk,
              previousHold: motivoAtual, poolReleased: r.liberada === true,
              manuallyOutside: inst.pool_fora_manual === true, messagingRestricted: restritoMeta });
            const titulo = aviso.event === 'manual_quality_release'
              ? 'Seleção manual liberada — qualidade não alterada'
              : 'Restrição anterior revalidada';
            const causa = aviso.event === 'manual_quality_release'
              ? 'A trava local por qualidade foi removida pela autorização de seleção manual. Isso não significa recuperação para GREEN nem desbloqueio de conta pela Meta.'
              : r.liberada_pagamento
                ? 'A Meta confirmou a regularização da restrição comercial anterior.'
                : 'A verificação atual permitiu remover a trava anterior; a qualidade é informada separadamente abaixo.';
            const mensagem = `ℹ️ *${titulo}*\n\n` +
              `Número: *${inst.nome || inst.display_phone}*\n${bmLinha}\n${causa}\n` +
              `${qualityReadingLine(qual, leituraOk, updatePayload.saude_checked_at)}\n` +
              (aviso.poolAvailable
                ? 'O número está disponível no pool conforme as permissões e limites existentes.'
                : aviso.manuallyOutside
                  ? 'O número permanece fora do pool por decisão manual.'
                  : 'O número continua fora das campanhas; há impedimentos restantes.') +
              (messagingHealth.qualityLimited
                ? '\nA Meta mantém o aviso de que a cota poderá diminuir se a qualidade não melhorar.' : '') +
              (restritoMeta ? `\nRestrição atual: ${messagingHealth.restriction}.` : '');

            await notificarAdmin(supabase, {
              tipo: 'meta_bloqueio_liberado',
              mensagem,
              chaveIdempotencia: `meta_bloqueio_liberado_${inst.id}_${r.liberada ? 'ok' : 'parcial'}_${hojeBrt}`,
              umaVezPorChave: true,
            });
          } catch (e) {
            console.log('[health] aviso de liberação falhou:', String(e).slice(0, 200));
          }
        }


        if (alertaQueda) {
          try {
            const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
            const { data: envio24h } = await supabase
              .from('meta_whatsapp_mensagens')
              .select('direcao')
              .eq('instancia_id', inst.id)
              .gte('criado_em', new Date(Date.now() - 86400000).toISOString())
              .limit(20000);
            const saidas = (envio24h || []).filter((m: any) => m.direcao === 'saida').length;
            const entradas = (envio24h || []).filter((m: any) => m.direcao === 'entrada').length;
            await notificarAdmin(supabase, {
              tipo: 'meta_queda_qualidade',
              mensagem: `${alertaQueda}\n\n📊 Últimas 24h: ${saidas} enviadas / ${entradas} recebidas`,
              chaveIdempotencia: `meta_queda_${inst.id}_${qual}_${new Date().toISOString().slice(0, 10)}`,
              umaVezPorChave: true,
            });
          } catch (e) {
            console.log('[health] alerta de queda falhou:', String(e).slice(0, 200));
          }
        }

        if (alertaProgressoGreen) {
          try {
            const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
            await notificarAdmin(supabase, {
              tipo: 'meta_qualidade_progresso_green',
              mensagem: `${alertaProgressoGreen.texto}\n${qualityReadingLine(qual, leituraOk, updatePayload.saude_checked_at)}`,
              chaveIdempotencia: `meta_green_dia${alertaProgressoGreen.dias}_${inst.id}_${hojeBrtDia}`,
              umaVezPorChave: true,
            });
          } catch (e) {
            console.log('[health] aviso de progresso GREEN falhou:', String(e).slice(0, 200));
          }
        }

        if (alertaRecuperado) {
          try {
            const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
            const { count: totalAquec } = await supabase
              .from('meta_recuperacao_log')
              .select('id', { count: 'exact', head: true })
              .eq('instancia_id', inst.id)
              .eq('status', 'enviado');
            await notificarAdmin(supabase, {
              tipo: 'meta_qualidade_recuperada',
              mensagem:
                `${alertaRecuperado}\n${qualityReadingLine(qual, leituraOk, updatePayload.saude_checked_at)}\n` +
                `📨 Total de mensagens de aquecimento enviadas por este número: ${totalAquec ?? 0}.`,
              chaveIdempotencia: `meta_recuperado_${inst.id}_${new Date().toISOString().slice(0, 10)}`,
              umaVezPorChave: true,
            });
          } catch (e) {
            console.log('[health] aviso de recuperação falhou:', String(e).slice(0, 200));
          }
        }





        if (notificarPausa) {
          try {
            const { notificarAdmin } = await import('../_shared/notificar-admin.ts');
            const chave = `meta_pausa_${inst.id}_${new Date().toISOString().slice(0,10)}`;
            await notificarAdmin(supabase, {
              tipo: 'meta_auto_pausa',
              mensagem:
                `🛑 Meta pausou número automaticamente\n\n` +
                `Número: *${inst.nome || inst.display_phone}*\n` +
                `${await linhaBmInstancia(supabase, inst)}\n` +
                `Motivo: ${notificarPausa.motivo}\n` +
                (notificarPausa.alcance === 'waba' ? `⚠️ Toda a WABA foi pausada preventivamente.\n` : '') +
                `\nRetome manualmente em Monitor de Envios → Pool Meta quando quiser.`,
              chaveIdempotencia: chave,
            });
          } catch (e) {
            console.log('[health] notificarAdmin falhou:', String(e).slice(0, 200));
          }
        }
      } catch (e) {
        r.error = e instanceof Error ? e.message : String(e);
      }
      return r;
    };

    const results = await runBoundedSync(instancias || [], verificar, (inst: any) => ({
      instancia_id: inst.id, nome: inst.nome, display_phone: inst.display_phone,
      error: 'Prazo da verificação atingido; leitura inconclusiva. O estado anterior foi preservado.',
      inconclusivo: true,
    }), CONCORRENCIA, 80_000);

    return new Response(JSON.stringify({ results, partial: results.some((r: any) => !!r.error) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'erro' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } finally {
    clearTimeout(deadlineTimer);
  }
});
