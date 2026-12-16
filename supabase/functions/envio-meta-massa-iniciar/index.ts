// Cria um job de envio em massa Meta persistente.
// O envio propriamente dito é feito pelo cron `envio-meta-massa-tick`.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { calcularJanelaEnvio } from '../_shared/metaJanelaEnvio.ts';
import { instanciasLiberadasThiago } from '../_shared/thiago-meta-override.ts';
import { isDisplayNameOrQualityRestriction, isNovoMundo3144 } from '../_shared/novo-mundo-3144.ts';
import { telefoneMeta } from '../_shared/meta-destinatario.ts';
import { aplicarCredorDoAcordo, soDigitos } from '../_shared/credor-acordo.ts';
import { classifyMessagingHealth, hasBan, isQualityOnlyHold } from '../_shared/meta-messaging-health.ts';
import { CAMPAIGN_IMAGE_BUCKET, campaignImagePathAllowed, templateHasImage, validateCampaignImageFile } from '../_shared/meta-campaign-image.ts';


const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type Cliente = {
  telefone: string;
  nome?: string;
  cpf?: string;
  atraso?: string;
  saldo?: number;
  vars?: Record<string, string>;
  credor?: string | null;
};

const DONO_ECONOMIA = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
const DIAS_MIN_MANUAL_DONO = 5;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  try {
    const auth = req.headers.get('Authorization') || '';
    const jwt = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!jwt) {
      console.error('[iniciar] recusado: sem Authorization/JWT');
      return new Response(JSON.stringify({ success: false, error: 'não autenticado' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(Deno.env.get('SUPABASE_URL') || '', serviceKey);
    const body = await req.json();
    // Chamada interna (rotinas do servidor) pode disparar em nome do dono informado.
    let user: { id: string } | null = null;
    if (jwt === serviceKey && typeof body?.asUserId === 'string') {
      user = { id: body.asUserId };
    } else {
      const { data: userData } = await supabase.auth.getUser(jwt);
      user = userData?.user ?? null;
    }
    if (!user) {
      console.error('[iniciar] recusado 401: token inválido/expirado (auth.getUser falhou)');
      return new Response(JSON.stringify({ success: false, error: 'Sessão expirada ou inválida. Saia e entre novamente para disparar.' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const template = body?.template as { id: string; nome_template: string } | undefined;
    const instanciaIds: string[] = Array.isArray(body?.instanciaIds) ? body.instanciaIds : [];
    const clientes: Cliente[] = Array.isArray(body?.clientes) ? body.clientes : [];
    const modoRajada: boolean = body?.modoRajada === true;
    const minSec = modoRajada ? 0 : Math.max(1, Number(body?.minSec ?? 30));
    const maxSec = modoRajada ? 0 : Math.max(minSec, Number(body?.maxSec ?? 90));
    // Modo RAJADA: teto de 60 msg/s por instância (margem segura abaixo dos 80 mps documentados pela Meta).
    // Ajustar via UI (slider). Modo serial mantém 10 como antes.
    const msgsPorSegundo = modoRajada
      ? Math.max(1, Math.min(60, Number(body?.msgsPorSegundo ?? 30)))
      : 10;
    const templateIdByInstance = (body?.templateIdByInstance ?? {}) as Record<string, string>;
    // Variação de templates: round-robin ou roteamento determinístico por credor.
    const templateVariantes = (Array.isArray(body?.templateVariantes) ? body.templateVariantes : []) as Array<{
      template_id: string; nome_template?: string; template_id_by_instance?: Record<string, string>;
      credor?: 'novo_mundo' | 'ume' | 'odres_cred' | null;
    }>;

    const nomeCampanha = typeof body?.nomeCampanha === 'string' ? body.nomeCampanha.trim().slice(0, 120) : null;
    const folderId: string | null = typeof body?.folderId === 'string' && body.folderId ? body.folderId : null;
    const credorCampanha: string | null = body?.credor === 'novo_mundo' || body?.credor === 'ume' || body?.credor === 'odres_cred' ? body.credor : null;
    const custo = body?.custoEstimativa && typeof body.custoEstimativa === 'object' ? body.custoEstimativa : null;
    // Agendamento: ISO UTC no futuro. Job criado como 'rodando', mas só começa em proximo_em.
    let agendarParaMs: number | null = null;
    if (typeof body?.agendarPara === 'string' && body.agendarPara) {
      const t = Date.parse(body.agendarPara);
      if (!Number.isNaN(t) && t > Date.now() + 30_000) agendarParaMs = t;
    }

    if (!template?.id) {
      console.error('[iniciar] recusado 400: template obrigatório');
      return new Response(JSON.stringify({ success: false, error: 'template obrigatório' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (instanciaIds.length === 0) {
      console.error('[iniciar] recusado 400: nenhuma instância recebida');
      return new Response(JSON.stringify({ success: false, error: 'ao menos 1 instância' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (clientes.length === 0) {
      console.error('[iniciar] recusado 400: nenhum cliente recebido');
      return new Response(JSON.stringify({ success: false, error: 'ao menos 1 cliente' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const telefoneInvalido = clientes.find((c) => !telefoneMeta(c?.telefone));
    if (telefoneInvalido) {
      return new Response(JSON.stringify({ success: false, error: `Telefone inválido: ${String(telefoneInvalido.telefone).slice(0, 30)}. Para números internacionais, informe o DDI com +.` }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Chave global "Liberar YELLOW/RED": quando ligada, vale também para CAMPANHA —
    // YELLOW, RED, UNKNOWN, qualidade nula e leitura desatualizada/falhada podem disparar.
    const { data: cfgQualidade } = await supabase
      .from('meta_envio_pool_config').select('liberar_qualidade_global').eq('id', 1).maybeSingle();
    const liberacaoQualidadeGlobal = cfgQualidade?.liberar_qualidade_global === true;
    const liberadasThiago = await instanciasLiberadasThiago(supabase, user.id, instanciaIds);
    const liberacaoTotalThiago = liberadasThiago.size > 0;

    // Consulta a Meta somente para as instâncias selecionadas e somente quando
    // a campanha começa. Isso libera bloqueios antigos já resolvidos sem uma
    // varredura contínua quando o sistema está ocioso.
    let healthResults: any[] = [];
    try {
      const healthResp = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/check-meta-instance-health`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({ instancia_ids: instanciaIds }),
        signal: AbortSignal.timeout(55_000),
      });
      const healthBody = await healthResp.json().catch(() => ({}));
      if (!healthResp.ok) throw new Error(healthBody?.error || `HTTP ${healthResp.status}`);
      healthResults = Array.isArray(healthBody?.results) ? healthBody.results : [];
    } catch (e) {
      console.error('[iniciar] revalidação Meta falhou', e);
    }

    const resultadoHealth = new Map(healthResults.map((r: any) => [r.instancia_id, r]));
    const { data: instancesRows } = await supabase
      .from('meta_whatsapp_instances')
      .select('id, nome, saude_status, saude_quality, qualidade_leitura_ok, qualidade_leitura_erro, estado_pool, pausa_automatica_ate, pausa_automatica_motivo, pool_fora_manual, instancia_teste_aquecimento')
      .in('id', instanciaIds);
    const motivos: string[] = [];
    const badIds = new Set<string>();
    for (const id of instanciaIds) {
      const r = (instancesRows || []).find((row: any) => row.id === id) as any;
      const fresh = resultadoHealth.get(id) as any;
      if (!r) {
        badIds.add(id);
        motivos.push(`${id}: instância não encontrada`);
        continue;
      }
      const rotulo = r.nome || r.id;
      if (r.instancia_teste_aquecimento === true) {
        badIds.add(id);
        motivos.push(`${rotulo}: instância de teste é exclusiva da caixa AQUECIMENTO`);
        continue;
      }
      if (r.pool_fora_manual === true && !liberadasThiago.has(id)) {
        badIds.add(id);
        motivos.push(`${rotulo}: fora do pool manualmente`);
        continue;
      }
      if (!fresh || fresh.error) {
        badIds.add(id);
        motivos.push(`${rotulo}: não foi possível confirmar a liberação na Meta${fresh?.error ? ` — ${fresh.error}` : ''}`);
        continue;
      }
      const health = classifyMessagingHealth(fresh.phone_health, fresh.waba_health);
      if (hasBan(fresh.ban_info) || !health.confirmed) {
        badIds.add(id);
        motivos.push(`${rotulo}: ${hasBan(fresh.ban_info) ? 'banimento confirmado pela Meta' : health.restriction || 'consulta de restrições incompleta — verifique a saúde e tente novamente'}`);
        continue;
      }
      if (liberadasThiago.has(id)) continue;
      const motivoPausa = String(r.pausa_automatica_motivo || '');
      const motivoLower = motivoPausa.toLowerCase();
      const pausaAtiva = !!r.pausa_automatica_ate && new Date(r.pausa_automatica_ate).getTime() > Date.now();
      const status = String(r.saude_status || fresh.status || '').toUpperCase();
      const liberar3144Conectada = isNovoMundo3144(id) && status === 'CONNECTED';
      const liberarPool3144 = liberar3144Conectada && (
        fresh?.limitacao_tipo === 'nome' || fresh?.limitacao_tipo === 'qualidade' || isDisplayNameOrQualityRestriction(motivoPausa)
      );
      if (status && status !== 'CONNECTED') {
        badIds.add(id);
        motivos.push(`${rotulo}: status ${status} confirmado pela Meta`);
        continue;
      }
      if (r.estado_pool !== 'ativo' && !isQualityOnlyHold(motivoPausa) && !liberarPool3144) {
        badIds.add(id);
        motivos.push(`${rotulo}: fora do pool${motivoPausa ? ` — ${motivoPausa}` : ''}`);
        continue;
      }
      if (pausaAtiva && !isQualityOnlyHold(motivoPausa) && !liberarPool3144) {
        badIds.add(id);
        motivos.push(`${rotulo}: bloqueio ainda ativo — ${motivoPausa || 'restrição confirmada'}`);
        continue;
      }
      if (!liberacaoQualidadeGlobal && !liberar3144Conectada) {
        const q = String(r.saude_quality || '').toUpperCase();
        if (r.qualidade_leitura_ok === false) {
          badIds.add(id);
          motivos.push(`${rotulo}: qualidade não confirmada na Meta${r.qualidade_leitura_erro ? ` — ${r.qualidade_leitura_erro}` : ''}`);
          continue;
        }
        if (q !== 'GREEN' && q !== 'UNKNOWN' && q !== '') {
          badIds.add(id);
          motivos.push(`${rotulo}: qualidade ${q} — campanha exige GREEN ou desconhecida`);
        }
      }
    }
    // A exceção do Thiago nunca amplia o escopo: somente IDs vinculados a ele
    // podem entrar no job. Isso também protege contra payload adulterado.
    let instanciaIdsFiltradas = instanciaIds.filter(
      (id) => !badIds.has(id) && (!liberacaoTotalThiago || liberadasThiago.has(id)),
    );
    if (instanciaIdsFiltradas.length === 0) {
      return new Response(JSON.stringify({
        success: false,
        error: `Nenhuma instância liberada após revalidar na Meta — ${motivos.join(' | ')}`,
        motivos,
      }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Números que JÁ estão com qualidade baixa e foram marcados de propósito:
    // só entram se o usuário confirmou o aviso de risco na tela. Eles podem
    // disparar, mas se a qualidade cair mais durante a campanha o tick os retira
    // igual a qualquer outro número.
    let instanciasRiscoAceito: string[] = liberacaoTotalThiago ? Array.from(liberadasThiago) : [];
    try {
      const { data: qRows } = await supabase
        .from('meta_whatsapp_instances')
        .select('id, nome, display_phone, saude_quality')
        .in('id', instanciaIdsFiltradas);
      const arriscadas = (qRows || []).filter((r: any) => {
        if (liberadasThiago.has(r.id)) return false;
        const q = String(r.saude_quality || '').toUpperCase();
        return q === 'YELLOW' || q === 'RED';
      });
      if (arriscadas.length > 0) {
        if (body?.riscoQualidadeConfirmado !== true) {
          // Sem confirmação: retira os números de qualidade baixa e segue com os demais.
          const idsRisco = new Set(arriscadas.map((r: any) => r.id));
          for (const r of arriscadas as any[]) {
            motivos.push(`${r.nome || r.display_phone || r.id}: qualidade ${String(r.saude_quality || '').toUpperCase()} — retirado da campanha`);
          }
          instanciaIdsFiltradas = instanciaIdsFiltradas.filter((id) => !idsRisco.has(id));
          if (instanciaIdsFiltradas.length === 0) {
            return new Response(JSON.stringify({
              success: false,
              error: `Todos os números selecionados estão com qualidade baixa — ${motivos.join(' | ')}`,
              motivos,
            }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
          }
        } else {
          instanciasRiscoAceito = Array.from(new Set([
            ...instanciasRiscoAceito,
            ...arriscadas.map((r: any) => r.id),
          ]));
        }
      }
    } catch (_) { /* não bloqueia início */ }
    const permitirQualidadeBaixa = instanciasRiscoAceito.length > 0;
    // Validação de WhatsApp durante o disparo (ligada por padrão).
    const validarNoEnvio = (body as any)?.validar_no_envio !== false;





    // Remove instâncias em quarentena por queda de qualidade
    // (ignorado quando a chave "Liberar YELLOW/RED" está ligada).
    if (!liberacaoQualidadeGlobal) {


      const { data: quarentena } = await supabase
        .from('meta_whatsapp_instances')
        .select('id, nome, quarentena_ate')
        .in('id', instanciaIdsFiltradas)
        .not('quarentena_ate', 'is', null)
        .gt('quarentena_ate', new Date().toISOString());
      const emQuarentena = new Set(
        (quarentena || [])
          .filter((r: any) => !liberadasThiago.has(r.id))
          .map((r: any) => r.id),
      );
      if (emQuarentena.size > 0) {
        instanciaIdsFiltradas = instanciaIdsFiltradas.filter((id) => !emQuarentena.has(id));
        if (instanciaIdsFiltradas.length === 0) {
          return new Response(JSON.stringify({
            success: false,
            error: 'Todas as instâncias selecionadas estão em quarentena por queda de qualidade. Selecione outras instâncias ou aguarde o fim da quarentena.',
          }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
      }
    }

    // ===== Higiene de base: remove destinatários suprimidos e blacklist =====
    // supressao_ativa -> números com falhas de entrega / sem resposta
    // blacklist_ativa -> números que pediram bloqueio pelo botão "Bloquear contato"
    // sem_whatsapp -> bloqueio obrigatório, independente das duas chaves
    let clientesEnvio = clientes;
    let suprimidos = 0;
    let bloqueadosBlacklist = 0;
    const listaBlacklist: Array<{ telefone: string; nome: string; credor: string }> = [];
    const { data: cfgPool } = await supabase
      .from('meta_envio_pool_config').select('supressao_ativa, blacklist_ativa, antirrepeticao_dias').eq('id', 1).maybeSingle();
    const supressaoAtiva = cfgPool?.supressao_ativa !== false;
    const blacklistAtiva = cfgPool?.blacklist_ativa !== false;
    {
      const sufixo = (t: string) => {
        const d = String(t || '').replace(/\D+/g, '');
        return d.length >= 8 ? d.slice(-8) : d;
      };
      const sufixos = Array.from(new Set(clientes.map((c) => sufixo(c.telefone)).filter(Boolean)));
      const bloqueados = new Set<string>();
      const blacklist = new Set<string>();
      for (let i = 0; i < sufixos.length; i += 500) {
        const { data } = await supabase
          .from('meta_destinatario_supressao')
          .select('telefone_sufixo, motivo, categoria')
          .in('telefone_sufixo', sufixos.slice(i, i + 500));
        (data || []).forEach((r: any) => {
          const categoria = String(r.categoria || '');
          const ehSemWhatsApp = categoria === 'sem_whatsapp';
          const ehBlacklist = categoria === 'blacklist' || String(r.motivo || '').startsWith('blacklist');
          if (ehSemWhatsApp) {
            blacklist.add(r.telefone_sufixo);
          } else if (ehBlacklist) {
            if (blacklistAtiva) blacklist.add(r.telefone_sufixo);
          } else if (supressaoAtiva) {
            bloqueados.add(r.telefone_sufixo);
          }
        });
      }
      if (bloqueados.size > 0 || blacklist.size > 0) {
        clientesEnvio = clientes.filter((c) => {
          const s = sufixo(c.telefone);
          if (blacklist.has(s)) {
            bloqueadosBlacklist++;
            if (listaBlacklist.length < 5000) listaBlacklist.push({
              telefone: String((c as any).telefone || ''),
              nome: String((c as any).nome || (c as any).contato_nome || ''),
              credor: String((c as any).credor || ''),
            });
            return false;
          }
          if (bloqueados.has(s)) { suprimidos++; return false; }
          return true;
        });
      }
      if (clientesEnvio.length === 0) {
        return new Response(JSON.stringify({
          success: false,
          code: 'destinatarios_bloqueados',
          error: `Todos os ${clientes.length} destinatários estão bloqueados (${bloqueadosBlacklist} na blacklist, ${suprimidos} na supressão). Nada foi enviado.`,
        }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      console.log('[iniciar] higiene de base — suprimidos:', suprimidos, 'blacklist:', bloqueadosBlacklist);
    }

    // ===== Antirrepetição: remove quem já recebeu mensagem de campanha nos últimos N dias =====
    // Protege contra disparar de novo a mesma lista (planilha antiga que ficou no campo).
    // Economia Meta: só para campanhas do login do administrador (parceiros ficam como estão).
    const ehDonoEconomia = user.id === DONO_ECONOMIA;
    const ehManual = jwt !== serviceKey;
    let diasAnti = Math.max(
      0,
      Math.min(60, Number(body?.diasAntirrepeticao ?? cfgPool?.antirrepeticao_dias ?? 1)),
    );
    const permitirReenvioRecente = body?.permitirReenvioRecente === true;
    if (ehDonoEconomia && ehManual && !permitirReenvioRecente) diasAnti = Math.max(diasAnti, DIAS_MIN_MANUAL_DONO);
    const listaRepetidos: Array<{ telefone: string; nome: string; ultimo_envio: string; campanha: string }> = [];
    if (diasAnti > 0 && !permitirReenvioRecente) {
      const sufixoDe = (t: string) => {
        const d = String(t || '').replace(/\D+/g, '');
        return d.length >= 8 ? d.slice(-8) : d;
      };
      const desde = new Date(Date.now() - diasAnti * 86400000).toISOString();
      // Carrega os enviados recentes em páginas (telefone + job) e monta o índice por sufixo.
      const recentes = new Map<string, { ts: string; job: string }>();
      const PAGE = 1000;
      for (let from = 0; from < 200000; from += PAGE) {
        const { data, error } = await supabase
          .from('envio_meta_job_item')
          .select('telefone, processado_em, job_id')
          .eq('status', 'enviado')
          .gte('processado_em', desde)
          .order('processado_em', { ascending: false })
          .range(from, from + PAGE - 1);
        if (error) { console.error('[iniciar] antirrepeticao consulta falhou', error); break; }
        for (const r of (data || []) as any[]) {
          const s = sufixoDe(r.telefone);
          if (s && !recentes.has(s)) recentes.set(s, { ts: r.processado_em, job: r.job_id });
        }
        if (!data || data.length < PAGE) break;
      }
      if (recentes.size > 0) {
        const nomeJob = new Map<string, string>();
        const antes = clientesEnvio.length;
        clientesEnvio = clientesEnvio.filter((c) => {
          const hit = recentes.get(sufixoDe(c.telefone));
          if (!hit) return true;
          if (listaRepetidos.length < 5000) listaRepetidos.push({
            telefone: String((c as any).telefone || ''),
            nome: String((c as any).nome || ''),
            ultimo_envio: hit.ts,
            campanha: hit.job,
          });
          return false;
        });
        const removidos = antes - clientesEnvio.length;
        console.log('[iniciar] antirrepeticao — removidos:', removidos, 'janela:', diasAnti, 'dias');
        if (clientesEnvio.length === 0) {
          return new Response(JSON.stringify({
            success: false,
            code: 'contatos_repetidos',
            error: `Todos os ${antes} contatos desta lista já receberam mensagem nos últimos ${diasAnti} dia(s). Confira se a planilha importada é a correta — nada foi enviado.`,
            ignorados_repetidos: removidos,
          }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        // Preenche nome da campanha de origem para exibição no detalhe.
        try {
          const jobIds = Array.from(new Set(listaRepetidos.map((r) => r.campanha))).slice(0, 200);
          if (jobIds.length > 0) {
            const { data: jrows } = await supabase
              .from('envio_meta_job').select('id, nome_campanha').in('id', jobIds);
            for (const j of (jrows || []) as any[]) nomeJob.set(j.id, j.nome_campanha || '');
            for (const r of listaRepetidos) r.campanha = nomeJob.get(r.campanha) || r.campanha;
          }
        } catch (_) { /* exibição apenas */ }
      }
    } else if (permitirReenvioRecente) {
      console.log('[iniciar] antirrepeticao — reenvio recente autorizado explicitamente pelo usuário');
    }



    // ===== Economia Meta (só admin): pausa quem recebeu 6+ mensagens em 30 dias sem responder
    // e números cujas 2 últimas mensagens nunca foram entregues. Acordos ativos nunca são cortados.
    let economiaRespiro = 0, economiaInativos = 0;
    if (ehDonoEconomia && !permitirReenvioRecente && clientesEnvio.length > 0) {
      const suf = (t: string) => String(t || '').replace(/\D+/g, '').slice(-8);
      try {
        const corte = new Set<string>();
        const marca: Record<string, 'r' | 'i'> = {};
        const todos = Array.from(new Set(clientesEnvio.map((c) => suf(c.telefone)).filter((x) => x.length === 8)));
        for (let i = 0; i < todos.length; i += 5000) {
          const { data, error } = await supabase.rpc('economia_meta_filtrar', { p_sufixos: todos.slice(i, i + 5000) });
          if (error) { console.error('[iniciar] economia falhou (segue sem cortar)', error.message); break; }
          for (const x of ((data as any)?.respiro || []) as string[]) { corte.add(x); marca[x] = 'r'; }
          for (const x of ((data as any)?.inativos || []) as string[]) { corte.add(x); if (!marca[x]) marca[x] = 'i'; }
        }
        if (corte.size > 0) {
          const restantes = clientesEnvio.filter((c) => !corte.has(suf(c.telefone)));
          if (restantes.length > 0) {
            for (const c of clientesEnvio) {
              const m = marca[suf(c.telefone)];
              if (m === 'r') economiaRespiro++; else if (m === 'i') economiaInativos++;
            }
            clientesEnvio = restantes;
          }
        }
        console.log('[iniciar] economia — respiro:', economiaRespiro, 'inativos:', economiaInativos);
      } catch (e) { console.error('[iniciar] economia erro (segue sem cortar)', e); }
    }

    // Trava anti-gasto: bloqueia envio em massa de templates MARKETING (custo ~7x utility).
    // Verifica todos os template_ids (por instância + o principal).
    const allTemplateIds = Array.from(new Set([
      template.id,
      ...Object.values(templateIdByInstance || {}).filter(Boolean) as string[],
      ...templateVariantes.flatMap((v) => [
        v?.template_id,
        ...Object.values(v?.template_id_by_instance || {}),
      ]).filter(Boolean) as string[],
    ]));

    const { data: tplCats } = await supabase
      .from('meta_whatsapp_templates')
      .select('id, nome_template, idioma, categoria, variaveis')
      .in('id', allTemplateIds);
    const imageChoices = new Map<string, string>();
    for (const c of clientesEnvio) {
      const path = c.vars?._campaign_image_path;
      if (!path) continue;
      if (!campaignImagePathAllowed(path, user.id)) throw new Error('Você não tem acesso à imagem desta campanha.');
      const key = c.vars?._campaign_image_template;
      const matching = (tplCats || []).filter((t: any) => `${t.nome_template}|${t.idioma}` === key);
      if (!matching.length || matching.some((t: any) => !templateHasImage(t))) throw new Error('A imagem não corresponde a um template com cabeçalho de imagem.');
      imageChoices.set(path, key || '');
    }
    if (imageChoices.size > 1) throw new Error('Escolha apenas uma imagem para esta campanha.');
    for (const path of imageChoices.keys()) {
      const authorized = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_ANON_KEY') || '', { global: { headers: { Authorization: auth } } });
      const { data: file, error } = await authorized.storage.from(CAMPAIGN_IMAGE_BUCKET).download(path);
      if (error || !file) throw new Error('Não foi possível acessar a imagem desta campanha.');
      const invalid = validateCampaignImageFile(file.type, file.size);
      if (invalid) throw new Error(invalid);
    }
    const marketing = (tplCats || []).find(
      (t: any) => String(t.categoria || '').toUpperCase() === 'MARKETING',
    );
    if (marketing) {
      console.error('[iniciar] recusado 400: template MARKETING', marketing.nome_template);
      return new Response(JSON.stringify({
        success: false,
        error: `Envio bloqueado: template "${marketing.nome_template}" é categoria MARKETING (cobrado como marketing pela Meta, ~7x mais caro que utility). Use apenas templates UTILITY para envio em massa.`,
      }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }


    // Múltiplas campanhas simultâneas são permitidas: NÃO cancelar jobs anteriores.
    // Cada job roda no seu próprio loop de tick e o pick-meta-instance respeita cota/health por instância.



    // Nomes das instâncias (para preencher no item quando modo rajada)
    const { data: instNamesRows } = await supabase
      .from('meta_whatsapp_instances')
      .select('id, nome, display_phone')
      .in('id', instanciaIdsFiltradas);
    const nomeById = new Map<string, string>();
    for (const r of (instNamesRows || []) as any[]) {
      nomeById.set(r.id, r.nome || r.display_phone || r.id);
    }

    // Limpa pausas residuais de rate limit herdadas de campanhas anteriores
    // para que a nova campanha comece a enviar imediatamente. NÃO mexemos em
    // pausa_automatica_ate quando o motivo for status=BANNED/FLAGGED/RESTRICTED
    // — essa é uma pausa legítima da Meta.
    try {
      await supabase
        .from('meta_whatsapp_instances')
        .update({ rate_limit_ate: null, rajada_taxa_atual: null })
        .in('id', instanciaIdsFiltradas);
    } catch (_) { /* não bloqueia início */ }

    // Janela de envio: dentro do horário o job já arranca no primeiro tick; fora dele
    // agenda exatamente para a abertura da janela (sem backoff fixo de 10 min).
    const janela = await calcularJanelaEnvio(supabase);
    let proximoEmInicial = janela.aberta
      ? new Date().toISOString()
      : new Date(Date.now() + janela.esperaMs).toISOString();
    let statusMotivoInicial: string | null = janela.aberta
      ? null
      : `Aguardando abertura da janela de envio (${janela.aberturaBrtLabel} BRT)`;
    if (agendarParaMs) {
      // Agendado: nunca antes da data escolhida. Se cair fora da janela, o tick
      // reagenda para a próxima abertura quando o horário chegar.
      proximoEmInicial = new Date(agendarParaMs).toISOString();
      statusMotivoInicial = `Campanha agendada para ${new Date(agendarParaMs).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })} (BRT)`;
    }

    const { data: job, error: jobErr } = await supabase
      .from('envio_meta_job')
      .insert({
        user_id: user.id,
        status: 'rodando',
        template_id: template.id,
        template_nome: template.nome_template,
        template_id_by_instance: templateIdByInstance,
        template_variantes: templateVariantes,

        instancia_ids: instanciaIdsFiltradas,
        min_seg: minSec,
        max_seg: maxSec,
        total: clientesEnvio.length,
        proximo_em: proximoEmInicial,
        status_motivo: statusMotivoInicial,
        nome_campanha: nomeCampanha,
        modo_rajada: modoRajada,
        msgs_por_segundo: msgsPorSegundo,
        folder_id: folderId,
        credor: credorCampanha,
        permitir_qualidade_baixa: permitirQualidadeBaixa,
        validar_no_envio: validarNoEnvio,

        instancias_risco_aceito: instanciasRiscoAceito,
        bloqueados_blacklist: listaBlacklist,
        dias_antirrepeticao: diasAnti,
        permitir_reenvio_recente: permitirReenvioRecente,
        ignorados_repetidos: listaRepetidos,
        custo_total_contatos: custo ? Math.max(0, Number(custo.total) || 0) : null,
        custo_cobrados: custo ? Math.max(0, Number(custo.cobrados) || 0) : null,
        custo_gratis: custo ? Math.max(0, Number(custo.gratis) || 0) : null,
        custo_categoria: custo ? String(custo.categoria || '').slice(0, 30) : null,
        custo_preco_usd: custo ? Math.max(0, Number(custo.precoUsd) || 0) : null,
        custo_usd: custo ? Math.max(0, Number(custo.usd) || 0) : null,
        custo_brl: custo ? Math.max(0, Number(custo.brl) || 0) : null,
        custo_fx_rate: custo ? Math.max(0, Number(custo.fxRate) || 0) : null,

      })


      .select('id')
      .single();
    if (jobErr) { console.error('[iniciar] insert job falhou', jobErr); throw jobErr; }
    console.log('[iniciar] job criado', job.id, 'clientes:', clientesEnvio.length, 'instancias:', instanciaIdsFiltradas.length, 'folder:', folderId);

    // Insere itens em lotes de 500 para não estourar payload.
    // Em modo rajada: pré-atribui instância em round-robin para permitir workers paralelos.
    // Credor do acordo ativo (por CPF) prevalece sobre o credor da planilha.
    const empresaPorCpf = new Map<string, Set<string>>();
    const telefonesConfirmadosPorCpf = new Map<string, Set<string>>();
    const confirmarTelefone = (cpfRaw: unknown, telefoneRaw: unknown) => {
      const cpf = soDigitos(cpfRaw);
      const suf = soDigitos(telefoneRaw).slice(-8);
      if (cpf.length !== 11 || suf.length !== 8) return;
      if (!telefonesConfirmadosPorCpf.has(cpf)) telefonesConfirmadosPorCpf.set(cpf, new Set());
      telefonesConfirmadosPorCpf.get(cpf)!.add(suf);
    };
    {
      const cpfs = [...new Set(clientesEnvio.map((c: any) => soDigitos(c.cpf)).filter((d) => d.length === 11))];
      const fmt = (d: string) => `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
      for (let k = 0; k < cpfs.length; k += 300) {
        const lote = cpfs.slice(k, k + 300);
        const [{ data: acs, error: acErr }, { data: carteira, error: cartErr }] = await Promise.all([
          supabase.from('acordos').select('cliente_cpf, empresa, cliente_telefone').eq('status', 'ativo')
            .in('cliente_cpf', [...lote, ...lote.map(fmt)]),
          supabase.from('ume_carteira_clientes').select('cpf, telefone, telefones').in('cpf', lote),
        ]);
        if (acErr) console.error('[iniciar] credor por acordo falhou', acErr);
        if (cartErr) console.error('[iniciar] confirmação da carteira falhou', cartErr);
        for (const a of acs || []) {
          confirmarTelefone(a.cliente_cpf, a.cliente_telefone);
          if (a.empresa) {
            const d = soDigitos(a.cliente_cpf);
            if (!empresaPorCpf.has(d)) empresaPorCpf.set(d, new Set());
            empresaPorCpf.get(d)!.add(a.empresa);
          }
        }
        for (const c of carteira || []) {
          confirmarTelefone(c.cpf, c.telefone);
          for (const t of c.telefones || []) confirmarTelefone(c.cpf, t);
        }
      }
    }
    const CHUNK = 500;
    for (let i = 0; i < clientesEnvio.length; i += CHUNK) {
      const slice = clientesEnvio.slice(i, i + CHUNK).map((c0, idx) => {
        const c = aplicarCredorDoAcordo(c0 as any, empresaPorCpf.get(soDigitos((c0 as any).cpf))) as typeof c0;
        const globalIdx = i + idx;
        const instId = modoRajada
          ? instanciaIdsFiltradas[globalIdx % instanciaIdsFiltradas.length]
          : null;
        const credorItem = (c.credor === 'novo_mundo' || c.credor === 'ume' || c.credor === 'odres_cred') ? c.credor : credorCampanha;
        // Pré-resolve o template do credor da linha (quando a instância já é conhecida).
        let tplResolvido: string | null = null;
        if (instId && (credorItem === 'ume' || credorItem === 'novo_mundo' || credorItem === 'odres_cred')) {
          const v = templateVariantes.find((x) => x?.credor === credorItem);
          if (v) tplResolvido = v.template_id_by_instance?.[instId] || v.template_id || null;
        }
        return {
          job_id: job.id,
          ordem: globalIdx,
          telefone: telefoneMeta(c.telefone),
          nome: c.nome ?? null,
          cpf: c.cpf ?? null,
          atraso: c.atraso ?? null,
          saldo: c.saldo ?? null,
          vars: c.vars && Object.keys(c.vars).length > 0 ? c.vars : {},
          status: 'pendente',
          instancia_id: instId,
          instancia_nome: instId ? (nomeById.get(instId) ?? null) : null,
          variante_idx: templateVariantes.length > 1 ? globalIdx % templateVariantes.length : 0,
          credor: credorItem,
          template_id_resolvido: tplResolvido,
        };
      });


      const { error } = await supabase.from('envio_meta_job_item').insert(slice);
      if (error) throw error;
    }

    // Grava o vínculo telefone -> CPF (só CPF real de 11 dígitos) para o relatório
    // diário de acionamentos conseguir atribuir o disparo à carteira do credor.
    try {
      const pares = clientesEnvio
        .filter((c: any) => {
          const cr = ['ume', 'odres_cred'].includes(c.credor) ? c.credor : credorCampanha;
          if (user.id !== 'ee649720-b8ce-47a2-859e-100a3a9ae6bb' || !['ume', 'odres_cred'].includes(cr)) return true;
          const cpf = soDigitos(c.cpf);
          const suf = soDigitos(c.telefone).slice(-8);
          return telefonesConfirmadosPorCpf.get(cpf)?.has(suf) === true;
        })
        .map((c: any) => ({ telefone: c.telefone, cpf: String(c.cpf ?? '').replace(/\D/g, ''), origem: 'mailing' }))
        .filter((p: any) => p.cpf.length === 11 && p.telefone);
      for (let i = 0; i < pares.length; i += 1000) {
        await supabase.rpc('acionamento_vincular_telefone_cpf', { _pares: pares.slice(i, i + 1000) });
      }
      console.log('[iniciar] vinculos telefone->cpf gravados:', pares.length);
    } catch (e) {
      console.error('[iniciar] falha ao gravar vinculos telefone->cpf', e);
    }

    // Agendada: nada é disparado agora. O tick agendado assume quando proximo_em vencer.
    if (agendarParaMs) {
      console.log('[iniciar] job agendado', job.id, 'para', new Date(agendarParaMs).toISOString());
      return new Response(JSON.stringify({ success: true, job_id: job.id, agendado_para: new Date(agendarParaMs).toISOString(), instancias_removidas: motivos }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (modoRajada) {
      // Dispara um worker paralelo POR INSTÂNCIA — cada worker envia em rajada.
      for (const instId of instanciaIdsFiltradas) {
        fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/envio-meta-massa-burst`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
          },
          body: JSON.stringify({ job_id: job.id, instancia_id: instId }),
        }).catch(() => {});
      }
      return new Response(JSON.stringify({ success: true, job_id: job.id, modo: 'rajada', instancias_removidas: motivos }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Um único tick inicial. Os próximos são acionados pelo agendamento somente
    // quando proximo_em vencer; não há worker dormindo nem chamada duplicada.
    fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/envio-meta-massa-tick`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify({ job_id: job.id }),
    }).catch(() => {});

    return new Response(JSON.stringify({ success: true, job_id: job.id, ignorados_repetidos: listaRepetidos.length, economia_respiro: economiaRespiro, economia_inativos: economiaInativos, instancias_removidas: motivos }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('[envio-meta-massa-iniciar]', e);
    return new Response(JSON.stringify({ success: false, error: e instanceof Error ? e.message : 'erro' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
