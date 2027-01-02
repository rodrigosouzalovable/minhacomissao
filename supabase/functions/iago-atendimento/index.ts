import { PERGUNTA_DATA_REPESCAGEM, DATA_INVALIDA_REPESCAGEM, DATA_FORA_REPESCAGEM, CONFIRMAR_PEDIDO_REPESCAGEM, contextoRepescagemAtual, diaPedidoRepescagem, recuperarPedidoRepescagem, extrairDataRepescagem, pedidoAlteracaoRepescagem, dataPermitidaRepescagem, executarAlteracaoRepescagem } from './repescagem-data.ts';
import { propostaAtualIago, conduzirNegociacao, orientarDesbloqueioNegociacao, termosEntregues, type TermosNegociacao } from './negociacao-condicao.ts';
import { opcoesNegociacaoIago } from '../_shared/iago-opcoes.ts';
import { propostaAindaAtual } from './proposta-atual.ts';
import { escolhaDiretaNegociacao } from './escolha-direta.ts';
import { principalExatoIago } from '../_shared/iago-principal.ts';
import { confirmacaoAindaAtual, perguntaNeutraSemAlteracao } from '../_shared/iago-confirmacao-atual.ts';
import { textoRepetido, ehEventoSistema } from '../_shared/iago-anti-repeticao.ts';
import { escolhaAcimaTetoIago, textoAcimaTetoIago, limitarPropostaPreviaIago, MENSAGEM_LIMITE_IAGO } from '../_shared/limite-negociacao.ts';
import { decidirNegociacaoData, dataClienteNaNegociacao, fecharNegociacaoAutorizada, assuntoNegociacao, lembretePendencia, escolhaComEvidencia, pedidoOpcoes, correcaoPagamentoVista, aceiteNegociacao, aceiteFormaPagamento, ehDuvidaPeriodicidadeParcelas, RESPOSTA_PERIODICIDADE_PARCELAS } from './negociacao-data.ts';
import { esperaHumanaProtegida, registrarEsperaHumana } from '../_shared/iago-espera-humana.ts';
import { perguntaSobreGolpe, respostaLinkOficial } from '../_shared/iago-link-oficial.ts';
import { alegaPagamentoRealizado, reabrePagamento, decidirProtecao, encerrarProtecao, qualificacoesProtecao } from '../_shared/iago-protecao.ts';
import { garantirEstadoPix } from './estado-pix.ts';
import { resolverCredorPix } from '../_shared/iago-credor-pix.ts';
import { dispensarRespostaReaquecimento } from '../_shared/reaquecimento-dispensa.ts';
import { credorPixData, pedidoPixData, dataPix, decidirPixTurno, entradasTurnoPix, pedidoPixNoTurno, executarPixData, respostaLembreteImediata, type EtapaPix } from './pix-data.ts';
import { ehCredorNovoMundo, orientarBoletoNovoMundo, aplicarPrazoNovoMundo, REGRA_PROMPT_NOVO_MUNDO, RESPOSTA_NOVO_MUNDO_ENCERRADO } from '../_shared/novo-mundo-prazo.ts';
import { finalizaNegociacaoHumana } from '../_shared/negociacao-humana.ts';
import { escolhaConfiavel } from '../_shared/escolha-segura.ts';
import { ehPerguntaDesbloqueio, respostaDesbloqueioCredor, respostaRelatoBloqueio, ehRecusaProposta, ofereceuCondicaoMaxima, ehRespostaCurtaNeutra, textoEncerramentoRecusa, MARCA_ENCERRAMENTO } from '../_shared/iago-recusa-desbloqueio.ts';
import { escolhaPorNumeroDaProposta, opcoesDaProposta, escolhaParceladoUnico } from '../_shared/escolha-numero.ts';
import { deveIagoAssumirForaHorario, iagoAtendeEtiquetaFuncionario, assumirPlantaoPadrao, transferenciaAntigaDoBotao } from '../_shared/iago-plantao-noturno.ts';
import { ehSaidaHumana, iagoPodeResponder, entradaAtendidaPorHumano } from '../_shared/iago-pode-responder.ts';
import { aplicarEtiquetaRodrigo } from '../_shared/etiqueta-portal-avista.ts';
import { decidirParada } from '../_shared/vendas-encerramento.ts';
import { estadoAtendimentoIcred } from '../_shared/icred-atendimento.ts';
import { FOLDER_USA_B2B_INBOX, promptVendasUsa, idiomaClienteUsa, precisaReexplicarIdiomaUsa, fallbackVendasUsa } from '../_shared/vendas-usa.ts';
import { FOLDER_COBRANCA_B2B_INBOX, promptVendasCobranca, FALLBACK_COBRANCA } from '../_shared/vendas-cobranca.ts';
import { FOLDER_LIMPA_NOME_INBOX, promptVendasLimpaNome, FALLBACK_LIMPA_NOME } from '../_shared/vendas-limpa-nome.ts';
import { notificarAdmin } from '../_shared/notificar-admin.ts';
// IAGO — atendente da caixa PADRÃO por rodízio e de toda entrada UAZAPI da AQUECIMENTO.
// Na PADRÃO pode escalar; na AQUECIMENTO responde curto, sem humano e sem follow-up.
import { requireCaller, mask } from '../_shared/auth-guard.ts';
import { borrowerIdSftp } from '../_shared/ume-carteira.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.88.0';
import {
  corsHeaders, json, fmtBRL, soDigitos, primeiroNome, cpfFormatado, agoraSP, sleep,
  ehOptOut, ehNumeroErrado, ehContextoNegociacao, ehFalecido, ehPedidoAtendenteHumano, MSG_FALECIDO, suprimirDestinatario, extrairDoc, carregarConfig, perfilIago, iagoAtendeCaixa, etiquetasAtendente, temAtendenteHumanoNoTelefone,
  avisarEmergencia as avisarEmergenciaBase, etiquetarAguardandoHumano as etiquetarAguardandoHumanoBase, etiquetarAcordoFechado, enviarTexto as enviarTextoBase, resolverTelefone, calcularProposta, chamarIA, extrairJson,
  classificarDataPagamento, detectarEscolha, respostaPagamentoHoje, contextoDataHoje,
  carregarQualificacoesDisponiveis, qualificarConversa, type QualificacaoIA,
  nomePerfilConfiavel, nomeClienteConfiavel, extrairNomeInformado, nomeDeSaudacaoEnviada, ehConfirmacaoIdentidade, resolverCredorConversa, credorDasMensagensEnviadas, garantirAcolhimentoNatural, FOLDER_AQUECIMENTO_INBOX, FOLDER_BLACK_FRIDAY_INBOX,
  ehPropostaPortal,
} from '../_shared/iago.ts';
import { consultarUme, propostaDaUme } from '../_shared/ume-desconto.ts';
import { detectarPropostaPreviaNoHistorico, type PropostaPrevia } from '../_shared/proposta-previa.ts';
import { ehBotaoQueroBoleto, ehBotaoSegundaVia, credorBoletoAutomatico, vencimentoDiaUtil, valorParcelaAcordo, valorCompativelComParcela } from '../_shared/boleto-imediato.ts';
import { contaUmeDaInstancia, alvoUme } from '../_shared/ume-conta.ts';
import { atenderRespostaCadastral } from '../_shared/recuperacao-cadastral-resposta.ts';
import { efetivarAcordoIago, mensagemAcordoIago, mensagemPosPixIago } from '../_shared/iago-acordo-auto.ts';
import { gerarBoletoCpf } from '../_shared/ume-cobranca.ts';
import { dadosPropostaNegociacaoAtendente, ehBotaoFalarAtendente, textoPropostaAtendente, acolhimentoBotaoAtendente } from '../_shared/iago-proposta-atendente.ts';
import { lerPropostaPortalIago } from './proposta-portal.ts';
import { faixaPrefixoTelefone } from './telefone-prefixo.ts';
import { processarPropostaPortalPlantao } from './proposta-portal-handler.ts';
import { retomarAdmin } from './retomada-admin.ts';
import { portalConfirmadoAtual } from './retomada-confirmacao.ts';
import { contextoNegociacaoPix } from './aceite-pix.ts';
import { avisarFalhaPagamentoIago, erroEntregaPagamento, enviarPagamentoComprovado } from '../_shared/iago-falha-pagamento.ts';


// Pedido explícito de boleto/PIX/segunda via (não confundir com "quero pagar"
// genérico, que pode estar no meio da negociação de parcelamento).
const ehPedidoBoleto = (t: string) =>
  /(boleto|\bpix\b|c[oó]digo de barras|linha digit[aá]vel|segunda via|2ª via)/i.test(t);

const hojeSP = () => agoraSP().toISOString().slice(0, 10);

function blocoConhecimento(itens: any[], tipo: string) {
  return itens
    .filter((i) => i.tipo === tipo && i.ativo !== false)
    .map((i) => `- ${i.gatilho ? `[${i.gatilho}] ` : ''}${i.conteudo}`)
    .join('\n');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  const __caller = await requireCaller(req, { user: 'admin' });
  if (__caller instanceof Response) return __caller;

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const acaoAdmin = await req.clone().json().catch(() => ({}));
  if (['listar_negociacoes_abertas', 'retomar_negociacao'].includes(acaoAdmin.acao)) {
    if (__caller.kind !== 'user' || __caller.userId !== 'ee649720-b8ce-47a2-859e-100a3a9ae6bb') return json({ error: 'Somente o proprietário' }, 403);
    try { return json(await retomarAdmin(supabase, acaoAdmin)); }
    catch (e) { console.error('[IAGO retomada] leitura ou operação inconclusiva', String(e)); return json({ error: 'Retomada inconclusiva; não repetir operação financeira.' }, 500); }
  }

  // Resgate manual (admin): reprocessa uma lista de entradas pendentes, uma por vez.
  try {
    const corpo = await req.clone().json().catch(() => ({}));
    const lote = Array.isArray((corpo as any)?.reprocessar) ? (corpo as any).reprocessar.slice(0, 60) : null;
    if (lote) {
      const out: unknown[] = [];
      const tarefa = (async () => { for (const it of lote) {
        const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/iago-atendimento`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}` },
          body: JSON.stringify({ contato_id: it.contato_id, entrada_id: it.entrada_id, texto: it.texto }),
        });
        out.push({ c: it.contato_id, r: (await r.text()).slice(0, 160) });
        await sleep(1000 + Math.floor(Math.random() * 2000));
      }
      console.log('[IAGO] resgate concluído', JSON.stringify(out)); })();
      // @ts-ignore EdgeRuntime existe no runtime
      if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(tarefa); else await tarefa;
      return json({ success: true, agendados: lote.length });
    }
  } catch (_) { /* segue fluxo normal */ }

  // Trava adquirida nesta execução — liberada mesmo se algo falhar no meio (ver catch final).
  let travaContatoId: string | null = null;
  let travaEntradaId: string | null = null;

  let modoAquecimento = false;
  let modoVendas = false;
  let mercadoUsa = false;
  let mercadoCobranca = false;
  let mercadoLimpaNome = false;
  let modoCaixaPadrao = false;
  const etiquetarAguardandoHumano = async (sb: any, contatoId: string) => {
    if (modoAquecimento) {
      console.log('[IAGO] modo aquecimento — não escala para humano', { contatoId });
      return;
    }
    return await etiquetarAguardandoHumanoBase(sb, contatoId);
  };
  const avisarEmergencia = async (sb: any, mensagem: string, contatoId?: string) => {
    if (modoAquecimento) return;
    return await avisarEmergenciaBase(sb, mensagem, contatoId);
  };
  /** No aquecimento a conversa nunca fica travada esperando humano. */
  const travaHumano = () => !modoAquecimento;


  try {
    const body = await req.json().catch(() => ({}));
    const { contato_id, texto, entrada_id, simular } = body || {};
    // Avisos automáticos do WhatsApp (permissão de ligação, mensagem apagada) não são fala do cliente.
    if (ehEventoSistema(texto)) return json({ success: true, skipped: 'aviso automático do WhatsApp', enviadas: 0 });


    const cfg = await carregarConfig(supabase);
    if (!cfg) return json({ success: false, skipped: 'sem configuração' });

    const { data: conhecimento } = await supabase
      .from('iago_conhecimento').select('tipo, gatilho, conteudo, ativo').eq('ativo', true);
    const itens = (conhecimento || []) as any[];

    // ===== Modo simulação (botão "Testar" no painel) — não envia nada =====
    if (simular) {
      const resposta = await gerarResposta({
        cfg, itens, historico: [], texto: String(simular), proposta: null, temAcordo: false,
        nomeCliente: '', primeiroToque: true,
      });
      return json({ success: true, simulacao: resposta });
    }

    if (!contato_id) return json({ success: false, error: 'contato_id é obrigatório' }, 400);
    if (!entrada_id) return json({ success: false, error: 'entrada_id é obrigatório' }, 400);
    if (!cfg.ativo) return json({ success: false, skipped: 'IAGO desligado' });

    const iago = await perfilIago(supabase, cfg);
    if (!iago?.id) return json({ success: false, skipped: 'usuário do IAGO não encontrado' });

    // ===== Contato / caixa =====
    const { data: contato } = await supabase
      .from('meta_whatsapp_contatos')
      .select('id, instancia_id, telefone, bsuid, nome, nome_perfil, cpf, cpf_confirmado_em, cpf_confirmado_origem, folder_id, credor, origem_aquecimento, user_id')
      .eq('id', contato_id)
      .maybeSingle();
    if (!contato) return json({ success: false, error: 'contato não encontrado' }, 404);
    if (soDigitos(String(contato.cpf || '')) === '01694121720') return json({ success: true, skipped: 'CPF bloqueado' });

    // Explicit preparation-only boundary: never send, use AI or consult debt data here.
    const estadoIcred = estadoAtendimentoIcred(contato.folder_id);
    if (estadoIcred && !estadoIcred.ativo) {
      return json({ success: true, skipped: estadoIcred.motivo });
    }

    // Cadastral flow must never enter free-form AI or follow-up, even after acknowledgement.
    if (['recuperacao_cadastral', 'recuperacao_novo_mundo'].includes(String(contato.origem_aquecimento))) {
      const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      if (token !== Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')) return json({ error: 'Atendimento interno obrigatório' }, 403);
    }
    if (await atenderRespostaCadastral(supabase, contato, String(texto || ''))) {
      return json({ success: true, cadastral: true });
    }

    if (dispensarRespostaReaquecimento(contato.origem_aquecimento, true)) return json({ success: true, skipped: 'reaquecimento sem resposta necessária' });

    mercadoUsa = (contato as any).folder_id === FOLDER_USA_B2B_INBOX;
    mercadoCobranca = (contato as any).folder_id === FOLDER_COBRANCA_B2B_INBOX;
    mercadoLimpaNome = (contato as any).folder_id === FOLDER_LIMPA_NOME_INBOX;
    modoVendas = (contato as any).folder_id === FOLDER_BLACK_FRIDAY_INBOX || mercadoUsa || mercadoCobranca || mercadoLimpaNome;
    // Leads do Google Maps usados no aquecimento não são atendidos pelo IAGO (exceto na BLACK FRIDAY).
    if (!modoVendas && String((contato as any).origem_aquecimento || '') === 'lead_google_maps') {
      return json({ success: false, skipped: 'lead de aquecimento (Google Maps)' });
    }

    const folderId = (contato as any).folder_id ?? null;
    // BLACK FRIDAY reaproveita o modo sem escalada/sem trava humana, com roteiro de vendas.
    modoAquecimento = folderId === FOLDER_AQUECIMENTO_INBOX || modoVendas;
    // PADRÃO e caixas personalizadas onde o IAGO foi marcado como atendente
    // funcionam igual: rodízio, respostas e transferência para humanos da mesma caixa.

    // ===== Credor da conversa: cabeçalho da conversa > credor único ativo da caixa =====
    const credorResolvido = await resolverCredorConversa(
      supabase,
      (contato as any).folder_id ?? null,
      (contato as any).credor ?? null,
    );
    let credorCaixa = credorResolvido.nome;
    let credorAmbiguo = credorResolvido.ambiguo;


    // Reuse persistent payment dialogue and resolve creditor from bounded owner-scoped evidence.
    let { data: estadoPix, error: erroEstadoPix } = await supabase.from('iago_conversa_estado')
      .select('*').eq('contato_id', contato_id).maybeSingle();
    if (erroEstadoPix) throw erroEstadoPix;
    estadoPix = await garantirEstadoPix(supabase, contato_id, contato.telefone || '', estadoPix);
    if (!modoAquecimento && !modoVendas && esperaHumanaProtegida(estadoPix)) {
      return json({ success: true, skipped: 'conferência humana pendente', enviadas: 0 });
    }
    const etapaPix = (estadoPix?.contexto?.pix_data_etapa || null) as EtapaPix;
    const textoEntrada = String(texto || '');
    let propostaPortalAtual = lerPropostaPortalIago(textoEntrada);
    let entradasPix = textoEntrada ? [textoEntrada] : [];
    const podeTerContextoPix = !modoAquecimento && !modoVendas;
    let recentesProtecao: any[] = [];
    if (podeTerContextoPix && !modoAquecimento && !modoVendas) {
      const { data: recentesPix, error: erroRecentesPix } = await supabase.from('meta_whatsapp_mensagens')
        .select('id, wa_message_id, direcao, conteudo, transcricao, criado_em, template_nome, user_id, origem_envio')
        .eq('instancia_id', contato.instancia_id).eq('telefone', contato.telefone || '')
        .order('criado_em', { ascending: false }).order('id', { ascending: false }).limit(25);
      if (erroRecentesPix) throw erroRecentesPix;
      recentesProtecao = ((recentesPix || []) as any[]).reverse();
      entradasPix = entradasTurnoPix(recentesProtecao, textoEntrada);
      if (!propostaPortalAtual) {
        const candidata = [...recentesProtecao].reverse().find(m => Date.parse(m.criado_em) >= Date.now() - 24 * 3600_000 && portalConfirmadoAtual(recentesProtecao, m.id));
        if (candidata) propostaPortalAtual = lerPropostaPortalIago(candidata.conteudo || '');
      }
    }
    if (entradaAtendidaPorHumano(recentesProtecao, String(entrada_id), iago.id)) return json({ success: true, skipped: 'entrada já atendida por humano' });
    const textoTurnoPix = entradasPix.join('\n');
    // Payment allegations survive an intervening bot question, but not an explicit new installment.
    const textosProtecao = recentesProtecao.filter(m => m.direcao === 'entrada' && Date.parse(m.criado_em) >= Date.now() - 24 * 3600_000)
      .map(m => String(m.transcricao || m.conteudo || ''));
    if (textoEntrada && textosProtecao[textosProtecao.length - 1] !== textoEntrada) textosProtecao.push(textoEntrada);
    const protecao = !modoAquecimento && !modoVendas ? decidirProtecao({
      numeroErrado: entradasPix.some(ehNumeroErrado), qualificacoes: await qualificacoesProtecao(supabase, contato_id, contato.telefone || ''),
      textos: textosProtecao, pagamentoPersistido: !!estadoPix?.contexto?.pagamento_informado,
    }) : null;
    // Silence/block confirmed wrong contacts even when their current attendant isn't IAGO.
    if (protecao === 'numero_errado') {
      await encerrarProtecao(supabase, contato, estadoPix, protecao, iago.id, textoTurnoPix);
      return json({ success: true, etapa: protecao, enviadas: 0 });
    }
    if (!protecao && estadoPix?.contexto?.pagamento_informado && textosProtecao.some(reabrePagamento)) {
      estadoPix.contexto = { ...estadoPix.contexto, pagamento_informado: false };
      const { error } = await supabase.from('iago_conversa_estado').update({ contexto: estadoPix.contexto }).eq('contato_id', contato_id);
      if (error) throw error;
    }
    const pedidoPagamento = protecao !== 'pagamento_informado' && (!!etapaPix || pedidoPixNoTurno(entradasPix));
    if (pedidoPagamento && !modoAquecimento && !modoVendas && !contato.credor && !propostaPortalAtual) {
      let cpf = soDigitos(String(contato.cpf || ''));
      const inverso = soDigitos(contato.telefone || '').slice(-8).split('').reverse().join('');
      const outras: any[] = [];
      if (inverso.length === 8) {
        const faixa = faixaPrefixoTelefone(inverso);
        let consultaOutras = supabase.from('meta_whatsapp_contatos')
          .select('cpf, credor').eq('user_id', contato.user_id)
          .gte('telefone_busca_invertido', faixa.inicio);
        if (faixa.fim) consultaOutras = consultaOutras.lt('telefone_busca_invertido', faixa.fim);
        const { data, error } = await consultaOutras
          .order('telefone_busca_invertido').order('id').limit(50);
        if (error) throw error;
        // A full page is inconclusive, never choose from a truncated identity set.
        const truncado = (data || []).length === 50;
        if (truncado) credorAmbiguo = true;
        outras.push(...(data || []));
        const cpfs = [...new Set(outras.map(c => soDigitos(c.cpf || '')).filter(Boolean))];
        if (!cpf && cpfs.length === 1) cpf = String(cpfs[0]);
        if (!cpf && cpfs.length > 1) credorAmbiguo = true;
      }
      const { data: campanha, error: erroCampanha } = await supabase.from('meta_whatsapp_mensagens')
        .select('direcao, conteudo, template_nome').eq('instancia_id', contato.instancia_id)
        .eq('telefone', contato.telefone || '').eq('direcao', 'saida').not('template_nome', 'is', null)
        .order('criado_em', { ascending: false }).limit(20);
      if (erroCampanha) throw erroCampanha;
      let carteira = '', novoMundo = false;
      if (cpf.length === 11) {
        const { data: cli, error } = await supabase.from('ume_carteira_clientes').select('carteira').eq('cpf', cpf).maybeSingle();
        if (error) throw error;
        carteira = String(cli?.carteira || '') === '201845262' ? 'UME' : String(cli?.carteira || '') === '217490215' ? 'Odres Cred' : '';
        const { data: nm, error: erroNm } = await supabase.from('devedores').select('id').eq('cpf', cpf).eq('ativo', true).ilike('credor', '%novo%mundo%').limit(1);
        if (erroNm) throw erroNm;
        novoMundo = !!nm?.length;
      }
      const resolvido = resolverCredorPix({ outras: outras.map(c => c.credor), carteira, novoMundo,
        campanha: credorDasMensagensEnviadas((campanha || []).slice().reverse()) });
      credorCaixa = resolvido.nome; credorAmbiguo = resolvido.ambiguo || (outras.length === 50) || (!cpf && credorAmbiguo);
      if (cpf === '01694121720') return json({ success: true, skipped: 'CPF bloqueado' });
      if (cpf && !contato.cpf) contato.cpf = cpf;
      if (resolvido.nome && !credorAmbiguo) {
        const { error } = await supabase.from('meta_whatsapp_contatos').update({ credor: resolvido.nome, ...(cpf ? { cpf } : {}) }).eq('id', contato_id);
        if (error) throw error;
        contato.credor = resolvido.nome;
      }
    }
    let aceitePixNegociacao = !modoAquecimento && !modoVendas && !propostaPortalAtual && !credorAmbiguo
      && credorPixData(credorCaixa || '') ? contextoNegociacaoPix(recentesProtecao, entradasPix, estadoPix, hojeSP()) : null;
    if (aceitePixNegociacao) {
      const cpfAceite = soDigitos(String(contato.cpf || ''));
      const mascara = cpfAceite.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
      const { data: ativos, error } = await supabase.from('acordos').select('id')
        .in('cliente_cpf', [cpfAceite, mascara]).eq('status', 'ativo').limit(1);
      if (error) throw error; // Never assume no agreement when the read failed.
      if (!cpfAceite || ativos?.length) aceitePixNegociacao = null;
    }
    const fluxoPix = !aceitePixNegociacao && !modoAquecimento && !modoVendas && !propostaPortalAtual && !credorAmbiguo && credorPixData(credorCaixa || '') && pedidoPagamento;

    let plantaoPadrao = false;
    let liberarTransferenciaBotao = false;

    // ===== Trava geral: IAGO responde conversa com a etiqueta dele ou do Rodrigo e sem operador nos últimos 10 min =====
    if (!modoAquecimento && !modoVendas) {
      const tagsGate = await etiquetasAtendente(supabase, contato_id);
      const { data: ultHumana, error: erroHumana } = await supabase.from('meta_whatsapp_mensagens')
        .select('criado_em, tipo_conteudo, conteudo').eq('instancia_id', (contato as any).instancia_id).eq('telefone', (contato as any).telefone || '')
        .eq('direcao', 'saida').is('template_nome', null).not('user_id', 'is', null).neq('user_id', iago.id)
        .or('origem_envio.is.null,origem_envio.neq.iago')
        .gte('criado_em', new Date(Date.now() - 24 * 3600_000).toISOString())
        .order('criado_em', { ascending: false }).limit(30);
      if (erroHumana) throw erroHumana;
      if ((ultHumana || []).some(finalizaNegociacaoHumana)) return json({ success: true, skipped: 'atendente finalizou negociação' });
      plantaoPadrao = await assumirPlantaoPadrao(supabase, contato_id, folderId);
      liberarTransferenciaBotao = plantaoPadrao && transferenciaAntigaDoBotao(estadoPix?.contexto, entradasPix);
      if (liberarTransferenciaBotao) {
        const contexto = { ...(estadoPix.contexto || {}), transferencia_humana_definitiva: false,
          ultimo_motivo: 'botão de atendimento retomado no plantão' };
        const { error } = await supabase.from('iago_conversa_estado')
          .update({ contexto, aguardando_humano: false }).eq('id', estadoPix.id);
        if (error) throw error;
        estadoPix.contexto = contexto; estadoPix.aguardando_humano = false;
      } else if (plantaoPadrao && estadoPix?.contexto?.transferencia_humana_definitiva) {
        return json({ success: true, skipped: 'transferência humana protegida' });
      }


      if (!iagoPodeResponder({ tags: tagsGate, nomeIago: String(iago.nome || ''), ultimaHumanaEm: ultHumana?.[0]?.criado_em ?? null, plantaoPadrao })) {
        return json({ success: true, skipped: 'IAGO sem etiqueta ou operador ativo nos últimos 10 min' });
      }
    }

    if (protecao === 'pagamento_informado') {
      const { data: claimed, error } = await supabase.rpc('iago_claim_message', { p_contato_id: contato_id, p_entrada_id: String(entrada_id) });
      if (error) throw error;
      if (!claimed) return json({ success: true, skipped: 'mensagem duplicada ou conversa em processamento' });
      travaContatoId = String(contato_id); travaEntradaId = String(entrada_id);
      const { data: atual, error: erroAtual } = await supabase.from('iago_conversa_estado').select('*').eq('contato_id', contato_id).single();
      if (erroAtual) throw erroAtual;
      await encerrarProtecao(supabase, contato, atual, protecao, iago.id, textoTurnoPix);
      const { error: erroFim } = await supabase.rpc('iago_finish_message', { p_contato_id: contato_id, p_entrada_id: String(entrada_id) });
      if (erroFim) throw erroFim;
      travaContatoId = null; travaEntradaId = null;
      return json({ success: true, etapa: protecao, enviadas: 0 });
    }

    // Expediente (seg–sex 08h–17h BRT): conversa com etiqueta de funcionário fica só com o funcionário.
    let conversaDeFuncionario = false;
    if (!iagoAtendeEtiquetaFuncionario()) {
      const tg = await etiquetasAtendente(supabase, contato_id);
      const nm = String(iago.nome || '').trim().toLowerCase();
      conversaDeFuncionario = !iagoPodeResponder({ tags: tg, nomeIago: nm });
    }

    // Novo Mundo: deterministic redirect, after the human gate and before any financial/handoff path.
    if (!modoAquecimento && !modoVendas && orientarBoletoNovoMundo(credorCaixa, credorAmbiguo, pedidoPagamento)) {
      if (estadoPix?.optout || ehOptOut(textoTurnoPix) || ehNumeroErrado(textoTurnoPix) || ehFalecido(textoTurnoPix)) {
        return json({ success: true, skipped: 'contato protegido', enviadas: 0 });
      }
      if (!await iagoAtendeCaixa(supabase, iago.id, folderId)) return json({ success: true, skipped: 'IAGO não atende esta caixa', enviadas: 0 });
      const { data: claimed, error: erroClaim } = await supabase.rpc('iago_claim_message', { p_contato_id: contato_id, p_entrada_id: String(entrada_id) });
      if (erroClaim) throw erroClaim;
      if (!claimed) return json({ success: true, skipped: 'mensagem duplicada ou conversa em processamento', enviadas: 0 });
      travaContatoId = String(contato_id); travaEntradaId = String(entrada_id);
      const { data: atual, error: erroAtual } = await supabase.from('iago_conversa_estado').select('*').eq('contato_id', contato_id).single();
      if (erroAtual) throw erroAtual;
      if (atual.optout || esperaHumanaProtegida(atual)) {
        await supabase.rpc('iago_finish_message', { p_contato_id: contato_id, p_entrada_id: String(entrada_id) });
        return json({ success: true, skipped: 'contato ou conferência humana protegida', enviadas: 0 });
      }
      const hoje = hojeSP();
      const msgsHoje = atual.msgs_dia === hoje ? Number(atual.msgs_hoje || 0) : 0;
      if (msgsHoje >= Number(cfg.limite_msgs_dia ?? 20)) {
        await supabase.rpc('iago_finish_message', { p_contato_id: contato_id, p_entrada_id: String(entrada_id) });
        return json({ success: true, skipped: 'limite diário atingido', enviadas: 0 });
      }
      const envio = await enviarTextoBase(supabase, contato, RESPOSTA_NOVO_MUNDO_ENCERRADO);
      const enviadas = envio.mensagemId && !envio.destinatarioInvalido && !envio.repetida ? 1 : 0;
      const { error: erroEstado } = await supabase.from('iago_conversa_estado').update({
        followup_em: null, followup_feito: true, msgs_dia: hoje, msgs_hoje: msgsHoje + enviadas,
      }).eq('id', atual.id);
      if (erroEstado) throw erroEstado;
      const { error: erroFim } = await supabase.rpc('iago_finish_message', { p_contato_id: contato_id, p_entrada_id: String(entrada_id) });
      if (erroFim) throw erroFim;
      travaContatoId = null; travaEntradaId = null;
      return json({ success: true, etapa: 'novo_mundo_ligacao', enviadas });
    }

    if (!modoAquecimento && !modoVendas && !propostaPortalAtual && pedidoPagamento && (credorAmbiguo || !credorPixData(credorCaixa || ''))) {
      if (estadoPix?.optout || ehOptOut(String(texto || '')) || ehNumeroErrado(String(texto || ''))) return json({ success: true, skipped: 'contato protegido' });
      const { data: claimed, error: erroClaim } = await supabase.rpc('iago_claim_message', { p_contato_id: contato_id, p_entrada_id: String(entrada_id) });
      if (erroClaim) throw erroClaim;
      if (!claimed) return json({ success: true, skipped: 'mensagem duplicada ou conversa em processamento' });
      travaContatoId = String(contato_id); travaEntradaId = String(entrada_id);
      await etiquetarAguardandoHumano(supabase, contato_id);
      const { error } = await supabase.rpc('transferir_iago_para_humano_rodizio', { p_contato_id: contato_id });
      if (error) throw error;
      await registrarEsperaHumana(supabase, contato_id, 'credor indefinido requer conferência');
      await supabase.rpc('iago_finish_message', { p_contato_id: contato_id, p_entrada_id: String(entrada_id) });
      return json({ success: true, etapa: 'credor_revisao_humana' });
    }

    if (!modoAquecimento && !modoVendas) {
      const { data: humanas, error } = await supabase.from('meta_whatsapp_mensagens')
        .select('tipo_conteudo, conteudo').eq('instancia_id', contato.instancia_id).eq('telefone', contato.telefone || '')
        .eq('direcao', 'saida').is('template_nome', null).not('user_id', 'is', null).neq('user_id', iago.id)
        .or('origem_envio.is.null,origem_envio.neq.iago').gte('criado_em', new Date(Date.now() - 24 * 3600_000).toISOString())
        .order('criado_em', { ascending: false }).limit(30);
      if (error) throw error;
      if ((humanas || []).some(finalizaNegociacaoHumana)) return json({ success: true, skipped: 'atendente finalizou negociação' });
    }

    // Date confirmation supersedes every immediate UME/Odres button/text path.
    if (fluxoPix) {
      if (ehOptOut(textoTurnoPix)) {
        const { error } = await supabase.from('iago_conversa_estado').upsert({ contato_id,
          telefone: contato.telefone || '', optout: true, followup_feito: true, followup_em: null,
          etapa: 'optout', contexto: { ...(estadoPix?.contexto || {}), pix_data_etapa: null },
        }, { onConflict: 'contato_id' });
        if (error) throw error;
        return json({ success: true, etapa: 'optout' });
      }
      if (estadoPix?.optout || ehOptOut(textoTurnoPix) || ehNumeroErrado(textoTurnoPix) || ehFalecido(textoTurnoPix)) {
        return json({ success: true, skipped: 'contato protegido' });
      }
      const { data: claimed, error: claimError } = await supabase.rpc('iago_claim_message', {
        p_contato_id: contato_id, p_entrada_id: String(entrada_id),
      });
      if (claimError) throw claimError;
      if (!claimed) return json({ success: true, skipped: 'mensagem duplicada ou conversa em processamento' });
      let reservado = false;
      let cpfBol = soDigitos(String(contato.cpf || ''));
      let est = estadoPix;
      const liberar = async () => { if (reservado) { reservado = false; await supabase.rpc('iago_liberar_boleto_diario', { p_cpf: cpfBol }); } };
      try {
        // Re-read AFTER claiming: concurrent entries must not use an old dialogue stage.
        const { data: atual, error: erroAtual } = await supabase.from('iago_conversa_estado').select('*').eq('contato_id', contato_id).maybeSingle();
        if (erroAtual) throw erroAtual;
        est = atual;
        if (esperaHumanaProtegida(est)) return json({ success: true, skipped: 'conferência humana pendente', enviadas: 0 });
        if (!est) {
          const { data: novo, error } = await supabase.from('iago_conversa_estado').insert({ contato_id, telefone: contato.telefone || '' }).select('*').single();
          if (error) throw error;
          est = novo;
        }
        if (entradasPix.some(t => !ehBotaoFalarAtendente(t) && ehPedidoAtendenteHumano(t))) {
          await registrarEsperaHumana(supabase, contato_id, 'cliente pediu atendimento humano');
          await etiquetarAguardandoHumano(supabase, contato_id);
          return json({ success: true, etapa: 'pix_data_pediu_humano' });
        }
        if (est.optout) return json({ success: true, skipped: 'contato bloqueado' });
        if ((est.msgs_dia === hojeSP() ? Number(est.msgs_hoje || 0) : 0) >= Number(cfg.limite_msgs_dia ?? 20)) return json({ success: true, skipped: 'limite diário atingido' });
        const decisao = decidirPixTurno(entradasPix, (est.contexto?.pix_data_etapa || null) as EtapaPix, hojeSP(), {
          emissaoDireta: respostaLembreteImediata(recentesProtecao, textoEntrada),
        });
        if (decisao.acao === 'encerrar') {
          await encerrarProtecao(supabase, contato, est, 'pagamento_informado', iago.id, textoTurnoPix);
          return json({ success: true, etapa: 'pagamento_informado', enviadas: 0 });
        }
        const enviarSeguro = async (txt: string) => {
          const r = await enviarTexto(supabase, contato, txt);
          const erroEntrega = erroEntregaPagamento(r);
          if (erroEntrega) throw new Error(erroEntrega);
          const agora = new Date().toISOString();
          est.contexto = { ...(est.contexto || {}), ultimo_envio_ia: agora,
            msgs_ia: [...(est.contexto?.msgs_ia || []), ...(r.mensagemId ? [r.mensagemId] : [])].slice(-30) };
          const msgs = est.msgs_dia === hojeSP() ? Number(est.msgs_hoje || 0) : 0;
          est.msgs_dia = hojeSP(); est.msgs_hoje = msgs + 1;
          const { error } = await supabase.from('iago_conversa_estado').update({ contexto: est.contexto,
            msgs_dia: est.msgs_dia, msgs_hoje: est.msgs_hoje, ultima_msg_cliente_em: agora,
          }).eq('id', est.id);
          if (error) throw error;
        };
        await executarPixData(decisao, {
          salvar: async (etapa) => {
            const contexto = { ...(est.contexto || {}), pix_data_etapa: etapa,
              ...(etapa == null ? { pix_enviado_em: new Date().toISOString() } : {}) };
            const { error } = await supabase.from('iago_conversa_estado').update({ contexto,
              followup_em: etapa == null ? new Date(Date.now() + 2 * 3600_000).toISOString() : null,
              followup_feito: etapa != null, followup_etapa: 0,
              ultima_msg_em: new Date().toISOString(),
            }).eq('id', est.id);
            if (error) throw error;
            est.contexto = contexto;
          },
          enviar: enviarSeguro,
          emitir: async (venc) => {
            if (cpfBol.length !== 11 && cpfBol.length !== 14) {
              const res = await resolverTelefone(supabase, contato.telefone);
              cpfBol = res?.cpf && res.candidatos.length <= 1 ? res.cpf : '';
            }
            if (!cpfBol) throw new Error('CPF único não localizado');
            const { data: ok, error } = await supabase.rpc('iago_reservar_boleto_diario', { p_cpf: cpfBol });
            if (error || !ok) throw new Error('Cobrança já emitida hoje ou reserva indisponível');
            reservado = true;
            const consulta = await borrowerIdSftp(supabase, cpfBol) ?? await consultarUme(supabase, cpfBol, { perfil: 'essencial', aguardarCache: false });
            if (!consulta.encontrado || !consulta.borrowerId) throw new Error('Cliente não localizado na UME');
            const ambiente = Deno.env.get('UME_PRD_LIBERADO') === 'true' ? 'prd' : 'dev';
            const r = await gerarBoletoCpf(supabase, alvoUme(ambiente, await contaUmeDaInstancia(supabase, contato.instancia_id)), {
              cpf: cpfBol, borrowerId: consulta.borrowerId, vencimento: venc,
            });
            if (!r.ok) throw new Error(`UME recusou emissão (${r.status})`);
            const d = r.data as Record<string, unknown>;
            const valor = Number(d.invoiceTotalValue ?? d.totalValue ?? 0) || null;
            const vencIso = String(d.invoiceDueDate ?? d.dueDate ?? '').slice(0, 10);
            if (vencIso !== venc) throw new Error('UME retornou uma data diferente da escolhida');
            if (!d.pixCode) throw new Error('UME não devolveu PIX');
            if (!valorCompativelComParcela(valor, await valorParcelaAcordo(supabase, cpfBol))) throw new Error('Valor não confere com a parcela');
            const { error: logError } = await supabase.from('ume_boleto_log').insert({
              user_id: null, cpf: cpfBol, borrower_id: consulta.borrowerId, invoice_id: String(d.invoiceId ?? d.id ?? '') || null,
              valor, vencimento: vencIso, invoice_url: String(d.invoiceUrl ?? '') || null, origem: 'iago', ambiente,
            });
            if (logError) throw logError;
            return [
              `Prontinho! Segue sua parcela atualizada da ${credorCaixa} 🙏`,
              `💰 *Valor:* ${fmtBRL(Number(valor))}`,
              `📅 *Vencimento:* ${vencIso.split('-').reverse().join('/')}`,
              `🔑 *PIX copia e cola:*\n${d.pixCode}`,
              d.invoiceUrl ? `📄 *Boleto (PDF):* ${d.invoiceUrl}` : null,
            ].filter(Boolean).join('\n\n');
          },
        });
        if (decisao.acao === 'emitir') reservado = false; // Successful send retains the daily reservation.
        return json({ success: true, etapa: decisao.acao === 'emitir' ? 'pix_data_enviado' : 'pix_data_pergunta' });
      } catch (e) {
        console.error('[IAGO] fluxo data PIX falhou', String((e as Error)?.message || e));
        await avisarFalhaPagamentoIago(supabase, { contato, hoje: hojeSP(), motivo: e, escolha: estadoPix?.contexto?.opcao_escolhida });
        await liberar();
        await registrarEsperaHumana(supabase, contato_id, String((e as Error)?.message || e), 'pix_data_revisao_humana');
        await etiquetarAguardandoHumano(supabase, contato_id);
        const { error: transferencia } = await supabase.rpc('transferir_iago_para_humano_rodizio', { p_contato_id: contato_id });
        if (transferencia) throw transferencia;
        // Do not retry financial POSTs or enter the old immediate-emission paths.
        return json({ success: false, etapa: 'pix_data_revisao_humana', enviadas: 0 });
      } finally {
        await liberar();
        await supabase.rpc('iago_finish_message', { p_contato_id: contato_id, p_entrada_id: String(entrada_id) });
      }
    }

    // Conversa livre do IAGO só nas caixas em que ele é membro (o boleto acima vale sempre).
    // Caixas de vendas (BLACK FRIDAY / USA B2B) são sempre atendidas pelo IAGO.
    if (!modoAquecimento && !modoVendas) {
      const atende = await iagoAtendeCaixa(supabase, iago.id, folderId);
      if (!atende) return json({ success: false, skipped: 'IAGO não atende esta caixa' });
      modoCaixaPadrao = true;
    }

    // ===== A conversa é do IAGO? (etiqueta de atendente) =====
    const tags = await etiquetasAtendente(supabase, contato_id);
    const nomeIago = String(iago.nome || '').trim().toLowerCase();
    const ehDoIago = iagoPodeResponder({ tags, nomeIago, plantaoPadrao });
    // PADRÃO: o IAGO atende toda conversa, mesmo etiquetada com operador humano;
    // só se cala quando um humano escreveu manualmente nos últimos 10 minutos.
    const atendimentoTotal = false; // substituído pela trava geral (etiqueta do IAGO + 10 min)
    if (atendimentoTotal) {
      const desde = new Date(Date.now() - 10 * 60_000).toISOString();
      const { data: humanoRecente } = await supabase.from('meta_whatsapp_mensagens')
        .select('id').eq('instancia_id', (contato as any).instancia_id).eq('telefone', (contato as any).telefone || '')
        .eq('direcao', 'saida').is('template_nome', null).not('user_id', 'is', null).neq('user_id', iago.id)
        .or('origem_envio.is.null,origem_envio.neq.iago')
        .gte('criado_em', desde).limit(1);
      if ((humanoRecente || []).length) return json({ success: true, skipped: 'humano respondeu nos últimos 10 min' });
      // Atendente já finalizou (boleto/PDF/PIX) nas últimas 24h: a conversa é dele.
      const { data: humano24h } = await supabase.from('meta_whatsapp_mensagens')
        .select('tipo_conteudo, conteudo').eq('instancia_id', (contato as any).instancia_id).eq('telefone', (contato as any).telefone || '')
        .eq('direcao', 'saida').is('template_nome', null).not('user_id', 'is', null).neq('user_id', iago.id)
        .or('origem_envio.is.null,origem_envio.neq.iago')
        .gte('criado_em', new Date(Date.now() - 24 * 3600_000).toISOString()).order('criado_em', { ascending: false }).limit(30);
      if ((humano24h || []).some(finalizaNegociacaoHumana)) {
        await etiquetarAguardandoHumano(supabase, contato_id);
        return json({ success: true, skipped: 'atendente finalizou negociação' });
      }
    }
    if (!ehDoIago && !modoVendas && !atendimentoTotal) {
      return json({ success: false, skipped: tags.length ? 'conversa de outro atendente' : 'conversa sem atendente' });
    }

    // ===== Atendente humano já vinculado a este telefone (qualquer caixa) => IAGO calado =====
    const humanoVinculado = await temAtendenteHumanoNoTelefone(supabase, contato_id, iago.nome || '', {
      folderId: (contato as any).folder_id ?? null,
    });
    if (humanoVinculado && !ehDoIago && !atendimentoTotal) {
      await supabase.from('iago_conversa_estado')
        .update({ followup_em: null, followup_feito: true })
        .eq('contato_id', contato_id);
      console.log('[IAGO] atendente humano vinculado — IAGO não responde', { contato_id, atendente: humanoVinculado });
      return json({ success: true, skipped: `atendente humano vinculado (${humanoVinculado})` });
    }

    // ===== Estado =====
    let { data: estado } = await supabase
      .from('iago_conversa_estado').select('*').eq('contato_id', contato_id).maybeSingle();
    if (!estado) {
      const { data: novo } = await supabase.from('iago_conversa_estado')
        .insert({ contato_id, telefone: (contato as any).telefone || '' })
        .select('*').maybeSingle();
      estado = novo;
    }
    if (!estado) return json({ success: false, error: 'falha ao criar estado' }, 500);

    // ===== Plantão: conversa recém-assumida de um atendente humano =====
    // Libera o "aguardando humano", mas NÃO apaga o corte: mensagens humanas
    // recentes continuam valendo (regra dos 10 minutos mais abaixo).
    try {
      const { data: transf } = await supabase
        .from('iago_plantao_transferencia')
        .select('assumido_em')
        .eq('contato_id', contato_id)
        .is('devolvido_em', null)
        .maybeSingle();
      const assumidoEm = String((transf as any)?.assumido_em || '');
      if (assumidoEm && !(estado as any).contexto?.transferencia_humana_definitiva && String((estado as any).contexto?.plantao_assumido_em || '') !== assumidoEm) {
        const novoContexto = {
          ...((estado as any).contexto || {}),
          plantao_assumido_em: assumidoEm,
        };

        const { data: atualizado } = await supabase
          .from('iago_conversa_estado')
          .update({ aguardando_humano: false, contexto: novoContexto })
          .eq('id', (estado as any).id)
          .select('*')
          .maybeSingle();
        if (atualizado) estado = atualizado;
        console.log('[IAGO] conversa assumida no plantão — estado liberado', { contato_id });
      }
    } catch (e: any) {
      console.error('[IAGO] falha ao verificar transferência de plantão', e?.message || e);
    }

    // ===== "BLOQUEAR CONTATO" => silêncio definitivo =====
    if (ehOptOut(texto || '')) {
      await supabase.from('iago_conversa_estado')
        .update({ optout: true, followup_feito: true, followup_em: null, etapa: 'optout' })
        .eq('id', estado.id);
      console.log('[IAGO] opt-out registrado', { contato_id });
      return json({ success: true, etapa: 'optout' });
    }
    if (estado.optout) return json({ success: true, skipped: 'contato bloqueado' });
    // ===== Vendas B2B: parar de responder sem interesse, para robôs e sem progresso (cada envio custa) =====
    if (modoVendas) {
      const motivoAnt = String((estado as any).contexto?.motivo_parada || '');
      const encerradoAntes = estado.etapa === 'vendas_encerrado';
      // Fora dos EUA, ou encerrado por recusa/sem progresso: continua calado.
      if (encerradoAntes && (!mercadoUsa || (motivoAnt && motivoAnt !== 'robo'))) {
        return json({ success: true, skipped: 'vendas encerrado' });
      }
      const { data: ult } = await supabase.from('meta_whatsapp_mensagens')
        .select('direcao, conteudo, transcricao, criado_em, template_nome')
        .eq('instancia_id', (contato as any).instancia_id).eq('telefone', (contato as any).telefone || '')
        .order('criado_em', { ascending: false }).limit(40);
      const lista = (ult || []) as any[];
      const saidasIago = lista.filter((m) => m.direcao === 'saida' && !m.template_nome);
      const entradasAnt = lista.filter((m) => m.direcao === 'entrada').slice(1)
        .map((m) => String(m.transcricao || m.conteudo || ''));
      const chave = `${mercadoUsa ? 'usa' : 'bf'}_interesse_${contato_id}`;
      const { count: avisos } = await supabase.from('admin_notificacoes_log')
        .select('id', { count: 'exact', head: true }).like('chave_idempotencia', `${chave}:%`);
      let parada = decidirParada({
        texto: String(texto || ''), entradasAnteriores: entradasAnt, respostasIago: saidasIago.length,
        ultimaSaidaMs: saidasIago[0] ? new Date(saidasIago[0].criado_em).getTime() : null,
        agoraMs: Date.now(), interessado: Number(avisos || 0) > 0,
        esclarecimentoIdioma: mercadoUsa && precisaReexplicarIdiomaUsa(String(texto || '')),
      });
      // USA B2B: saudações automáticas de WhatsApp Business ("Thank you for contacting...")
      // são lidas depois pelo dono; o IAGO responde mesmo assim, limitado pelo teto de respostas.
      if (parada === 'robo' && mercadoUsa) parada = encerradoAntes ? 'robo' : null;
      if (encerradoAntes) {
        // USA: conversa fechada por resposta automática; humano escreveu => reabre.
        if (parada === 'robo') return json({ success: true, skipped: 'vendas encerrado' });
        await supabase.from('iago_conversa_estado').update({ etapa: 'vendas' }).eq('id', estado.id);
        (estado as any).etapa = 'vendas';
        console.log('[IAGO] vendas USA reaberto por mensagem humana', { contato_id });
      }
      if (parada === 'intervalo') return json({ success: true, skipped: 'vendas: resposta recente' });
      // Cada envio custa: se a mensagem mais recente já é resposta do IAGO, não responde de novo.
      if (lista[0] && lista[0].direcao === 'saida' && !lista[0].template_nome) {
        return json({ success: true, skipped: 'vendas: aguardando cliente' });
      }
      if (parada) {
        await supabase.from('iago_conversa_estado')
          .update({ etapa: 'vendas_encerrado', followup_em: null, followup_feito: true,
            contexto: { ...((estado as any).contexto || {}), motivo_parada: parada } }).eq('id', estado.id);
        console.log('[IAGO] vendas encerrado', { contato_id, parada });
        return json({ success: true, skipped: `vendas encerrado (${parada})` });
      }
    }
    if (estado.aguardando_humano) {
      if (!modoAquecimento && estado.contexto?.transferencia_humana_definitiva) return json({ success: true, skipped: 'transferência humana protegida' });
      if (!modoAquecimento && !ehDoIago && !atendimentoTotal) return json({ success: true, skipped: 'aguardando humano' });
      // Aquecimento: destrava e segue respondendo.
      await supabase.from('iago_conversa_estado')
        .update({ aguardando_humano: false }).eq('id', estado.id);
      (estado as any).aguardando_humano = false;
    }

    // ===== Limite diário anti-loop =====
    const dia = hojeSP();
    const msgsHoje = estado.msgs_dia === dia ? Number(estado.msgs_hoje || 0) : 0;
    if (msgsHoje >= Number(cfg.limite_msgs_dia ?? 20)) {
      return json({ success: true, skipped: 'limite diário atingido' });
    }

    // ===== Rajada: o mesmo número escrevendo para vários chips ao mesmo tempo =====
    // Espaça as execuções para não estourar o limite momentâneo da IA (sem cron, sem polling).
    const telefoneContato = String((contato as any).telefone || '');
    if (telefoneContato) {
      const { count: emProcesso } = await supabase
        .from('iago_conversa_estado')
        .select('id', { count: 'exact', head: true })
        .eq('telefone', telefoneContato)
        .neq('contato_id', contato_id)
        .gte('updated_at', new Date(Date.now() - 90_000).toISOString());
      const simultaneas = Number(emProcesso || 0);
      if (simultaneas > 0) {
        const espera = Math.min(20_000, simultaneas * (1200 + Math.floor(Math.random() * 1800)));
        console.log('[IAGO] rajada detectada — espaçando execução', { contato_id, simultaneas, espera });
        await sleep(espera);
      }
    }

    // Uma única execução por conversa. Também deduplica reentregas do mesmo webhook.
    const { data: claimed, error: claimError } = await supabase.rpc('iago_claim_message', {
      p_contato_id: contato_id,
      p_entrada_id: String(entrada_id),
    });
    if (claimError) throw new Error(`falha ao reservar mensagem: ${claimError.message}`);
    if (!claimed) return json({ success: true, skipped: 'mensagem duplicada ou conversa em processamento' });
    travaContatoId = String(contato_id);
    travaEntradaId = String(entrada_id);
    const { data: estadoReservado, error: erroReservado } = await supabase.from('iago_conversa_estado')
      .select('*').eq('contato_id', contato_id).single();
    if (erroReservado) throw erroReservado;
    estado = estadoReservado;
    if (!modoAquecimento && !modoVendas && esperaHumanaProtegida(estado)) {
      await supabase.rpc('iago_finish_message', { p_contato_id: contato_id, p_entrada_id: String(entrada_id) });
      return json({ success: true, skipped: 'conferência humana pendente', enviadas: 0 });
    }


    // Pequena janela para incorporar ao histórico mensagens enviadas em sequência pelo cliente.
    await sleep(1000);

    // ===== Histórico da conversa =====
    const { data: msgs } = await supabase
      .from('meta_whatsapp_mensagens')
      .select('id, wa_message_id, direcao, conteudo, criado_em, tipo_conteudo, transcricao, template_nome, user_id, origem_envio')
      .eq('instancia_id', (contato as any).instancia_id)
      .eq('telefone', (contato as any).telefone || '')
      .order('criado_em', { ascending: false })
      .limit(200);
    // Áudio: usa a transcrição como se o cliente tivesse digitado.
    const conteudoLegivel = (m: any) => String(m?.transcricao || m?.conteudo || '').trim();
    let historico = ((msgs || []) as any[]).slice().reverse()
      .map((m) => ({ ...m, conteudo: conteudoLegivel(m) }));
    let ultimaEntrada = [...historico].reverse().find((m) => m.direcao === 'entrada');
    // Sem credor no cabeçalho: o credor citado na nossa última mensagem enviada
    // prevalece sobre o credor padrão da caixa (evita dizer UME para cliente Odres).
    if (!(contato as any).credor) {
      const credorMsg = credorDasMensagensEnviadas(historico);
      if (credorMsg) { credorCaixa = credorMsg; credorAmbiguo = false; }
    }
    // Imagem: o webhook já mandou a leitura feita pela IA (descrição + classificação).
    const imagemCtx = (body?.imagem_contexto && String(body.imagem_contexto.descricao || '').trim())
      ? {
        descricao: String(body.imagem_contexto.descricao).trim().slice(0, 600),
        classificacao: String(body.imagem_contexto.classificacao || 'documento').toLowerCase(),
      }
      : null;
    let textoAtual = String(ultimaEntrada?.conteudo || texto || '');
    let ultimaEntradaId = String(ultimaEntrada?.wa_message_id || entrada_id);
    if (imagemCtx) {
      const legenda = /^\[imagem\]$/i.test(textoAtual.trim()) ? '' : textoAtual.trim();
      textoAtual = [
        legenda,
        `[imagem enviada pelo cliente — ${imagemCtx.classificacao}: ${imagemCtx.descricao}]`,
      ].filter(Boolean).join('\n');
    }

    // Mídia que o IAGO não consegue interpretar (áudio sem transcrição, imagem, documento):
    // não responde nada em cima disso — o atendente humano precisa ver.
    const semConteudoUtil = !imagemCtx
      && /^\[(áudio|audio|imagem|vídeo|video|documento)\]$/i.test(textoAtual.trim());
    if (semConteudoUtil) {
      if (modoAquecimento) {
        // Aquecimento: nunca deixa sem resposta — responde curto e segue a conversa.
        const respostas = [
          'Recebi aqui! 👍 Não consegui abrir direito, pode me escrever?',
          'Chegou, mas não consegui visualizar. Pode mandar por texto?',
          'Recebi! Me conta por mensagem que eu te ajudo. 🙂',
        ];
        try {
          await enviarTexto(supabase, contato, respostas[Math.floor(Math.random() * respostas.length)]);
        } catch (e: any) {
          console.error('[IAGO] falha ao responder mídia no aquecimento', e?.message || e);
        }
        await supabase.rpc('iago_finish_message', {
          p_contato_id: contato_id,
          p_entrada_id: String(entrada_id || ultimaEntradaId),
        });
        return json({ success: true, enviadas: 1, motivo: 'aquecimento_midia_sem_texto' });
      }
      await registrarEsperaHumana(supabase, contato_id, 'mídia sem texto legível');
      await etiquetarAguardandoHumano(supabase, contato_id);
      await supabase.rpc('iago_finish_message', {
        p_contato_id: contato_id,
        p_entrada_id: String(entrada_id || ultimaEntradaId),
      });
      console.log('[IAGO] mídia sem texto legível — escalado para humano', { contato_id });
      return json({ success: true, skipped: 'midia_sem_texto' });
    }


    const finalizarEntrada = async () => {
      const ids = Array.from(new Set([String(entrada_id), ultimaEntradaId].filter(Boolean)));
      for (const id of ids) {
        const { error } = await supabase.rpc('iago_finish_message', {
          p_contato_id: contato_id,
          p_entrada_id: id,
        });
        if (error) console.error('[IAGO] falha ao concluir entrada', error.message);
      }
    };

    let acordoIagoTurno = false;
    let acordoFechado = false;
    const transferirParaHumano = async (motivo: string) => {
      let etiquetaAtendenteId: string | null = null;
      if (modoCaixaPadrao && (acordoIagoTurno || acordoFechado || (estado as any)?.etapa === 'acordo_fechado_iago' || (estado as any)?.contexto?.negociacao_fechada_iago)) {
        // Acordo fechado pelo IAGO: a conversa fica com o dono (Rodrigo), nunca com o rodízio.
        await etiquetarAguardandoHumano(supabase, contato_id);
        await aplicarEtiquetaRodrigo(supabase, contato_id);
        etiquetaAtendenteId = 'rodrigo';
      } else if (modoCaixaPadrao) {
        // Rede de segurança: a conversa permanece na fila visível mesmo se o
        // rodízio não encontrar um atendente apto ou a RPC falhar.
        await etiquetarAguardandoHumano(supabase, contato_id);
        const { data, error } = await supabase.rpc('transferir_iago_para_humano_rodizio', {
          p_contato_id: contato_id,
        });
        if (error) throw new Error(`falha ao transferir pelo rodízio: ${error.message}`);
        etiquetaAtendenteId = data ? String(data) : null;
        if (!etiquetaAtendenteId) {
          await supabase.from('iago_falhas').insert({
            contato_id,
            entrada_id: String(entrada_id || ultimaEntradaId),
            motivo: `Escalada sem atendente apto: ${motivo}`.slice(0, 300),
          } as any);
          console.error('[IAGO] escalada sem atendente apto', { contato_id, motivo });
        }
      } else {
        await etiquetarAguardandoHumano(supabase, contato_id);
      }
      console.log('[IAGO] transferência humana', { contato_id, motivo, etiquetaAtendenteId });
      return etiquetaAtendenteId;
    };

    // Proposta estruturada do portal durante o plantão: o IAGO fecha sem rodízio.
    if (propostaPortalAtual && modoCaixaPadrao && !modoVendas && !modoAquecimento) {
      const portalEntrada = [...historico].reverse().find(m => Date.parse(m.criado_em) >= Date.now() - 24 * 3600_000 && portalConfirmadoAtual(historico, m.id));
      const propostaAtual = portalEntrada ? lerPropostaPortalIago(portalEntrada.conteudo || '') : null;
      if (propostaAtual && portalEntrada) {
        const resultado = await processarPropostaPortalPlantao(supabase, {
          contato, proposta: propostaAtual, entradaId: portalEntrada.id, estado, hoje: hojeSP(),
          enviarTexto: (mensagem) => enviarTexto(supabase, contato, mensagem),
        });
        await finalizarEntrada();
        travaContatoId = null; travaEntradaId = null;
        return json({ success: true, ...resultado });
      }
    }

    // Qualificações ativas (carregadas uma única vez, sob demanda)
    let qualsCache: QualificacaoIA[] | null = null;
    const quals = async () => (qualsCache ??= await carregarQualificacoesDisponiveis(supabase));
    /** Aplica a qualificação por nome; ignora silenciosamente se não estiver cadastrada. */
    const qualificar = async (nome: string, motivoNome?: string) => {
      if (!nome) return false;
      return await qualificarConversa(supabase, contato_id, iago.id, nome, motivoNome, await quals());
    };

    const normalizarTexto = (valor: unknown) => String(valor || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    let saidasRecentes = historico
      .filter((m) => m.direcao === 'saida')
      .map((m) => normalizarTexto(m.conteudo))
      .filter(Boolean);

    // ===== Proposta já enviada por nós antes do IAGO (campanha/template/atendente) =====
    let propostaPrevia = detectarPropostaPreviaNoHistorico(historico);
    // Resposta automática do cliente (ausência/atendimento automático): não é resposta real.
    let respostaAutomatica = ehRespostaAutomatica(textoAtual);

    // ===== Divulgação em massa / robô escrevendo para vários chips =====
    // Não vale negociar: marca para revisão humana e conclui a entrada normalmente.
    if (!modoAquecimento && ehDivulgacao(textoAtual)) {
      let ehMassa = true;
      if (telefoneContato) {
        const trecho = textoAtual.trim().slice(0, 40);
        const { data: iguais } = await supabase
          .from('meta_whatsapp_mensagens')
          .select('instancia_id')
          .eq('telefone', telefoneContato)
          .eq('direcao', 'entrada')
          .ilike('conteudo', `${trecho}%`)
          .gte('criado_em', new Date(Date.now() - 3600_000).toISOString())
          .limit(50);
        const instancias = new Set(((iguais || []) as any[]).map((m) => String(m.instancia_id)));
        ehMassa = instancias.size >= 3;
      }
      if (ehMassa) {
        await supabase.from('iago_conversa_estado').update({
          etapa: 'divulgacao_em_massa',
          aguardando_humano: travaHumano(),
          followup_em: null,
          followup_feito: true,
          ultima_msg_cliente_em: new Date().toISOString(),
          contexto: { ...(estado.contexto || {}), ultimo_motivo: 'mensagem de divulgação em massa (robô)' },
        }).eq('id', estado.id);
        await etiquetarAguardandoHumano(supabase, contato_id);
        await finalizarEntrada();
        console.log('[IAGO] divulgação em massa — sem resposta automática', { contato_id });
        return json({ success: true, skipped: 'divulgacao_em_massa' });
      }
    }




    // Se outra mensagem chegou enquanto esta execução aguardava a trava, processa a mais recente.
    if (ehOptOut(textoAtual)) {
      await supabase.from('iago_conversa_estado')
        .update({ optout: true, followup_feito: true, followup_em: null, etapa: 'optout' })
        .eq('id', estado.id);
      await qualificar('Sem interesse');
      await finalizarEntrada();

      console.log('[IAGO] opt-out registrado', { contato_id });
      return json({ success: true, etapa: 'optout' });
    }

    if (!modoAquecimento && ehPropostaPortal(textoAtual)) {
      const confirmacao = 'Recebemos sua proposta. Vou transferir para uma pessoa da nossa equipe confirmar as condições e enviar o boleto. Só um momento, por favor.';
      const envio = await enviarTexto(supabase, contato, confirmacao);
      const agoraIso = new Date().toISOString();
      const idsIA: string[] = Array.isArray(estado.contexto?.msgs_ia) ? estado.contexto.msgs_ia : [];
      await supabase.from('iago_conversa_estado').update({
        etapa: 'aguardando_humano',
        aguardando_humano: true,
        followup_em: null,
        followup_feito: true,
        followup_etapa: 3,
        ultima_msg_em: agoraIso,
        ultima_msg_cliente_em: agoraIso,
        contexto: {
          ...(estado.contexto || {}),
          msgs_ia: [...idsIA, ...(envio.mensagemId ? [envio.mensagemId] : [])].slice(-30),
          ultimo_envio_ia: new Date(Date.now() + 2000).toISOString(),
          ultimo_motivo: 'proposta enviada pelo portal de negociação',
          transferencia_humana_definitiva: true,
          apresentacao_feita: true,
        },
      }).eq('id', estado.id);
      const etiquetaAtendenteId = await transferirParaHumano('proposta enviada pelo portal de negociação');
      await avisarEmergencia(supabase,
        `🧾 *IAGO — proposta recebida pelo portal*\n\n` +
        `Telefone: ${(contato as any).telefone || (contato as any).bsuid}\n` +
        `Mensagem: "${textoAtual.slice(0, 400)}"\n\n` +
        (etiquetaAtendenteId ? 'A conversa foi encaminhada pelo rodízio da caixa.' : 'Nenhum atendente elegível foi encontrado; a conversa permanece aguardando humano.'),
        contato_id,
      );
      await finalizarEntrada();
      return json({ success: true, etapa: 'aguardando_humano', motivo: 'proposta do portal' });
    }

    // O botão exato segue para a proposta; pedidos digitados de humano continuam transferindo.
    const botaoFalarAtendente = ehBotaoFalarAtendente(textoAtual);
    if (modoCaixaPadrao && !botaoFalarAtendente && ehPedidoAtendenteHumano(textoAtual)) {
      const confirmacao = 'Claro. Vou transferir seu atendimento para uma pessoa da nossa equipe. Só um momento, por favor.';
      const envio = await enviarTexto(supabase, contato, confirmacao);
      const agoraIso = new Date().toISOString();
      const idsIA: string[] = Array.isArray(estado.contexto?.msgs_ia) ? estado.contexto.msgs_ia : [];
      await supabase.from('iago_conversa_estado').update({
        etapa: 'aguardando_humano',
        aguardando_humano: true,
        followup_em: null,
        followup_feito: true,
        followup_etapa: 3,
        ultima_msg_em: agoraIso,
        ultima_msg_cliente_em: agoraIso,
        contexto: {
          ...(estado.contexto || {}),
          msgs_ia: [...idsIA, ...(envio.mensagemId ? [envio.mensagemId] : [])].slice(-30),
          ultimo_envio_ia: new Date(Date.now() + 2000).toISOString(),
          ultimo_motivo: 'cliente pediu atendimento humano',
          transferencia_humana_definitiva: true,
        },
      }).eq('id', estado.id);
      const etiquetaAtendenteId = await transferirParaHumano('cliente pediu atendimento humano');
      await avisarEmergencia(supabase,
        `👤 *IAGO — cliente pediu atendimento humano*\n\n` +
        `Telefone: ${(contato as any).telefone || (contato as any).bsuid}\n` +
        `Última mensagem: "${textoAtual.slice(0, 250)}"\n\n` +
        (etiquetaAtendenteId ? 'A conversa foi encaminhada pelo rodízio da caixa PADRÃO.' : 'Nenhum atendente elegível foi encontrado; a conversa permanece aguardando humano.'),
        contato_id,
      );
      await finalizarEntrada();
      return json({ success: true, etapa: 'aguardando_humano', motivo: 'cliente pediu atendimento humano' });
    }

    // ===== "não sou essa pessoa / número errado" => agradece, encerra e nunca mais contata =====
    const encerrarNumeroErrado = async (origem: string) => {
      await encerrarProtecao(supabase, contato, estado, 'numero_errado', iago.id, textoAtual);
      await finalizarEntrada();

      console.log('[IAGO] número errado — conversa encerrada', { contato_id, origem });
      return json({ success: true, etapa: 'numero_errado', origem });
    };

    const emNegociacao = ['escolha_feita', 'aguardando_data', 'proposta'].includes(String(estado.etapa || '')) ||
      !!estado.contexto?.proposta_enviada || !!estado.contexto?.opcao_escolhida;

    if (ehNumeroErrado(textoAtual)) {
      return await encerrarNumeroErrado('texto');
    }



    // ===== Cliente/familiar informou falecimento => condolências e encerra (sem follow-up) =====
    if (ehFalecido(textoAtual)) {
      const jaCondoleu = historico.some(
        (m: any) => m.direcao === 'saida' && /sinto\s*muito/i.test(String(m.conteudo || '')),
      );
      if (!jaCondoleu) {
        try {
          await enviarTexto(supabase, contato, MSG_FALECIDO);
        } catch (e: any) {
          console.error('[IAGO] falha ao enviar condolências', e?.message || e);
        }
      }
      await supabase.from('iago_conversa_estado').update({
        etapa: 'falecido',
        aguardando_humano: travaHumano(),
        followup_em: null,
        followup_feito: true,
        followup_etapa: 3,
        ultima_msg_em: new Date().toISOString(),
        ultima_msg_cliente_em: new Date().toISOString(),
        contexto: { ...(estado.contexto || {}), ultimo_motivo: 'cliente informou falecimento do titular' },
      }).eq('id', estado.id);
      await etiquetarAguardandoHumano(supabase, contato_id);
      const okQual = await qualificar('Falecido');
      if (!okQual) await qualificar('Não é o Cliente');
      await finalizarEntrada();

      console.log('[IAGO] falecimento informado — conversa encerrada', { contato_id });
      return json({ success: true, etapa: 'falecido' });
    }





    // ===== Humano respondeu? (saída que não é do IAGO depois do último envio dele) =====
    // Na caixa PADRÃO qualquer resposta humana transfere definitivamente a conversa.
    // Nas demais caixas permanece a janela anterior de 10 minutos.
    const idsIA: string[] = Array.isArray(estado.contexto?.msgs_ia) ? estado.contexto.msgs_ia : [];
    const corte = String(estado.contexto?.ultimo_envio_ia || estado.created_at);
    const saidaHumana = historico.filter(
      (m) => m.direcao === 'saida' && !idsIA.includes(m.id) && ehSaidaHumana(m, iago.id) && String(m.criado_em) > corte,
    );
    if (saidaHumana.length && estado.etapa !== 'inicio') {
      const ultimaHumana = saidaHumana.reduce(
        (acc, m) => (String(m.criado_em) > String(acc.criado_em) ? m : acc),
        saidaHumana[0],
      );
      const idadeMs = Date.now() - new Date(String(ultimaHumana.criado_em)).getTime();
      const JANELA_HUMANA_MS = 10 * 60 * 1000;
      if (modoCaixaPadrao && !atendimentoTotal) {
        await supabase.from('iago_conversa_estado').update({
          aguardando_humano: true,
          followup_em: null,
          followup_feito: true,
          followup_etapa: 3,
          contexto: { ...(estado.contexto || {}), transferencia_humana_definitiva: true },
        }).eq('id', estado.id);
        await finalizarEntrada();
        return json({ success: true, skipped: 'atendimento assumido por humano' });
      }
      if (idadeMs < JANELA_HUMANA_MS) {
        await supabase.from('iago_conversa_estado')
          .update({ followup_em: null }).eq('id', estado.id);
        await finalizarEntrada();
        console.log('[IAGO] humano respondeu há pouco — IAGO calado', {
          contato_id, minutos: Math.round(idadeMs / 60000),
        });
        return json({ success: true, skipped: 'humano respondeu nos últimos 10 min' });
      }
      // Mais de 10 min sem interação humana: assume a conversa a partir dessa saída.
      const novoCorte = String(ultimaHumana.criado_em);
      const { data: liberado } = await supabase
        .from('iago_conversa_estado')
        .update({
          aguardando_humano: false,
          contexto: { ...(estado.contexto || {}), ultimo_envio_ia: novoCorte },
        })
        .eq('id', estado.id)
        .select('*')
        .maybeSingle();
      if (liberado) estado = liberado;
      console.log('[IAGO] humano inativo há mais de 10 min — IAGO retoma', { contato_id });
    }

    // ===== Espera extra: prioridade para o humano fora da PADRÃO =====
    // Dá 20 segundos a mais antes de responder. Se um humano responder nesse
    // intervalo, o IAGO não envia nada.
    await sleep((modoCaixaPadrao || modoAquecimento) ? 1000 : 20000);
    {
      const corteEspera = String(estado.contexto?.ultimo_envio_ia || estado.created_at);
      const { data: novasSaidas } = await supabase
        .from('meta_whatsapp_mensagens')
        .select('id, criado_em, user_id, origem_envio')
        .eq('instancia_id', (contato as any).instancia_id)
        .eq('telefone', (contato as any).telefone || '')
        .eq('direcao', 'saida')
        .gt('criado_em', corteEspera)
        .order('criado_em', { ascending: false })
        .limit(10);
      const idsIAAtuais: string[] = Array.isArray(estado.contexto?.msgs_ia) ? estado.contexto.msgs_ia : [];
      const humanaNova = ((novasSaidas || []) as any[]).find((m) => !idsIAAtuais.includes(m.id) && ehSaidaHumana(m, iago.id));
      if (humanaNova) {
        await supabase.from('iago_conversa_estado')
          .update({ followup_em: null }).eq('id', estado.id);
        await finalizarEntrada();
        console.log('[IAGO] humano respondeu durante a espera de 20s — IAGO calado', { contato_id });
        return json({ success: true, skipped: 'humano respondeu na espera de 20s' });
      }
    }

    // Durante a espera de segurança, o cliente pode enviar o CPF em uma nova mensagem.
    // Recarrega o histórico antes de decidir, para não pedir CPF novamente com dados antigos.
    {
      const { data: msgsAtualizadas } = await supabase
        .from('meta_whatsapp_mensagens')
        .select('id, wa_message_id, direcao, conteudo, criado_em, tipo_conteudo, transcricao, template_nome, user_id, origem_envio')
        .eq('instancia_id', (contato as any).instancia_id)
        .eq('telefone', (contato as any).telefone || '')
        .order('criado_em', { ascending: false })
        .limit(200);

      const historicoAtualizado = ((msgsAtualizadas || []) as any[]).slice().reverse()
        .map((m) => ({ ...m, conteudo: conteudoLegivel(m) }));
      const ultimaEntradaAtualizada = [...historicoAtualizado].reverse().find((m) => m.direcao === 'entrada');

      if (ultimaEntradaAtualizada) {
        const entradaAnteriorId = ultimaEntradaId;
        const novaEntradaId = String(ultimaEntradaAtualizada?.wa_message_id || entradaAnteriorId || entrada_id);
        historico = historicoAtualizado;
        ultimaEntrada = ultimaEntradaAtualizada;
        ultimaEntradaId = novaEntradaId;

        if (novaEntradaId !== entradaAnteriorId) {
          textoAtual = String(ultimaEntradaAtualizada?.conteudo || textoAtual || '').trim();
          console.log('[IAGO] nova entrada detectada durante espera — usando mensagem mais recente', { contato_id, entrada_id: novaEntradaId });
        }

        saidasRecentes = historico
          .filter((m) => m.direcao === 'saida')
          .map((m) => normalizarTexto(m.conteudo))
          .filter(Boolean);
        propostaPrevia = detectarPropostaPreviaNoHistorico(historico);
        respostaAutomatica = ehRespostaAutomatica(textoAtual);
      }
    }

    // ===== Resposta só com número após a proposta ("14") =====
    {
      const ultimaSaida = [...historico].reverse().find((m: any) => m.direcao === 'saida' && opcoesDaProposta(String(m.conteudo || '')).length);
      const opcoes = ultimaSaida ? opcoesDaProposta(String((ultimaSaida as any).conteudo || '')) : [];
      if (modoCaixaPadrao && !modoVendas && !modoAquecimento && /^(ume|odres(?: cred)?)$/i.test(credorCaixa || '')) {
        const unica = escolhaParceladoUnico(textoAtual, opcoes);
        if (unica) textoAtual = `Quero parcelar em ${unica}x`;
      }
      const r = escolhaPorNumeroDaProposta(textoAtual, opcoes, {
        novaNegociacao: modoCaixaPadrao && !modoVendas && !modoAquecimento && /^(ume|odres(?: cred)?)$/i.test(credorCaixa || ''),
        aguardandoData: ['aguardando_data', 'confirmar_entrada', 'entrada_fora_prazo'].includes(String(estado.etapa || ''))
          && ultimaSaida?.id !== [...historico].reverse().find((m: any) => m.direcao === 'saida')?.id,
      });
      if (r.tipo === 'escolha') {
        console.log('[IAGO] número interpretado como parcelamento', { contato_id, parcelas: r.parcelas });
        textoAtual = `Quero parcelar em ${r.parcelas}x`;
      } else if (r.tipo === 'duvida') {
        const lista = opcoes.map((n) => `${n}x`).join(', ');
        await enviarTexto(supabase, contato, `Só pra confirmar: você quer parcelar em ${r.numero}x? As opções que tenho são à vista ou ${lista}. Qual prefere?`);
        await finalizarEntrada();
        console.log('[IAGO] número fora das opções — pedindo confirmação', { contato_id, numero: r.numero });
        return json({ success: true, enviadas: 1, motivo: 'confirmar_numero' });
      }
    }


    // ===== Contexto financeiro real =====
    let cpf = estado.cpf || '';
    const docHistorico = [...historico]
      .reverse()
      .filter((m) => m.direcao === 'entrada')
      .map((m) => extrairDoc(String(m.conteudo || '')))
      .find(Boolean) || '';
    const docMsg = extrairDoc(textoAtual) || docHistorico;
    if (docMsg) cpf = docMsg;
    let cpfPorTelefone = false;
    let nomePorTelefone = '';
    let multiplosCandidatos = false;
    // Prioridade 1: CPF gravado na conversa (veio da planilha do Envio Meta)
    if (!cpf) {
      const cpfContato = soDigitos(String((contato as any).cpf || ''));
      if (cpfContato.length === 11 || cpfContato.length === 14) {
        cpf = cpfContato;
        cpfPorTelefone = true;
        await supabase.from('iago_conversa_estado').update({ cpf }).eq('id', estado.id);
      }
    }
    // Prioridade 2: identificação pelo telefone
    if (!cpf) {
      const res = await resolverTelefone(supabase, (contato as any).telefone);
      if (res.cpf) {
        cpf = res.cpf;
        cpfPorTelefone = true;
        nomePorTelefone = res.nome;
        multiplosCandidatos = res.candidatos.length > 1;
        // grava já na primeira interação para não perder a identificação
        await supabase.from('iago_conversa_estado').update({ cpf }).eq('id', estado.id);
      }
    }

    if (!modoAquecimento && !modoVendas && perguntaSobreGolpe(textoAtual)) {
      const { data: registros, error: erroLinks } = cpf ? await supabase.from('ume_boleto_log')
        .select('invoice_url, origem, ambiente').eq('cpf', cpf).not('invoice_url', 'is', null)
        .order('criado_em', { ascending: false }).limit(5) : { data: [], error: null };
      const resposta = !erroLinks ? respostaLinkOficial(textoAtual, credorCaixa || '', historico, registros || []) : null;
      if (!resposta) {
        await registrarEsperaHumana(supabase, contato_id, 'origem do link de pagamento requer conferência');
        await transferirParaHumano('origem do link de pagamento requer conferência');
        await finalizarEntrada();
        return json({ success: true, etapa: 'aguardando_humano', enviadas: 0 });
      }
      const repetida = historico.some(m => m.direcao === 'saida' && m.conteudo === resposta);
      if (!repetida) {
        const envio = await enviarTexto(supabase, contato, resposta);
        if (envio.erro) throw new Error(envio.erro);
      }
      await finalizarEntrada();
      return json({ success: true, etapa: 'link_oficial_verificado', enviadas: repetida ? 0 : 1 });
    }

    // A header without a creditor must not route an identified portfolio
    // customer through generic proposals/legacy human-only closing.
    if (cpf && !credorCaixa && !credorAmbiguo && !modoAquecimento && !modoVendas) {
      const { data: clienteCredor, error } = await supabase.from('ume_carteira_clientes').select('carteira')
        .eq('cpf', cpf).maybeSingle();
      if (error) throw error;
      const credor = clienteCredor?.carteira === '201845262' ? 'UME' : clienteCredor?.carteira === '217490215' ? 'Odres Cred' : null;
      if (credor) credorCaixa = credor;
    }
    let temAcordo = false;
    let proposta = null as Awaited<ReturnType<typeof calcularProposta>>;
    let atendenteAcordo = '';
    if (cpf) {
      const { data: ta } = await supabase.rpc('cpf_has_acordo', { p_cpf: cpf });
      temAcordo = ta === true;
      if (temAcordo) {
        try {
          const { data: at } = await supabase.rpc('cpf_acordo_funcionario_nome', { p_cpf: cpf });
          atendenteAcordo = String(at || '');
        } catch { /* opcional */ }
      } else {
        // Credor UME: as condições vêm exclusivamente da tabela calculada
        // "Sem Juros + 10%" da calculadora oficial da UME.
        const ehUme = /^(ume|odres(?: cred)?)$/i.test(credorCaixa || '');
        if (ehUme && (cfg as any).ume_consulta_ativa !== false) {
          try {
            const consulta = await consultarUme(supabase, cpf);
            const { data: parcelasFonte, error: erroFonte } = await supabase.from('ume_carteira_parcelas')
              .select('valor').eq('cpf', cpf).eq('carteira', /odres/i.test(credorCaixa || '') ? '217490215' : '201845262').limit(501);
            if (erroFonte) throw new Error('principal_indisponivel');
            const principal = principalExatoIago(consulta.valorSemJuros, parcelasFonte || []);
            const tabela = 'sem_juros_10' as const;
            const pUme = consulta.valorSemJuros && consulta.valorSemJuros > 0 ? propostaDaUme(consulta, tabela) : null;
            if (pUme) {
              proposta = { ...pUme, credor: credorCaixa, valorAvista: principal!, totalParcelado: Math.round(principal! * 110) / 100 } as any;
              console.log('[IAGO] proposta UME', { cpf: mask(cpf), tabela, total: pUme.total, opcoes: pUme.opcoes.length });
            } else {
              console.log('[IAGO] CPF não localizado ou sem valor sem juros na UME', { cpf: mask(cpf) });
            }
          } catch (e) {
            console.error('[IAGO] falha na consulta UME', String((e as Error)?.message || e));
          }
        }
        // Nunca substitua a tabela UME por uma proposta genérica do credor.
        if (!proposta && !ehUme && !propostaPrevia) {
          proposta = await calcularProposta(supabase, cpf, {
            descAvista: (cfg as any).desconto_avista_pct,
            descParcelado: (cfg as any).desconto_parcelado_pct,
          });
        }
      }
    }

    let principalNegociacao = 0;
    const tetoIagoAplicavel = !modoVendas && !modoAquecimento && /^(ume|odres(?: cred)?)$/i.test(credorCaixa || '');
    if (tetoIagoAplicavel && !temAcordo) {
      const atual = propostaAtualIago(propostaPrevia, hojeSP(), proposta?.valorAvista);
      principalNegociacao = atual?.valorAvistaNumero || Number(proposta?.valorAvista || 0);
      // An incompatible legacy price must never outrank an official lookup or trigger a made-up offer.
      propostaPrevia = atual;
      if (proposta) proposta = { ...proposta, opcoes: opcoesNegociacaoIago(principalNegociacao, hojeSP()) };
    }

    // ===== Repescagem: template "acordo formalizado mas a parcela venceu" =====
    // SIM => boleto/PIX para hoje. ALTERAR DATA => pergunta a data; limite interno de 5 dias desde o pedido.
    if (cpf && !modoAquecimento) {
      const ctxRep = contextoRepescagemAtual((estado.contexto || {}) as any, historico) as any;
      const ultimaSaida = [...historico].reverse().find((m: any) => m.direcao === 'saida');
      // Templates aceitos: nova_parcela_vencida_2 (botões "SIM, ENVIAR PIX AGORA" / "ALTERAR DATA")
      // e o modelo anterior (botão "QUERO ALTERAR A DATTA"), reconhecidos pelo nome ou pelo texto.
      const veioDoTemplate = /parcela_vencida/i.test(String(ultimaSaida?.template_nome || '')) ||
        /acordo foi formalizado mas identificamos que a parcela venceu/i
          .test(String(ultimaSaida?.conteudo || ''));
      const aguardandoData = !!ctxRep.repescagem_aguardando_data;
      if (veioDoTemplate || aguardandoData) {
        const t = String(textoAtual || '').trim();
        const hoje = hojeSP();
        const br = (iso: string) => iso.split('-').reverse().join('/');
        const ehAlterar = pedidoAlteracaoRepescagem(t, hoje);
        const ehSim = /^(sim|s|pode|pode enviar|manda|quero|ok|claro|envia)\b/i.test(t) || respostaPagamentoHoje(t) === 'sim';
        let pedidoEm = recuperarPedidoRepescagem(ctxRep, historico, hoje);
        // An unknown legacy start needs explicit reconfirmation, never a silent rolling deadline.
        if (ctxRep.repescagem_confirmar_novo_pedido && ehSim && !ehAlterar) pedidoEm = diaPedidoRepescagem(ultimaEntrada?.criado_em);
        if (!aguardandoData && !pedidoEm && veioDoTemplate) pedidoEm = diaPedidoRepescagem(ultimaEntrada?.criado_em);
        const salvarCtx = (extra: Record<string, unknown>) => supabase.from('iago_conversa_estado').update({
          cpf, contexto: { ...ctxRep, repescagem_pedido_em: pedidoEm, ...extra }, ultima_msg_em: new Date().toISOString(),
          ultima_msg_cliente_em: new Date().toISOString(),
        }).eq('id', estado.id).throwOnError();
        const extrairData = (s: string) => extrairDataRepescagem(s, hoje);

        const emitir = async (venc: string, alteracao = false) => {
          const idSftp = await borrowerIdSftp(supabase, cpf);
          const consulta = idSftp ?? await consultarUme(supabase, cpf, { perfil: 'essencial', aguardarCache: false });
          if (!consulta.encontrado || !consulta.borrowerId) return false;
          const ambiente = Deno.env.get('UME_PRD_LIBERADO') === 'true' ? 'prd' : 'dev';
          let r: Awaited<ReturnType<typeof gerarBoletoCpf>> | undefined;
          let vencimentoValidado = false;
          const gerar = async () => {
            r = await gerarBoletoCpf(supabase, alvoUme(ambiente, await contaUmeDaInstancia(supabase, (contato as any).instancia_id)), {
              cpf, borrowerId: consulta.borrowerId, vencimento: venc,
            });
            return r.ok ? { vencimento: String((r.data as Record<string, unknown>).invoiceDueDate ?? venc).slice(0, 10) } : null;
          };
          if (alteracao) {
            await executarAlteracaoRepescagem(venc, hoje, pedidoEm, {
              emitir: gerar, enviarSalvar: async () => { vencimentoValidado = true; },
            });
            if (!vencimentoValidado) return false;
          } else await gerar();
          if (!r) return false;
          if (!r.ok) { console.error('[IAGO] repescagem: UME recusou', r.status); return false; }
          const d = r.data as Record<string, unknown>;
          if (!d.pixCode && !d.invoiceUrl && !d.barcode) { console.error('[IAGO] repescagem sem meio de pagamento'); return false; }
          const valor = Number(d.invoiceTotalValue ?? 0) || null;
          const vencIso = String(d.invoiceDueDate ?? venc).slice(0, 10);
          const parcelaRep = await valorParcelaAcordo(supabase, cpf);
          if (!valorCompativelComParcela(valor, parcelaRep)) {
            console.warn('[IAGO] repescagem bloqueada: valor diferente da parcela', { valor, parcelaRep });
            return false;
          }
          const txt = [
            `Prontinho${nomeCliente0 ? `, ${primeiroNome(nomeCliente0)}` : ''}! Segue sua parcela atualizada 🙏`,
            '',
            valor ? `💰 *Valor:* ${fmtBRL(valor)}` : null,
            `📅 *Vencimento:* ${br(vencIso)}`,
            d.pixCode ? `\n🔑 *PIX copia e cola:*\n${d.pixCode}` : null,
            d.invoiceUrl ? `\n📄 *Boleto (PDF):* ${d.invoiceUrl}` : null,
            !d.invoiceUrl && d.barcode ? `\n📄 *Linha digitável do boleto:*\n${d.barcode}` : null,
          ].filter(Boolean).join('\n');
          await enviarTexto(supabase, contato, txt.slice(0, 3500));
          await supabase.from('ume_boleto_log').insert({
            user_id: null, cpf, borrower_id: consulta.borrowerId, invoice_id: String(d.id ?? '') || null,
            valor, vencimento: vencIso, invoice_url: String(d.invoiceUrl ?? '') || null, origem: 'iago', ambiente,
          });
          // Atualiza o vencimento da parcela pendente mais antiga do acordo ativo
          try {
            const { data: ac } = await supabase.from('acordos').select('id')
              .eq('cliente_cpf', cpf).order('criado_em', { ascending: false }).limit(1).maybeSingle();
            if (ac?.id) {
              const { data: p } = await supabase.from('pagamentos').select('id')
                .eq('acordo_id', ac.id).eq('status', 'pendente')
                .order('numero_parcela', { ascending: true }).limit(1).maybeSingle();
              if (p?.id) await supabase.from('pagamentos').update({ data_prevista: vencIso }).eq('id', p.id);
            }
          } catch (e) { console.error('[IAGO] repescagem: falha ao atualizar vencimento', String(e)); }
          return true;
        };
        const nomeCliente0 = String((estado as any).contexto?.nome_informado || '').trim();

        const ehNao = /n[aã]o,?\s*obrigad/i.test(t);

        if (ehNao) {
          await enviarTexto(supabase, contato, 'Tudo bem! Se mudar de ideia, é só me chamar aqui que envio a parcela atualizada. 🙏');
          await salvarCtx({ repescagem_aguardando_data: false, repescagem_pedido_em: null, repescagem_confirmar_novo_pedido: false });
          await finalizarEntrada();
          return json({ success: true, etapa: 'repescagem_recusou' });
        }
        if ((aguardandoData || ehAlterar || extrairData(t)) && !pedidoEm) {
          await salvarCtx({ repescagem_aguardando_data: true, repescagem_confirmar_novo_pedido: true });
          await enviarTexto(supabase, contato, CONFIRMAR_PEDIDO_REPESCAGEM);
          await finalizarEntrada();
          return json({ success: true, etapa: 'repescagem_confirmar_pedido' });
        }
        if (ctxRep.repescagem_confirmar_novo_pedido && ehSim && pedidoEm) {
          await salvarCtx({ repescagem_aguardando_data: true, repescagem_confirmar_novo_pedido: false });
          await enviarTexto(supabase, contato, PERGUNTA_DATA_REPESCAGEM);
          await finalizarEntrada();
          return json({ success: true, etapa: 'repescagem_pediu_data' });
        }
        if (veioDoTemplate && ehSim && !aguardandoData && !extrairData(t)) {
          if (await emitir(hoje)) {
            await salvarCtx({ repescagem_aguardando_data: false, repescagem_pedido_em: null, repescagem_confirmar_novo_pedido: false });
            await finalizarEntrada();
            return json({ success: true, etapa: 'repescagem_boleto_hoje' });
          }
          await registrarEsperaHumana(supabase, contato_id, 'emissão de parcela não concluída');
          await transferirParaHumano('emissão de parcela não concluída');
          await finalizarEntrada();
          return json({ success: true, etapa: 'aguardando_humano', enviadas: 0 });
        } else if (ehAlterar && !aguardandoData) {
          await salvarCtx({ repescagem_aguardando_data: true, repescagem_confirmar_novo_pedido: false });
          await enviarTexto(supabase, contato, PERGUNTA_DATA_REPESCAGEM);
          await finalizarEntrada();
          return json({ success: true, etapa: 'repescagem_pediu_data' });
        } else if (aguardandoData || veioDoTemplate) {
          const dt = extrairData(t);
          if (dt && dataPermitidaRepescagem(dt, hoje, pedidoEm)) {
            await salvarCtx({ repescagem_aguardando_data: true });
            if (await emitir(dt, true)) {
              await salvarCtx({ repescagem_aguardando_data: false, repescagem_pedido_em: null, repescagem_confirmar_novo_pedido: false });
              await finalizarEntrada();
              return json({ success: true, etapa: 'repescagem_boleto_nova_data' });
            }
            await registrarEsperaHumana(supabase, contato_id, 'emissão de parcela não concluída');
            await transferirParaHumano('emissão de parcela não concluída');
            await finalizarEntrada();
            return json({ success: true, etapa: 'aguardando_humano', enviadas: 0 });
          } else if (dt) {
            await salvarCtx({ repescagem_aguardando_data: true });
            await enviarTexto(supabase, contato, DATA_FORA_REPESCAGEM);
            await finalizarEntrada();
            return json({ success: true, etapa: 'repescagem_data_fora_limite' });
          } else if (aguardandoData) {
            await salvarCtx({ repescagem_aguardando_data: true });
            await enviarTexto(supabase, contato, DATA_INVALIDA_REPESCAGEM);
            await finalizarEntrada();
            return json({ success: true, etapa: 'repescagem_data_invalida' });
          }
        }
        // Falha na emissão ou mensagem fora do fluxo => segue o fluxo normal
      }
    }

    // ===== Pedido de boleto/PIX em conversa UME => gera pela API oficial e responde na hora =====
    if (false && cpf && !modoAquecimento && credorBoletoAutomatico(credorCaixa) && ehPedidoBoleto(textoAtual)) { // desligado: só o botão QUERO O BOLETO envia
      try {
        const idSftpBol = await borrowerIdSftp(supabase, cpf);
        const consultaBol = idSftpBol ?? await consultarUme(supabase, cpf, { perfil: 'essencial', aguardarCache: false });
        if (consultaBol.encontrado && consultaBol.borrowerId) {
          const ambiente = Deno.env.get('UME_PRD_LIBERADO') === 'true' ? 'prd' : 'dev';
          const venc = vencimentoDiaUtil(hojeSP());
          const r = await gerarBoletoCpf(supabase, alvoUme(ambiente, await contaUmeDaInstancia(supabase, (contato as any).instancia_id)), {
            cpf, borrowerId: consultaBol.borrowerId, vencimento: venc,
          });
          if (r.ok) {
            const d = r.data as Record<string, unknown>;
            const valor = Number(d.invoiceTotalValue ?? 0) || null;
            const vencIso = String(d.invoiceDueDate ?? venc).slice(0, 10);
            const textoBoleto = [
              `Aqui está seu boleto${consultaBol.nome ? `, ${primeiroNome(consultaBol.nome)}` : ''}! 🙏`,
              '',
              valor ? `💰 *Valor:* ${fmtBRL(Number(valor))}` : null,
              `📅 *Vencimento:* ${vencIso.split('-').reverse().join('/')}`,
              d.pixCode ? `\n🔑 *PIX copia e cola:*\n${d.pixCode}` : null,
              d.invoiceUrl ? `\n📄 *Boleto (PDF):* ${d.invoiceUrl}` : null,
              !d.invoiceUrl && d.barcode ? `\n📄 *Linha digitável do boleto:*\n${d.barcode}` : null,
            ].filter(Boolean).join('\n');
            await enviarTexto(supabase, contato, textoBoleto.slice(0, 3500));
            await supabase.from('ume_boleto_log').insert({
              user_id: null,
              cpf,
              borrower_id: consultaBol.borrowerId,
              invoice_id: String(d.id ?? '') || null,
              valor,
              vencimento: vencIso,
              invoice_url: String(d.invoiceUrl ?? '') || null,
              origem: 'iago',
              ambiente,
            });
            const agoraBol = new Date().toISOString();
            await supabase.from('iago_conversa_estado').update({
              cpf,
              ultima_msg_em: agoraBol,
              ultima_msg_cliente_em: agoraBol,
            }).eq('id', estado.id);
            await finalizarEntrada();
            console.log('[IAGO] boleto UME enviado', { contato_id, cpf: mask(cpf), ambiente });
            return json({ success: true, etapa: 'boleto_enviado' });
          }
          console.error('[IAGO] UME recusou boleto', r.status, JSON.stringify(r.data).slice(0, 300));
        }
      } catch (e) {
        console.error('[IAGO] falha ao gerar boleto UME', String((e as Error)?.message || e));
      }
      // Falha => segue o fluxo normal (IA responde ou escala para humano)
    }

    // ===== Nome do cliente: cadastro > informado/confirmado > enviado por nós > perfil do WhatsApp =====
    const ctxNome = (estado.contexto || {}) as any;
    let nomeInformado = nomeClienteConfiavel(ctxNome.nome_informado);
    let nomePedido = !!ctxNome.nome_pedido;
    const nomePerfil = String((contato as any).nome_perfil || '').trim();
    const perfilOk = nomePerfilConfiavel(nomePerfil);
    // Nome que já usamos na saudação das nossas mensagens (campanha/template)
    const nomeEnviadoPorNos = nomeDeSaudacaoEnviada(historico);

    const gravarNome = async (nome: string) => {
      nomeInformado = nome;
      const novo = { ...ctxNome, nome_informado: nome, nome_pedido: true };
      await supabase.from('iago_conversa_estado').update({ contexto: novo }).eq('id', estado.id);
      estado.contexto = novo;
      nomePedido = true;
      if (!perfilOk) {
        await supabase.from('meta_whatsapp_contatos').update({ nome }).eq('id', contato_id);
      }
      console.log('[IAGO] nome do cliente gravado', { contato_id });
    };

    if (!nomeInformado && !proposta?.nomeCliente && !nomePorTelefone) {
      const detectado = extrairNomeInformado(textoAtual);
      if (detectado && (nomePedido || !perfilOk)) {
        await gravarNome(detectado);
      } else if (nomeEnviadoPorNos && ehConfirmacaoIdentidade(textoAtual)) {
        // Cliente confirmou que é a pessoa que nomeamos na abertura => nome resolvido
        await gravarNome(nomeEnviadoPorNos);
      }
    }

    const nomeCliente = nomeClienteConfiavel(proposta?.nomeCliente) || nomeClienteConfiavel(nomePorTelefone) || nomeInformado
      || nomeEnviadoPorNos || (perfilOk ? nomePerfil : '');
    const precisaPerguntarNome = !nomeCliente && !nomePedido;



    // ===== Cliente já tem acordo => humano assume (no aquecimento, o IAGO segue conversando) =====
    if (temAcordo && !modoAquecimento && !atendimentoTotal) {
      await supabase.from('iago_conversa_estado')
        .update({ cpf, aguardando_humano: travaHumano(), etapa: 'ja_tem_acordo', followup_em: null })
        .eq('id', estado.id);
      await avisarEmergencia(supabase,
        `👤 *IAGO — atendimento humano necessário*\n\n` +
        `Cliente: ${nomeCliente || '(sem nome)'}\n` +
        `Telefone: ${(contato as any).telefone || (contato as any).bsuid}\n` +
        `CPF: ${cpfFormatado(cpf)}\n` +
        (credorCaixa ? `Credor: ${credorCaixa}\n` : '') +
        `Motivo: já possui acordo lançado${atendenteAcordo ? ` (atendente: ${atendenteAcordo})` : ''}\n\n` +
        `Assuma a conversa no Inbox Meta Oficial.`, contato_id);
      await finalizarEntrada();
      return json({ success: true, etapa: 'ja_tem_acordo' });
    }

    // ===== Redação da resposta =====
    const ctxAnterior = { ...(estado.contexto || {}) } as any;
    const escolhaLegadaAcimaTeto = tetoIagoAplicavel && !temAcordo && escolhaAcimaTetoIago(String(ctxAnterior.opcao_escolhida || ''));
    if (escolhaLegadaAcimaTeto) {
      ctxAnterior.opcao_escolhida = null;
      ctxAnterior.entrada_pendente = null;
      // A change in allowed quantity does not erase a date the customer chose.
    }
    const escolhaAnterior = String(ctxAnterior.opcao_escolhida || '');
    const etapaAnterior = String(estado.etapa || 'inicio');

    // Botão ou intenção curta de renegociar: apresenta a proposta autorizada sem
    // gastar IA e sem alterar as condições. A proposta anterior tem prioridade absoluta.
    const dadosPropostaBotao = dadosPropostaNegociacaoAtendente({
      texto: textoAtual,
      pedidoOpcoes: pedidoOpcoes(textoAtual) && !detectarEscolha(textoAtual),
      modoCaixaPadrao,
      temAcordo,
      multiplosCandidatos,
      propostaPrevia,
      proposta,
      nomeCliente,
    });

    const acolhimentoBotao = acolhimentoBotaoAtendente(textoAtual, modoCaixaPadrao);
    const orientacaoBloqueio = modoCaixaPadrao && !modoVendas && !modoAquecimento && !credorAmbiguo && imagemCtx?.classificacao !== 'comprovante'
      ? respostaRelatoBloqueio(textoAtual, credorCaixa || '')
        || (escolhaAnterior && /^(ume|odres(?: cred)?)$/i.test(credorCaixa || '') && (perguntaNeutraSemAlteracao(textoAtual)
          && (ctxAnterior.entrada_pendente || entradasTurnoPix(historico, textoAtual).some(aceiteNegociacao))
          || aceiteNegociacao(textoAtual) && termosEntregues(historico, ctxAnterior.resumo_negociacao || null, ctxAnterior.termos_negociacao || null, hojeSP()))
          ? null : orientarDesbloqueioNegociacao(entradasTurnoPix(historico, textoAtual), credorCaixa || '')) : null;
    const resultado = orientacaoBloqueio
      ? { mensagens: [orientacaoBloqueio], escalar: false, motivo: 'relato de possível bloqueio do aparelho; orientação sem aceite financeiro' }
      : dadosPropostaBotao
      ? {
          mensagens: [textoPropostaAtendente(dadosPropostaBotao, String(iago.nome || 'Iago').trim().toLowerCase().replace(/\b\p{L}/gu, (letra) => letra.toUpperCase()))],
          escalar: false,
          motivo: botaoFalarAtendente
            ? 'cliente tocou em Falar com atendente; proposta apresentada'
            : 'cliente demonstrou intenção de renegociar; proposta apresentada',
        }
      : acolhimentoBotao ? { mensagens: [acolhimentoBotao], escalar: false, motivo: 'botão de atendimento acolhido sem oferta financeira' }
      : await gerarResposta({
      cfg, itens: temAcordo && atendimentoTotal ? [...itens, { tipo: 'regra', gatilho: 'acordo ativo', conteudo: 'Este cliente JÁ TEM ACORDO ATIVO. Não ofereça nova proposta nem desconto. Ajude com o que ele pedir: se quiser alterar a data, pergunte para qual dia (até 7 dias) e confirme; se pedir boleto/PIX, diga que vai enviar a parcela atualizada; tire dúvidas sobre parcelas com educação. Sempre responda, nunca deixe sem retorno.', ativo: true }] : itens, historico, texto: textoAtual, proposta: temAcordo && atendimentoTotal ? null : proposta, temAcordo: false, credorCaixa, credorAmbiguo,
      nomeCliente, primeiroToque: estado.etapa === 'inicio' && !historico.some((m) => m.direcao === 'saida'),
      cpfIdentificado: !!cpf, cpfPorTelefone, multiplosCandidatos,
      etapaNegociacao: etapaAnterior, escolhaAnterior, imagemCtx,
      qualificacoes: await quals(),
      propostaPrevia, respostaAutomatica, precisaPerguntarNome, modoAquecimento, modoCaixaPadrao, modoVendas, mercadoUsa, mercadoCobranca, mercadoLimpaNome,
    });

    // ===== BLACK FRIDAY: avisa o admin no WhatsApp quando o lead demonstra interesse (1x por contato) =====
    if (modoVendas && (resultado as any)?.interessado) {
      try {
        const tel = String((contato as any).telefone || '');
        await notificarAdmin(supabase, {
          tipo: mercadoLimpaNome ? 'limpa_nome_interesse' : mercadoCobranca ? 'cobranca_b2b_interesse' : mercadoUsa ? 'usa_b2b_interesse' : 'black_friday_interesse',
          chaveIdempotencia: `${mercadoLimpaNome ? 'ln' : mercadoCobranca ? 'cob' : mercadoUsa ? 'usa' : 'bf'}_interesse_${contato_id}`,
          umaVezPorChave: true,
          mensagem: `🎯 LEAD INTERESSADO — ${mercadoLimpaNome ? 'LIMPA NOME' : mercadoCobranca ? 'B2B COBRANÇA' : mercadoUsa ? 'USA B2B 🇺🇸' : 'BLACK FRIDAY'}\n\n🏢 ${nomeCliente || 'Empresa'}\n📱 ${tel}\n💬 "${String(textoAtual || '').slice(0, 300)}"\n📌 ${(resultado as any).interesse_resumo || ''}\n\n👉 Abra o Inbox na caixa ${mercadoLimpaNome ? 'LIMPA NOME' : mercadoCobranca ? 'B2B COBRANÇA' : mercadoUsa ? 'USA B2B' : 'BLACK FRIDAY'} e assuma a conversa.`,
        });
      } catch (e: any) { console.error('[IAGO] aviso interesse BF falhou', e?.message || e); }
    }

    if (modoVendas && (resultado as any)?.encerrar) {
      await supabase.from('iago_conversa_estado')
        .update({ etapa: 'vendas_encerrado', followup_em: null, followup_feito: true }).eq('id', estado.id);
      await finalizarEntrada();
      console.log('[IAGO] vendas encerrado (ia)', { contato_id });
      return json({ success: true, skipped: 'vendas encerrado (sem_interesse)' });
    }

    // ===== A IA entendeu que não é o titular (mesmo com erro de escrita) => encerra =====
    // Durante negociação (escolha/data), nunca encerra: escala para o humano.
    const naoEhTitular = resultado?.nao_e_titular === true || String(resultado?.nao_e_titular || '').toLowerCase() === 'sim';
    if (naoEhTitular && !emNegociacao && !ehContextoNegociacao(textoAtual)) {
      return await encerrarNumeroErrado('ia');
    }





    let mensagens: string[] = Array.isArray(resultado?.mensagens)
      ? resultado.mensagens
          .filter((m: any) => {
            const candidata = normalizarTexto(m);
            if (!candidata) return false;
            return !saidasRecentes.some((anterior) =>
              anterior === candidata ||
              (anterior.length >= 30 && candidata.length >= 30 &&
                (anterior.includes(candidata) || candidata.includes(anterior)))
            );
          })
          .map((m: any) => String(m).trim())
          .slice(0, 3)
      : [];

    mensagens = garantirAcolhimentoNatural(
      mensagens,
      estado.etapa === 'inicio' && !historico.some((m) => m.direcao === 'saida'),
      modoCaixaPadrao,
    );

    // ===== Escolha da forma de pagamento => confirmar a DATA antes de chamar humano =====
    let escalar = modoAquecimento ? false : !!resultado?.escalar;
    let escalouPorDuvida = modoAquecimento ? false : !!resultado?.escalar;

    let motivo = String(resultado?.motivo || '');
    if (modoCaixaPadrao && !acolhimentoBotao && cpf && !temAcordo && !proposta && !propostaPrevia) {
      escalar = true;
      escalouPorDuvida = true;
      motivo = 'Nenhum débito em aberto localizado no sistema; conferência humana necessária';
      mensagens = ['Não localizei débitos em aberto com esses dados. Vou chamar uma pessoa da nossa equipe para conferir e continuar com você.'];
    }
    // Identidade negada durante a negociação: não encerra, chama o humano.
    if (naoEhTitular && !modoAquecimento) {
      escalar = true;
      escalouPorDuvida = true;
      if (!motivo) motivo = 'cliente questionou a identidade durante a negociação';
    }

    let etapaNova = escalar ? 'aguardando_humano' : ((proposta || dadosPropostaBotao) ? 'proposta' : 'conversando');
    let dataAcordada: string | null = ctxAnterior.data_pagamento || null;
    let reperguntouData = !!ctxAnterior.reperguntou_data;

    const escolhaTextoOk = escolhaConfiavel(textoAtual, !!respostaAutomatica);
    const escolhaIA = escolhaTextoOk ? String((resultado as any)?.escolha || '').trim() : '';
    const turnoNegociacao = entradasTurnoPix(historico, textoAtual);
    const escolhaTurno = turnoNegociacao.filter(t => escolhaConfiavel(t, !!respostaAutomatica))
      .map(t => detectarEscolha(t)).filter(Boolean).at(-1);
    // UME/Odres na PADRÃO: a escolha precisa estar nas palavras do cliente, nunca só na leitura do modelo.
    const travaAplicavel = modoCaixaPadrao && !modoVendas && !modoAquecimento && /^(ume|odres(?: cred)?)$/i.test(credorCaixa || '');
    const duvidaPeriodicidade = travaAplicavel && ehDuvidaPeriodicidadeParcelas(textoAtual);
    const escolhaIAValida = !travaAplicavel || (escolhaComEvidencia(escolhaIA, turnoNegociacao) && !turnoNegociacao.some(t => dataPix(t, hojeSP(), false) && !detectarEscolha(t))) ? escolhaIA : '';
    const escolhaBruta = escolhaTurno || escolhaIAValida || (escolhaTextoOk ? detectarEscolha(textoAtual) : '') || escolhaAnterior || aceitePixNegociacao?.escolha || '';
    const escolhaInvalidaTeto = tetoIagoAplicavel && !temAcordo && (escolhaAcimaTetoIago(escolhaBruta) || (!escolhaBruta && (escolhaLegadaAcimaTeto || textoAcimaTetoIago(textoAtual))));
    const escolha = escolhaInvalidaTeto ? '' : escolhaBruta;

    const hojeIA = String((resultado as any)?.pagamento_hoje || '').toLowerCase();
    let pagamentoHoje: 'sim' | 'nao' | 'indefinido' =
      hojeIA === 'sim' || hojeIA === 'nao' ? (hojeIA as 'sim' | 'nao') : 'indefinido';
    if (pagamentoHoje === 'indefinido' && (etapaAnterior === 'escolha_feita' || escolhaIA || escolhaAnterior)) {
      pagamentoHoje = respostaPagamentoHoje(textoAtual);
    }

    let fallbackMsg = '';
    let dataIsoEscolha: string | null = null;
    let acordoIagoOk = false;
    let acordoPagamentoId: string | null = null;
    let mensagemPagamento: string | null = null;
    let entradaPendente: string | null = null;
    let termosPendentes: TermosNegociacao | null = null;
    const negociarComTrava = !!escolha && travaAplicavel;
    const dataClienteAnterior = aceitePixNegociacao?.data || (etapaAnterior === 'confirmar_entrada' ? ctxAnterior.entrada_pendente : null) || dataClienteNaNegociacao(historico, hojeSP());
    // Dúvida, reclamação ou outro pedido no meio da negociação: responde ao que foi dito,
    // guarda as condições pendentes e não repete a pergunta de data/confirmação.
    const aceiteFormaAtual = etapaAnterior === 'confirmar_entrada' && aceiteFormaPagamento(textoAtual,
      !!termosEntregues(historico, ctxAnterior.resumo_negociacao || null, ctxAnterior.termos_negociacao || null, hojeSP()));
    const aceiteComPerguntaAgenda = perguntaNeutraSemAlteracao(textoAtual) && (turnoNegociacao.some(aceiteNegociacao) || !!ctxAnterior.entrada_pendente);
    const conversaLivre = !aceiteComPerguntaAgenda && !aceiteFormaAtual && !aceitePixNegociacao && !escolhaTurno && negociarComTrava && escolha === escolhaAnterior
      && (assuntoNegociacao(turnoNegociacao, hojeSP()) === 'outro' || duvidaPeriodicidade) && !correcaoPagamentoVista(turnoNegociacao, escolha);
    if (orientacaoBloqueio) {
      // A device complaint is never a payment choice, date, or financial acceptance.
      escalar = false; escalouPorDuvida = false;
      etapaNova = escolhaTurno && escolhaTurno !== escolhaAnterior ? 'aguardando_data' : etapaAnterior;
      dataAcordada = dataClienteAnterior;
      entradaPendente = escolhaTurno && escolhaTurno !== escolhaAnterior ? null : ctxAnterior.entrada_pendente || null;
      termosPendentes = ctxAnterior.termos_negociacao || null;
      mensagens = [orientacaoBloqueio];
    } else if (conversaLivre) {
      entradaPendente = ctxAnterior.entrada_pendente || null;
      termosPendentes = ctxAnterior.termos_negociacao || null;
      if (!escalar && ['confirmar_entrada', 'aguardando_data', 'entrada_fora_prazo'].includes(etapaAnterior)) etapaNova = etapaAnterior;
      if (!mensagens.length && !escalar) {
        escalar = true; escalouPorDuvida = true;
        motivo = 'sem resposta nova para a dúvida do cliente durante a negociação';
      }
    } else if (negociarComTrava) {
      const atual = conduzirNegociacao({ textos: turnoNegociacao, hoje: hojeSP(), escolha, etapa: etapaAnterior,
        pendente: escolha === escolhaAnterior ? (ctxAnterior.entrada_pendente || null) : null,
        credor: credorCaixa || '', anterior: dataClienteAnterior,
        principal: principalNegociacao,
        termosEnviados: termosEntregues(historico, ctxAnterior.resumo_negociacao || null, ctxAnterior.termos_negociacao || null, hojeSP()) });
      const decisao = atual.decisao;
      termosPendentes = atual.termos;
      escalar = decisao.acao === 'fechar' || decisao.acao === 'conferir';
      escalouPorDuvida = decisao.acao === 'conferir';
      dataIsoEscolha = decisao.acao === 'fechar' ? decisao.data : null;
      entradaPendente = decisao.acao === 'confirmar' ? decisao.data : null;
      dataAcordada = decisao.data;
      etapaNova = decisao.acao === 'confirmar' ? 'confirmar_entrada' : decisao.acao === 'limite'
        ? 'entrada_fora_prazo' : decisao.acao === 'encerrar' ? 'negociacao_sem_data' : 'aguardando_data';
      mensagens = decisao.mensagem ? [decisao.mensagem] : [];
      motivo = `entrada validada: ${decisao.acao}`;
    } else if (escolha) {
      const dataBruta = String((resultado as any)?.data_pagamento || '').trim();
      const dataInfo = classificarDataPagamento(dataBruta || textoAtual);
      const dataResolvida = dataInfo.classe === 'indefinido' ? null : dataInfo;
      dataIsoEscolha = dataResolvida?.classe === 'hoje' || (pagamentoHoje === 'sim' && !dataResolvida)
        ? hojeSP() : (dataResolvida?.dataIso || null);

      if (dataResolvida?.classe === 'hoje' || (pagamentoHoje === 'sim' && !dataResolvida)) {
        escalar = true;
        dataAcordada = 'hoje';
        acordoFechado = true;
        motivo = `cliente escolheu ${escolha} e vai pagar hoje`;
      } else if (dataResolvida?.classe === 'dentro_do_mes') {
        escalar = true;
        dataAcordada = dataResolvida.label;
        acordoFechado = true;
        motivo = `cliente escolheu ${escolha} e vai pagar em ${dataResolvida.label}`;
      } else if (dataResolvida?.classe === 'fora_do_mes') {
        escalar = true;
        dataAcordada = dataResolvida.label;
        motivo = `cliente escolheu ${escolha}, mas informou data FORA do mês atual (${dataResolvida.label})`;
      } else if (pagamentoHoje === 'nao' || etapaAnterior === 'aguardando_data') {
        if (etapaAnterior === 'aguardando_data' && reperguntouData) {
          escalar = true;
          motivo = `cliente escolheu ${escolha} mas não definiu a data do pagamento`;
        } else {
          escalar = false;
          etapaNova = 'aguardando_data';
          reperguntouData = etapaAnterior === 'aguardando_data';
          fallbackMsg = 'Sem problema! Que dia você consegue realizar o pagamento?';
        }
      } else if (etapaAnterior !== 'escolha_feita') {
        escalar = false;
        etapaNova = 'escolha_feita';
        const pn = primeiroNome(nomeCliente);
        fallbackMsg = `Perfeito${pn ? `, ${pn}` : ''}! Escolha anotada. Você consegue realizar o pagamento hoje?`;
      } else {
        escalar = false;
        etapaNova = 'escolha_feita';
        if (pagamentoHoje === 'indefinido' && !(mensagens || []).length) {
          fallbackMsg = 'Só para confirmar: você consegue realizar o pagamento hoje? Responda SIM ou NÃO.';
        }
      }
    }
    if (escolhaInvalidaTeto && !orientacaoBloqueio) {
      escalar = false; escalouPorDuvida = false; acordoFechado = false;
      dataIsoEscolha = null; dataAcordada = dataClienteAnterior; entradaPendente = null; termosPendentes = null;
      etapaNova = 'proposta'; fallbackMsg = ''; mensagens = [MENSAGEM_LIMITE_IAGO];
    }
    // ===== UME / Odres Cred: o próprio IAGO formaliza o acordo e envia o PIX na conversa =====
    // Novo Mundo e demais credores seguem para o humano. Qualquer recusa mantém a transferência.
    if (escalar && escolha && dataIsoEscolha && cpf && modoCaixaPadrao && !modoVendas && !modoAquecimento
      && negociarComTrava
      && imagemCtx?.classificacao !== 'comprovante' && !/novo\s*mundo/i.test(credorCaixa || '')) {
      try {
        const fechamento = await fecharNegociacaoAutorizada(!!cpf, () => efetivarAcordoIago(supabase, {
          cpf, escolha, vencimento: dataIsoEscolha, hoje: hojeSP(), totalEsperado: termosPendentes?.total,
          telefone: String((contato as any).telefone || ''), instanciaId: (contato as any).instancia_id,
          confirmacaoAtual: async () => {
            const { data, error } = await supabase.from('meta_whatsapp_mensagens').select('id, criado_em, direcao, conteudo, transcricao, origem_envio')
              .eq('instancia_id', contato.instancia_id).eq('telefone', contato.telefone || '')
              .gte('criado_em', ultimaEntrada!.criado_em).order('criado_em', { ascending: false }).order('id', { ascending: false }).limit(20);
            return !error && confirmacaoAindaAtual(data || [], ultimaEntrada?.id || '');
          },
        }));
        const r = fechamento.resultado;
        if (r?.ok) {
          acordoPagamentoId = r.acordoId;
          if (!r.acordoId || (!r.pixCode && !r.invoiceUrl && !r.barcode)) {
            await avisarFalhaPagamentoIago(supabase, { contato, hoje: hojeSP(), motivo: 'boleto_nao_emitido', escolha, data: dataIsoEscolha, acordoId: r.acordoId });
            await registrarEsperaHumana(supabase, contato_id, 'acordo formalizado; boleto/PIX pendente');
            await etiquetarAcordoFechado(supabase, contato_id);
            await aplicarEtiquetaRodrigo(supabase, contato_id);
            await etiquetarAguardandoHumano(supabase, contato_id);
            return json({ success: false, etapa: 'acordo_boleto_pendente', enviadas: 0, acordoId: r.acordoId });
          }
          mensagemPagamento = mensagemAcordoIago(r, primeiroNome(nomeCliente || r.nome));
          acordoIagoOk = true;
          acordoIagoTurno = true;
          acordoFechado = true;
          escalar = false;
          etapaNova = 'acordo_fechado_iago';
          motivo = `IAGO formalizou ${escolha} (${r.credor}) com vencimento ${dataIsoEscolha}`;
          mensagens = [orientarDesbloqueioNegociacao(turnoNegociacao, r.credor || credorCaixa || ''), mensagemAcordoIago(r, primeiroNome(nomeCliente || r.nome)), mensagemPosPixIago(r)].filter(Boolean) as string[];
          console.log('[IAGO] acordo formalizado automaticamente', { contato_id, cpf: mask(cpf), credor: r.credor, parcelas: r.parcelas });
        } else {
          await avisarFalhaPagamentoIago(supabase, { contato, hoje: hojeSP(), motivo: r?.motivo, escolha, data: dataIsoEscolha });
          mensagens = [];
          escalouPorDuvida = true;
          motivo = `${motivo}; fechamento automático recusado (${r?.motivo || 'falha_inconclusiva'})`;
          console.log('[IAGO] fechamento automático recusado', { contato_id, motivo: r?.motivo });
        }
      } catch (e) {
        mensagens = [];
        escalouPorDuvida = true;
        console.error('[IAGO] falha no fechamento automático', String((e as Error)?.message || e));
        await avisarFalhaPagamentoIago(supabase, { contato, hoje: hojeSP(), motivo: e, escolha, data: dataIsoEscolha, acordoId: acordoPagamentoId });
      }
    }

    // Comprovante de pagamento: sempre agradece e passa para um humano validar.
    const ehComprovante = imagemCtx?.classificacao === 'comprovante';
    if (ehComprovante) {
      escalar = true;
      if (!motivo) motivo = 'cliente enviou comprovante de pagamento';
      if (!mensagens.length) {
        const pn = primeiroNome(nomeCliente);
        mensagens = [`Recebi${pn ? `, ${pn}` : ''}! Vou encaminhar seu comprovante para a equipe validar o pagamento e já te damos retorno. 🙏`];
      }
    }
    // Caixa AQUECIMENTO: nunca escala. Sempre responde e mantém a conversa viva.
    if (modoAquecimento) {
      escalar = false;
      if (etapaNova === 'aguardando_humano') etapaNova = 'conversando';
      const transferencia = /(especialista|colega|transferir|transfiro|outro atendente|vou passar|nossa equipe vai)/i;
      mensagens = mensagens.filter((m) => !transferencia.test(String(m)));
    }
    if (escalar) etapaNova = 'aguardando_humano';

    // Não deixa a IA prometer transferência quando ainda falta confirmar a data.
    if (!escalar && fallbackMsg) {
      const transferencia = /(especialista|colega|transferir|transfiro|outro atendente|vou passar)/i;
      mensagens = mensagens.filter((m) => !transferencia.test(m));
      const perguntou = etapaNova === 'aguardando_data' ? /(que dia|qual dia|quando)/i : /hoje/i;
      if (!mensagens.some((m) => perguntou.test(m))) {
        mensagens = [...mensagens.slice(0, 1), fallbackMsg];
      }
    }

    // Dúvida que ele não sabe responder / assunto proibido: NÃO envia nada.
    // Apenas escala para humano (etiqueta + aviso) para não dar resposta errada.
    // Logo após a saudação do botão "Falar com atendente", não escala por dúvida: apresenta a proposta.
    if (escalouPorDuvida && !escolha && !ehComprovante && (estado.contexto as any)?.saudacao_botao_atendente && !(estado.contexto as any)?.proposta_pos_saudacao && mensagens.length) {
      escalar = false; escalouPorDuvida = false;
      if (etapaNova === 'aguardando_humano') etapaNova = 'conversando';
    }
    // Regras do dono: desbloqueio do aparelho e recusa da condição máxima do IAGO (10x).
    if (!orientacaoBloqueio && modoCaixaPadrao && (!escolha || conversaLivre) && !ehComprovante) {
      const txtCli = String(ultimaEntrada?.conteudo || '');
      const saidas = historico.filter((m: any) => m.direcao === 'saida');
      const ultSaida = String(saidas[saidas.length - 1]?.conteudo || '');
      const jaEncerrou = saidas.slice(-3).some((m: any) => String(m.conteudo || '').includes(MARCA_ENCERRAMENTO));
      const ofereceuTeto = saidas.slice(-4).some((m: any) => ofereceuCondicaoMaxima(String(m.conteudo || '')));
      if (ehPerguntaDesbloqueio(txtCli)) {
        escalar = false; escalouPorDuvida = false;
        if (etapaNova === 'aguardando_humano') etapaNova = 'conversando';
        if (!mensagens.some((m) => /wi-?fi/i.test(m))) mensagens = [respostaDesbloqueioCredor(credorCaixa || ''), ...mensagens].slice(0, 2);
      } else if (jaEncerrou && ehRespostaCurtaNeutra(txtCli)) {
        escalar = false; escalouPorDuvida = false; mensagens = [];
        console.log('[IAGO] silêncio após encerramento de recusa', { contato_id });
      } else if (ofereceuTeto && ehRecusaProposta(txtCli) && !jaEncerrou) {
        escalar = false; escalouPorDuvida = false;
        if (etapaNova === 'aguardando_humano') etapaNova = 'conversando';
        mensagens = [textoEncerramentoRecusa(primeiroNome(nomeCliente))];
      }
      void ultSaida;
    }
    if (escalar && escalouPorDuvida && !ehComprovante) {
      // Sem aviso ao cliente: só etiqueta Aguardando Humano + atendente do rodízio.
      mensagens = [];
      console.log('[IAGO] escalada por dúvida', { contato_id, motivo, avisouCliente: mensagens.length > 0 });
    }

    // Vendas B2B: no máximo 1 mensagem por resposta (cada envio é cobrado pela Meta).
    if (modoVendas && mensagens.length > 1) mensagens = mensagens.slice(0, 1);

    // Aquecimento: a conversa nunca pode ficar sem resposta.
    if (modoAquecimento && !modoVendas && !mensagens.length) {
      const pn = primeiroNome(nomeCliente);
      const genericas = [
        `Entendi${pn ? `, ${pn}` : ''}. E como estão as coisas por aí?`,
        'Certo, me conta mais um pouco sobre isso.',
        'Pode falar, estou acompanhando por aqui.',
        'Ah, entendi. O que você acha disso?',
        'Faz sentido. Como foi isso para você?',
        'Estou por aqui. Quer continuar me contando?',
      ];
      const disponiveis = genericas.filter((m) => !saidasRecentes.includes(normalizarTexto(m)));
      const pool = disponiveis.length ? disponiveis : genericas;
      mensagens = [pool[Math.floor(Math.random() * pool.length)]];
    }

    // Mantém acolhimento curto também nas respostas determinísticas, sem apresentação adicional.
    mensagens = garantirAcolhimentoNatural(
      mensagens,
      estado.etapa === 'inicio' && !historico.some((m) => m.direcao === 'saida'),
      modoCaixaPadrao,
    );


    // Retoma o ponto pendente uma única vez, com outras palavras, depois de responder à dúvida.
    if (!orientacaoBloqueio && conversaLivre && !escalar && mensagens.length && !mensagens.some((m) => String(m).includes(MARCA_ENCERRAMENTO))) {
      const lembrete = lembretePendencia(etapaAnterior, escolha, entradaPendente, hojeSP());
      if (lembrete && !textoRepetido(lembrete, historico.filter((m: any) => m.direcao === 'saida'))) mensagens = [...mensagens.slice(0, 2), lembrete];
    }
    // Última barreira: a IA nunca promete nova negociação acima da permissão.
    if (tetoIagoAplicavel && !temAcordo && !acordoIagoOk && mensagens.some(textoAcimaTetoIago)) {
      mensagens = [MENSAGEM_LIMITE_IAGO];
    }
    // Nunca o mesmo texto duas vezes: o que já foi dito sai da lista antes do envio.
    const planejadas = mensagens.length;
    mensagens = mensagens.filter((m, i) => !textoRepetido(String(m), [
      ...historico.filter((h: any) => h.direcao === 'saida' && h.origem_envio === 'iago'),
      ...mensagens.slice(0, i).map((anterior) => ({ conteudo: String(anterior) })),
    ]));
    let bloqueadas = planejadas - mensagens.length;

    const delay = Math.max(0, Number(cfg.delay_digitacao_seg ?? 4)) * 1000;
    const novosIds: string[] = [];
    let pagamentoAceito = false;
    for (let i = 0; i < mensagens.length; i++) {
      if (delay) await sleep(i === 0 ? Math.min(delay, 6000) : Math.min(delay, 4000));
      if (dadosPropostaBotao && !acordoIagoOk && !await propostaAindaAtual(supabase, contato, ultimaEntradaId)) {
        await finalizarEntrada();
        return json({ success: true, skipped: 'proposta superada por nova entrada' });
      }
      const envio = acordoIagoOk
        ? await enviarPagamentoComprovado(() => enviarTextoBase(supabase, contato, String(mensagens[i]).slice(0, 3500)))
        : await enviarTextoBase(supabase, contato, String(mensagens[i]).slice(0, 3500));
      if (mensagemPagamento && String(mensagens[i]) === mensagemPagamento && !erroEntregaPagamento(envio)) pagamentoAceito = true;
      if (acordoIagoOk && erroEntregaPagamento(envio)) {
        await avisarFalhaPagamentoIago(supabase, { contato, hoje: hojeSP(), motivo: 'envio_nao_realizado', escolha, data: dataIsoEscolha, acordoId: acordoPagamentoId });
      }
      if (envio.repetida) { bloqueadas++; continue; }
      if (envio.destinatarioInvalido) {
        if (acordoIagoOk) break; // Pending financial delivery belongs to Rodrigo, never generic rotation.
        await supabase.from('iago_conversa_estado').update({
          etapa: 'destinatario_sem_whatsapp',
          aguardando_humano: travaHumano(),
          followup_em: null,
          followup_feito: true,
          followup_etapa: 3,
          ultima_msg_cliente_em: new Date().toISOString(),
          contexto: {
            ...(estado.contexto || {}),
            ultimo_motivo: 'UAZAPI recusou o destinatário: número sem WhatsApp ativo',
            ultimo_erro_envio: envio.erro || null,
          },
        }).eq('id', estado.id);
        await transferirParaHumano('destinatário sem WhatsApp ativo');
        await qualificar('Não é o Cliente');
        await finalizarEntrada();
        console.log('[IAGO] destinatário sem WhatsApp — sem novas tentativas automáticas', { contato_id });
        return json({ success: true, skipped: 'destinatario_sem_whatsapp' });
      }
      if (envio.mensagemId) novosIds.push(envio.mensagemId);
    }
    if (acordoIagoOk && !pagamentoAceito) {
      await avisarFalhaPagamentoIago(supabase, { contato, hoje: hojeSP(), motivo: 'envio_nao_realizado', escolha, data: dataIsoEscolha, acordoId: acordoPagamentoId });
      await registrarEsperaHumana(supabase, contato_id, 'acordo formalizado; WhatsApp não confirmou o envio do boleto/PIX');
      await etiquetarAcordoFechado(supabase, contato_id);
      await aplicarEtiquetaRodrigo(supabase, contato_id);
      await etiquetarAguardandoHumano(supabase, contato_id);
      await finalizarEntrada();
      return json({ success: false, etapa: 'acordo_boleto_pendente', enviadas: novosIds.length, acordoId: acordoPagamentoId });
    }
    if (pagamentoAceito && acordoPagamentoId) {
      const { error } = await supabase.from('acordos').update({ boleto_enviado: true }).eq('id', acordoPagamentoId);
      if (error) throw error;
    }
    // Só havia repetição para enviar: silêncio e uma pessoa da equipe assume.
    if (planejadas > 0 && bloqueadas >= planejadas && !escalar && !modoAquecimento && !modoVendas && !acordoIagoOk) {
      escalar = true; escalouPorDuvida = true; etapaNova = 'aguardando_humano';
      motivo = `resposta repetida bloqueada${motivo ? `; ${motivo}` : ''}`;
      console.log('[IAGO] resposta repetida bloqueada; encaminhado em silêncio', { contato_id });
    }

    const agoraIso = new Date().toISOString();
    // Proposta considerada enviada quando valores reais foram para o cliente —
    // inclusive quando vieram de mensagem nossa anterior (campanha/template).
    const propostaEnviada = !!estado.contexto?.proposta_enviada
      || !!propostaPrevia
      || (!!proposta && mensagens.some((m) => /r\$\s*\d/i.test(String(m))));
    await supabase.from('iago_conversa_estado').update({
      cpf: cpf || null,
      etapa: etapaNova,
      aguardando_humano: escalar,
      msgs_dia: dia,
      msgs_hoje: msgsHoje + mensagens.length,
      ultima_msg_em: agoraIso,
      ultima_msg_cliente_em: agoraIso,
      followup_em: null,
      followup_feito: true,
      followup_etapa: 3,

      contexto: {
        ...(estado.contexto || {}),
        msgs_ia: [...idsIA, ...novosIds].slice(-30),
        ultimo_envio_ia: new Date(Date.now() + 2000).toISOString(),
        ultimo_motivo: motivo || null,
        proposta_enviada: propostaEnviada,
        opcao_escolhida: orientacaoBloqueio ? escolhaTurno || ctxAnterior.opcao_escolhida || null : escolha || null,
        data_pagamento: dataAcordada,
        entrada_pendente: entradaPendente,
        termos_negociacao: orientacaoBloqueio ? escolhaTurno && escolhaTurno !== escolhaAnterior ? null : ctxAnterior.termos_negociacao || null : termosPendentes && (conversaLivre || novosIds.length > 0) ? termosPendentes : null,
        resumo_negociacao: orientacaoBloqueio ? escolhaTurno && escolhaTurno !== escolhaAnterior ? null : ctxAnterior.resumo_negociacao || null : termosPendentes && etapaNova === 'confirmar_entrada' && !conversaLivre && novosIds.length > 0 ? mensagens[0] : conversaLivre ? ctxAnterior.resumo_negociacao || null : null,
        reperguntou_data: reperguntouData,
        nome_informado: nomeInformado || (estado.contexto || {}).nome_informado || null,
        nome_pedido: nomePedido || precisaPerguntarNome,
        transferencia_humana_definitiva: modoCaixaPadrao && escalar,
      },

    }).eq('id', estado.id);

    if (liberarTransferenciaBotao && !escalar && novosIds.length > 0) {
      const { data: antigas, error: erroTags } = await supabase.from('meta_whatsapp_contato_etiquetas')
        .select('etiqueta_id, meta_whatsapp_etiquetas!inner(nome)').eq('contato_id', contato_id);
      if (erroTags) throw erroTags;
      const ids = (antigas || []).filter((t: any) => String(t.meta_whatsapp_etiquetas?.nome || '').toLowerCase() === 'aguardando humano').map((t: any) => t.etiqueta_id);
      if (ids.length) {
        const { error } = await supabase.from('meta_whatsapp_contato_etiquetas').delete().eq('contato_id', contato_id).in('etiqueta_id', ids);
        if (error) throw error;
      }
    }

    if (acordoIagoOk && pagamentoAceito) {
      await etiquetarAcordoFechado(supabase, contato_id);
      await aplicarEtiquetaRodrigo(supabase, contato_id).catch((e) => console.error('[IAGO] etiqueta Rodrigo', String(e)));
      // Check-in único 2h depois dentro da janela de 24h (mesmo fluxo do PIX do botão).
      await supabase.from('iago_conversa_estado').update({
        followup_em: new Date(Date.now() + 2 * 3600_000).toISOString(), followup_feito: false, followup_etapa: 0,
        contexto: { ...((estado.contexto || {}) as any), msgs_ia: [...idsIA, ...novosIds].slice(-30),
          ultimo_envio_ia: new Date(Date.now() + 2000).toISOString(), pix_enviado_em: new Date().toISOString(),
          opcao_escolhida: escolha, data_pagamento: dataIsoEscolha, proposta_enviada: true },
      }).eq('id', estado.id);
    }

    if (escalar) {
      if (escalouPorDuvida) await registrarEsperaHumana(supabase, contato_id, motivo || 'dúvida fora do que foi ensinado');
      const etiquetaAtendenteId = await transferirParaHumano(motivo || 'dúvida fora do que foi ensinado');
      if (acordoFechado) {
        await etiquetarAcordoFechado(supabase, contato_id);
        await supabase.from('iago_conversa_estado').update({ contexto: { ...((estado.contexto || {}) as any), negociacao_fechada_iago: true } }).eq('id', estado.id);
      }



      await avisarEmergencia(supabase,
        `👤 *IAGO — preciso de um humano*\n\n` +
        `Cliente: ${nomeCliente || '(sem nome)'}\n` +
        `Telefone: ${(contato as any).telefone || (contato as any).bsuid}\n` +
        (cpf ? `CPF: ${cpfFormatado(cpf)}\n` : '') +
        (credorCaixa ? `Credor: ${credorCaixa}\n` : '') +
        (escolha ? `Opção escolhida: ${escolha}\n` : '') +
        (dataAcordada ? `Pagamento: ${dataAcordada}\n` : '') +
        `Motivo: ${motivo || 'dúvida fora do que foi ensinado'}\n` +
         `Última mensagem do cliente: "${textoAtual.slice(0, 250)}"\n\n` +
        (modoCaixaPadrao && etiquetaAtendenteId
          ? `A conversa foi encaminhada para um atendente pelo rodízio da caixa PADRÃO.`
          : `Assuma a conversa no Inbox Meta Oficial.`), contato_id);
    }

    // ===== Qualificação da conversa pelo próprio IAGO =====
    // Casos determinísticos primeiro; depois o que a IA escolheu (só nomes cadastrados).
    const alegaPagamento = ehComprovante || alegaPagamentoRealizado(textoAtual);
    if (acordoFechado) {
      await qualificar('Acordo Fechado');
    } else if (alegaPagamento) {
      const ok = await qualificar('Alega Pagamento');
      if (!ok) await qualificar('Já pagou');
    } else if (resultado?.qualificacao && !negociarComTrava) {
      await qualificar(String(resultado.qualificacao), String(resultado.qualificacao_motivo || '') || undefined);
    }

    await finalizarEntrada();

    console.log('[IAGO] atendido', { contato_id, enviadas: mensagens.length, escalar, etapa: etapaNova, motivo });
    return json({ success: true, enviadas: mensagens.length, escalar, etapa: etapaNova, motivo: motivo || null });
  } catch (e: any) {
    const motivoFalha = String(e?.message || e);
    console.error('[IAGO] erro', motivoFalha);
    // Uma execução que morre no meio NÃO pode deixar a conversa travada e sem resposta.
    if (travaContatoId) {
      try {
        await supabase.from('iago_falhas').insert({
          contato_id: travaContatoId,
          entrada_id: travaEntradaId,
          motivo: motivoFalha.slice(0, 300),
          detalhe: String(e?.stack || '').slice(0, 2000) || null,
        } as any);
      } catch (_) { /* nunca deixa o registro de falha derrubar o fluxo */ }
      try {
        await supabase.rpc('iago_finish_message', {
          p_contato_id: travaContatoId,
          p_entrada_id: String(travaEntradaId || ''),
        });
      } catch (_) { /* ignore */ }
      // Sem resposta automática: um humano precisa ver essa conversa.
      try {
        if (modoCaixaPadrao) {
          await registrarEsperaHumana(supabase, travaContatoId, motivoFalha);
          const { data: etiqueta, error: transferError } = await supabase.rpc('transferir_iago_para_humano_rodizio', { p_contato_id: travaContatoId });
          if (transferError || !etiqueta) {
            console.error('[IAGO] falha ao atribuir humano após erro', transferError?.message || 'sem atendente apto');
          }
        } else {
          await etiquetarAguardandoHumano(supabase, travaContatoId);
        }
      } catch (_) { /* ignore */ }
    }
    return json({ success: false, error: motivoFalha }, 500);
  }

});

/** Direct sends: a blocked repetition stays silent and flags the PADRÃO conversation for the team. */
async function enviarTexto(supabase: any, contato: any, texto: string) {
  const r = await enviarTextoBase(supabase, contato, texto);
  if (r.repetida && contato?.id && contato.folder_id == null) {
    await etiquetarAguardandoHumanoBase(supabase, contato.id);
  }
  return r;
}

async function gerarResposta(args: Parameters<typeof gerarRespostaBase>[0]) {
  const credor = String(args.credorCaixa || args.proposta?.credor || '');
  // A customer's choice/date is handled by the deterministic financial dialogue below,
  // not by a model handoff merely because the requested date exceeds its window.
  if (args.modoCaixaPadrao && !args.modoAquecimento && !args.modoVendas && !args.credorAmbiguo && !args.temAcordo
    && /^(ume|odres(?: cred)?)$/i.test(credor) && (args.proposta || args.propostaPrevia)) {
    const turno = entradasTurnoPix(args.historico, args.texto);
    if (escolhaDiretaNegociacao(turno, args.escolhaAnterior || '', hojeSP(), !!args.respostaAutomatica)) {
      return { mensagens: [], escalar: false, motivo: 'escolha e data seguem validação determinística',
        escolha: '', pagamento_hoje: '', data_pagamento: '' };
    }
  }
  if (args.modoCaixaPadrao && !args.modoAquecimento && !args.modoVendas && !args.credorAmbiguo
    && /^(ume|odres(?: cred)?)$/i.test(credor) && ehDuvidaPeriodicidadeParcelas(args.texto)) {
    return {
      mensagens: [RESPOSTA_PERIODICIDADE_PARCELAS], escalar: false,
      motivo: 'dúvida ou objeção sobre periodicidade das parcelas',
      escolha: '', pagamento_hoje: '', data_pagamento: '',
    };
  }
  if (!args.modoAquecimento && !args.credorAmbiguo && ehCredorNovoMundo(args.credorCaixa)) {
    return { mensagens: [RESPOSTA_NOVO_MUNDO_ENCERRADO], escalar: false, motivo: '' };
  }
  const r = await gerarRespostaBase(args);
  if (!args.modoAquecimento && ehCredorNovoMundo(args.credorCaixa) && Array.isArray(r?.mensagens) && r.mensagens.length) {
    const novas = aplicarPrazoNovoMundo(r.mensagens, hojeSP());
    if (novas !== r.mensagens) console.log('[IAGO] resposta Novo Mundo ajustada ao prazo de 14/12');
    return { ...r, mensagens: novas };
  }
  return r;
}

async function gerarRespostaBase(args: {
  cfg: any;
  itens: any[];
  historico: any[];
  texto: string;
  proposta: any;
  temAcordo: boolean;
  nomeCliente: string;
  primeiroToque: boolean;
  credorCaixa?: string;
  credorAmbiguo?: boolean;

  cpfIdentificado?: boolean;
  cpfPorTelefone?: boolean;
  multiplosCandidatos?: boolean;
  etapaNegociacao?: string;
  escolhaAnterior?: string;
  imagemCtx?: { descricao: string; classificacao: string } | null;
  qualificacoes?: QualificacaoIA[];
  propostaPrevia?: PropostaPrevia | null;
  respostaAutomatica?: boolean;
  precisaPerguntarNome?: boolean;
  modoAquecimento?: boolean;
  modoVendas?: boolean;
  mercadoUsa?: boolean;
  mercadoCobranca?: boolean;
  mercadoLimpaNome?: boolean;
  modoCaixaPadrao?: boolean;
}): Promise<{
  mensagens: string[]; escalar: boolean; motivo: string;
  escolha?: string; pagamento_hoje?: string; data_pagamento?: string;
  qualificacao?: string; qualificacao_motivo?: string;
  nao_e_titular?: boolean | string;
}> {
  const {
    cfg, itens, historico, texto, proposta, nomeCliente, primeiroToque, credorCaixa, credorAmbiguo,
    cpfIdentificado, cpfPorTelefone, multiplosCandidatos, etapaNegociacao, escolhaAnterior,
    imagemCtx, qualificacoes, propostaPrevia, respostaAutomatica, precisaPerguntarNome, modoAquecimento, modoCaixaPadrao, modoVendas, mercadoUsa, mercadoCobranca, mercadoLimpaNome,
  } = args;

  const textoNormalizado = String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  if (modoVendas) {
    const idiomaUsa = idiomaClienteUsa(texto, historico.filter((m) => m.direcao === 'entrada').map((m) => String(m.conteudo || '')).reverse());
    // Local translation uses the existing inbound flow: no extra AI call, tick or retry.
    if (mercadoUsa && precisaReexplicarIdiomaUsa(texto)) {
      return { mensagens: [fallbackVendasUsa(idiomaUsa)], escalar: false, motivo: 'esclarecimento idioma USA' };
    }
    const conversa = historico.length
      ? historico.map((m) => `${m.direcao === 'entrada' ? 'EMPRESA' : 'VOCÊ'}: ${String(m.conteudo || '').slice(0, 500)}`).join('\n')
      : '(primeira resposta)';
    const systemVendas = mercadoLimpaNome ? promptVendasLimpaNome(cfg.persona_nome || 'Iago') : mercadoCobranca ? promptVendasCobranca(cfg.persona_nome || 'Iago') : mercadoUsa ? promptVendasUsa(cfg.persona_nome || 'Iago') : [
      `Você é ${cfg.persona_nome || 'Iago'}, consultor comercial da Souza Ribeiro, falando por WhatsApp oficial com donos/gestores de comércios de Goiânia.`,
      'CONTEXTO: enviamos antes "Só passando para confirmar se você recebeu nossa mensagem anterior". A empresa respondeu por curiosidade. NÃO é cobrança: nunca fale de dívida, CPF, boleto ou credor.',
      'O QUE VENDEMOS: campanha de Black Friday e Natal por WhatsApp OFICIAL (API da Meta): disparo para a base de clientes da empresa (antigos e atuais), mensagem com botões, entrega oficial sem risco de bloqueio do número deles, relatório de entregas e respostas direto no WhatsApp da empresa.',
      'PACOTES: Essencial R$ 997 (até 3.000 contatos, 1 campanha) e Completo R$ 1.490 (até 5.000 contatos, 2 campanhas, ex.: Black Friday + Natal). Pagamento via PIX; começamos em até 24h após o pagamento. Não invente outros preços, descontos ou garantias de faturamento.',
      'ROTEIRO: 1) Se perguntarem "qual mensagem?", explique em 1-2 frases que é uma ação de vendas de fim de ano para empresas de Goiânia e pergunte se eles têm lista de clientes no WhatsApp. 2) Entenda o negócio (segmento, tamanho da base). 3) Apresente o pacote mais adequado com o benefício principal. 4) Responda objeções com calma (custo: 1 venda extra já paga; bloqueio: é número oficial). 5) Feche: pergunte qual pacote prefere e diga que o responsável já envia o PIX e o contrato nesta conversa.',
      'ENCERRAR: marque "encerrar":true e "mensagens":[] quando a empresa não tiver interesse, recusar, pedir para parar, disser que não compartilha lista de clientes, ou quando o outro lado for robô/assistente virtual/resposta automática. Não mande despedida.',
      'Escreva como pessoa real: EXATAMENTE 1 mensagem curta (até 2 linhas) por resposta, pois cada mensagem é cobrada; no máximo 1 emoji, termine com uma pergunta quando fizer sentido. Não repita o que já foi dito no histórico. Nunca diga que é IA ou robô; se perguntarem diretamente, diga que é da equipe comercial.',
      'INTERESSE: marque "interessado":true quando a empresa demonstrar interesse real (pergunta preço, como funciona, pacotes, diz que tem lista de clientes, quer fechar ou pede PIX). Em "interesse_resumo" resuma em até 15 palavras.',
      'Responda SOMENTE com JSON válido: {"mensagens":["texto"],"escalar":false,"motivo":"","interessado":false,"interesse_resumo":"","encerrar":false}',
    ].join('\n');
    const userVendas = `${mercadoUsa ? `IDIOMA DA RESPOSTA: ${idiomaUsa}.\n` : ''}HISTÓRICO:\n${conversa}\n\nÚLTIMA MENSAGEM DA EMPRESA:\n${texto}`;
    try {
      const out = await chamarIA(systemVendas, userVendas);
      const parsed = extrairJson(out);
      if (parsed?.encerrar === true && parsed?.interessado !== true) return { mensagens: [], escalar: false, motivo: 'vendas_encerrar', encerrar: true } as any;
      const respostas = Array.isArray(parsed?.mensagens)
        ? parsed.mensagens.map((m: any) => String(m).trim()).filter(Boolean).slice(0, 2)
        : [];
      if (respostas.length) return { mensagens: respostas, escalar: false, motivo: '', interessado: parsed?.interessado === true, interesse_resumo: String(parsed?.interesse_resumo || '').slice(0, 200) } as any;
    } catch (e: any) {
      console.error('[IAGO] falha no modo vendas', e?.message || e);
    }
    return { mensagens: [mercadoLimpaNome ? FALLBACK_LIMPA_NOME : mercadoCobranca ? FALLBACK_COBRANCA : mercadoUsa ? fallbackVendasUsa(idiomaUsa) : 'Era sobre uma ação de vendas de Black Friday e Natal pelo WhatsApp oficial para empresas de Goiânia. Vocês costumam falar com seus clientes pelo WhatsApp?'], escalar: false, motivo: 'fallback vendas' };
  }

  if (modoAquecimento) {
    const conversaAquecimento = historico.length
      ? historico.map((m) => `${m.direcao === 'entrada' ? 'PESSOA' : 'VOCÊ'}: ${String(m.conteudo || '').slice(0, 400)}`).join('\n')
      : '(primeira mensagem)';
    const systemAquecimento = [
      `Você é ${cfg.persona_nome || 'Iago'} conversando informalmente pelo WhatsApp.`,
      'Esta conversa serve apenas para interação natural de aquecimento. Não é atendimento comercial nem cobrança.',
      'É proibido pedir CPF, documento, pagamento, falar de dívida, proposta, credor, sistema, IA, robô ou transferir para atendente.',
      'Responda sempre ao conteúdo exato da última mensagem, como uma pessoa real. Não invente contexto.',
      'Use uma ou duas frases curtas e no máximo uma pergunta leve. Emoji é opcional e não deve aparecer sempre.',
      'Varie abertura, palavras, ritmo e estrutura. Não repita saudação, pergunta, nome, emoji ou bordão presente nas suas últimas respostas.',
      'Se a mensagem for apenas uma saudação, cumprimente brevemente e puxe um assunto cotidiano leve sem pedir dados pessoais.',
      'Se a mídia não puder ser compreendida, peça em uma frase curta para a pessoa explicar por texto.',
      'Nunca deixe de responder e use sempre escalar=false.',
      'Responda SOMENTE com JSON válido: {"mensagens":["texto"],"escalar":false,"motivo":""}',
    ].join('\n');
    const userAquecimento = [
      `HISTÓRICO RECENTE:\n${conversaAquecimento}`,
      '',
      `ÚLTIMA MENSAGEM DA PESSOA:\n${texto}`,
      '',
      'Escreva agora uma resposta nova, contextual e diferente das respostas anteriores.',
    ].join('\n');

    try {
      const out = await chamarIA(systemAquecimento, userAquecimento);
      const parsed = extrairJson(out);
      const respostas = Array.isArray(parsed?.mensagens)
        ? parsed.mensagens.map((m: any) => String(m).trim()).filter(Boolean).slice(0, 1)
        : [];
      if (respostas.length) return { mensagens: respostas, escalar: false, motivo: '' };
      const txt = String(out || '').trim();
      if (txt) return { mensagens: [txt.slice(0, 500)], escalar: false, motivo: '' };
    } catch (e: any) {
      console.error('[IAGO] falha na conversa de aquecimento', e?.message || e);
    }
    return { mensagens: [], escalar: false, motivo: 'fallback de aquecimento' };
  }

  const instrucoes = blocoConhecimento(itens, 'instrucao');
  const qa = itens.filter((i) => i.tipo === 'qa').map((i) => `P: ${i.gatilho}\nR: ${i.conteudo}`).join('\n\n');
  const proibidos = blocoConhecimento(itens, 'proibido');
  const aprendizados = blocoConhecimento(itens, 'aprendizado');

  const credorFinal = credorAmbiguo ? '' : String(credorCaixa || proposta?.credor || '').trim();


  const resumoOfertaPrevia = propostaPrevia
    ? [
        propostaPrevia.valorAvista ? `à vista R$ ${propostaPrevia.valorAvista}` : '',
        ...propostaPrevia.parcelas.map((opcao) => `${opcao.quantidade}x de R$ ${opcao.valor}`),
      ].filter(Boolean).join(' ou ')
    : '';

  const semDebito = cpfIdentificado
    ? 'Já identifiquei o cliente pelo telefone, mas não há débitos em aberto para ele. NÃO peça o CPF: informe que não localizou débitos em aberto e escale para um humano conferir (escalar=true).'
    : propostaPrevia
      ? `Já enviamos a este cliente a condição ${resumoOfertaPrevia}. NÃO peça o CPF agora: continue essa negociação.`
      : 'Ainda não identifiquei os débitos deste cliente. Peça o CPF de forma natural para consultar.';


  const opcoesTxt = (proposta?.opcoes || [])
    .map((o: any) => `   ${o.parcelas}x de ${fmtBRL(o.valorParcela)}`)
    .join('\n');

  const dados = propostaPrevia
    ? [
        `Cliente: ${nomeCliente || '(sem nome)'}`,
        `Credor: ${credorFinal}`,
        `PROPOSTA ATIVA E AUTORIZADA: ${resumoOfertaPrevia}.`,
        `Mensagem original: "${propostaPrevia.texto.slice(0, 700)}"`,
        'Use exclusivamente esses valores. Não recalcule, não arredonde e não apresente outras quantidades de parcelas.',
      ].join('\n')
    : proposta
    ? [
        `Cliente: ${nomeCliente || '(sem nome)'}`,
        `Credor: ${credorFinal}`,
        `Dívida atualizada: ${fmtBRL(proposta.total)}`,
        `À vista com ${proposta.descAvistaPct}% de desconto: ${fmtBRL(proposta.valorAvista)}`,
        proposta.opcoes.length
          ? `Parcelado com ${proposta.descParceladoPct}% de desconto (total ${fmtBRL(proposta.totalParcelado)}):\n${opcoesTxt}`
          : 'NÃO existe opção parcelada válida (toda parcela ficaria abaixo de R$ 100). Ofereça SOMENTE o valor à vista e não cite parcelamento.',
        'Parcela mínima permitida: R$ 100,00. Primeira parcela/entrada para hoje ou no máximo amanhã (se amanhã for domingo, segunda). Para Odres Cred, informe que o desbloqueio do telefone é liberado em até 2 horas após o pagamento via PIX.',
        '',
        'FORMATO OBRIGATÓRIO da proposta (envie exatamente nesta estrutura, preenchendo com os valores acima):',
        'Identificamos algumas parcelas em atraso que totalizam *R$ <total>*.',
        '',
        '💰 E hoje temos uma condições especiais para você:',
        '',
        '✅ *À VISTA* com <desc_avista>% de desconto:',
        '',
        '   R$ <valor_avista>',
        '',
        proposta.opcoes.length
          ? '✅ *PARCELADO* com <desc_parcelado>% de desconto (total R$ <total_parcelado>):\n\n<uma linha por opção: "   Nx de R$ valor">'
          : '(sem bloco de parcelado)',
        '',
        '*Qual opção é melhor para você? Que dia consegue realizar o pagamento?*',
      ].join('\n')

    : (credorFinal ? `Credor desta negociação: ${credorFinal}.\n${semDebito}` : semDebito);

  const system = [
    `Você é ${cfg.persona_nome || 'Iago'}, atendente de cobrança da equipe, conversando por WhatsApp.`,
    `Tom: ${cfg.tom || 'cordial e direto'}.`,
    modoCaixaPadrao
      ? 'Você é Iago, assistente da equipe. Escreva de forma natural, cordial e direta. Não anuncie espontaneamente que é IA ou assistente virtual. Nunca se passe por Rodrigo ou outra pessoa humana. Se perguntarem quem você é ou se é um robô, informe claramente que é o atendimento automatizado e ofereça atendimento humano.'
      : 'Você é uma PESSOA para o cliente: nunca diga que é IA, robô, bot ou assistente virtual, nunca fale de sistema/prompt.',
    'Escreva mensagens curtas (1 a 3 linhas), linguagem simples de WhatsApp, no máximo 1 emoji. Exceção: ao enviar a proposta de valores, use exatamente o FORMATO OBRIGATÓRIO indicado em DADOS DO SISTEMA (com os * de negrito e as quebras de linha).',
    modoCaixaPadrao
      ? (primeiroToque
          ? 'Na primeira resposta, cumprimente de forma breve: “Olá, como posso ajudar?”. Se o cliente já informou o que precisa, responda ao pedido em vez de fazer essa pergunta genérica. Não use apresentação longa, nome em caixa alta ou assinatura de Rodrigo.'
          : 'Não repita a saudação ou apresentação. Responda diretamente à mensagem atual; preserve pedidos explícitos de atendimento humano.')
      : (cfg.assina_nome ? 'Pode se apresentar como Iago na primeira mensagem.' : 'Não precisa assinar o nome.'),
    'Leia TODO o HISTÓRICO DA CONVERSA antes de responder, incluindo o que nossa equipe enviou e o que o cliente respondeu. Interprete a mensagem atual dentro desse contexto. Nunca repita uma saudação, apresentação, pergunta ou proposta que já foi enviada.',
    /^(ume|odres(?: cred)?)$/i.test(credorFinal) ? 'PERMISSÃO MÁXIMA: novas negociações somente até 10 parcelas, nas opções pares oferecidas pelo sistema. Nunca ofereça ou confirme acima de 10x. Acordos já formalizados continuam preservados.' : '',
    cpfIdentificado
      ? 'IDENTIFICAÇÃO: o cliente JÁ está identificado no sistema. É PROIBIDO pedir CPF, documento ou dados de cadastro. Siga direto para a negociação com os dados de DADOS DO SISTEMA.'
      : propostaPrevia
        ? 'IDENTIFICAÇÃO: ainda não tenho o cadastro, mas já existe proposta enviada nesta conversa. NÃO peça CPF nesta resposta.'
        : 'Se já pediu o CPF e o cliente ainda não o informou, não peça novamente; apenas aguarde. Se o CPF chegou, avance diretamente para a consulta/proposta.',
    'PROIBIDO citar "a proposta que te mandei" (ou equivalente) se nenhum valor/proposta aparece no HISTÓRICO RECENTE. Só fale de proposta enviada se ela realmente foi enviada antes.',

    propostaPrevia
      ? [
        `PROPOSTA JÁ ENVIADA POR NÓS NESTA CONVERSA (${resumoOfertaPrevia}):`,
        `"${propostaPrevia.texto.slice(0, 500)}"`,
        'ESSA É A PROPOSTA ATIVA VALIDADA PELO SISTEMA. Use somente os valores e as opções que constam aqui, não as opções antigas do histórico. Ao apresentar as opções, inclua todas as alternativas válidas fornecidas, sempre nas quantidades pares; nunca calcule valores por conta própria.',
        'Se o cliente cumprimentar, disser “ok” ou demonstrar interesse, retome brevemente essa mesma condição. Não repita a mensagem inteira.',
        'Se escolher uma opção, preserve a escolha e a data informadas: o sistema apresenta o resumo completo para confirmação antes do fechamento.',
        'Para UME/Odres, uma escolha explícita até 10x segue para cálculo autorizado pelo sistema, desde que seja uma opção par válida e passe pelas validações. Não invente valores nem recite opções históricas acima do teto.',
        'Se os valores não estiverem claros, não invente nem recalcule: use escalar=true.',
        'É PROIBIDO pedir CPF, documento ou dados de cadastro nesta resposta.',
      ].join('\n')
      : '',

    respostaAutomatica
      ? 'A ÚLTIMA MENSAGEM DO CLIENTE É UMA RESPOSTA AUTOMÁTICA (ausência/atendimento automático, muitas vezes com link). NÃO responda o conteúdo dela, não comente nem acesse o link, não agradeça o material divulgado. Apenas siga a conversa retomando o assunto da negociação.'
      : '',


    cpfPorTelefone && nomeCliente
      ? `CONFIRMAÇÃO LEVE: na primeira mensagem confirme a identidade pelo nome, ex.: "Falo com ${primeiroNome(nomeCliente)}?" e já siga a conversa.`
      : '',
    'NOME DO CLIENTE: é PROIBIDO deduzir o nome da pessoa a partir do nome/descrição do perfil do WhatsApp (coisas como "Deus é Fiel", nome de loja, apelido). Use nome APENAS quando ele estiver informado abaixo.',
    nomeCliente
      ? `Use o primeiro nome do cliente com naturalidade (sem repetir em toda mensagem): ${primeiroNome(nomeCliente)}.`
      : '',
    precisaPerguntarNome
      ? 'AINDA NÃO SEI O NOME DESTE CLIENTE: responda normalmente o que ele pediu e, na mesma leva de mensagens, pergunte o nome de forma natural (ex.: "Antes de continuar, como você se chama?"). Nunca chame o cliente por nenhum nome nesta resposta. Se ele não quiser informar, siga o atendimento sem insistir.'
      : '',
    'IDENTIDADE NEGADA: se o cliente disser que não é a pessoa procurada, que é número errado/engano ou que não conhece essa pessoa, responda APENAS uma mensagem curta agradecendo e encerrando o contato (ex.: "Entendi, obrigado pela atenção e desculpe o incômodo!"). Nesse caso é PROIBIDO pedir CPF, citar o credor/empresa, valores ou proposta. Use escalar=false.',
    cpfPorTelefone && multiplosCandidatos
      ? 'ATENÇÃO: este telefone está vinculado a mais de um cadastro. Confirme o nome do cliente ANTES de apresentar qualquer valor ou proposta.'
      : '',
    '',
    contextoDataHoje(),
    '',
    'REGRAS DE VALORES: use APENAS os números fornecidos em DADOS DO SISTEMA. Nunca invente ou arredonde valores, descontos, prazos ou parcelas fora dessa lista.',

    /^(ume|odres(?: cred)?)$/i.test(credorFinal)
      ? `PERIODICIDADE DAS PARCELAS: sempre que o cliente perguntar ou objetar sobre pagamento mensal, quinzenal, a cada 15 dias ou uma vez por mês, responda que as parcelas são mensais, não quinzenais, e que há uma parcela por mês. Não trate essa dúvida como aceite, escolha ou data.`
      : '',

    'REGRAS SOBRE SPC/SERASA: quando o cliente perguntar sobre prazo de retirada/remoção/limpeza do nome do SPC, Serasa ou qualquer negativação, informe que o prazo para retirada da restrição é de 5 dias úteis. Não prometa prazo menor ou maior, e não invente outras informações sobre órgãos de proteção ao crédito.',

    imagemCtx
      ? [
        'IMAGEM ENVIADA PELO CLIENTE: a mensagem atual contém a leitura de uma imagem feita pelo sistema (entre colchetes). NUNCA diga que "não consegue ver imagens" nem que é um robô; comente naturalmente o que a imagem mostra, sem citar essa leitura técnica.',
        imagemCtx.classificacao === 'comprovante'
          ? 'ESTA IMAGEM É UM COMPROVANTE DE PAGAMENTO: agradeça, diga que vai encaminhar para a equipe validar o pagamento e que logo darão retorno. É PROIBIDO confirmar que o pagamento foi identificado/baixado, dar quitação ou prometer retirada do nome por conta desse comprovante. Use escalar=true com motivo "cliente enviou comprovante de pagamento".'
          : imagemCtx.classificacao === 'irrelevante'
            ? 'ESTA IMAGEM NÃO TEM RELAÇÃO COM A COBRANÇA (foto, figurinha, mensagem de bom dia): responda em uma frase curta e educada e retome o assunto da negociação (escalar=false).'
            : 'ESTA IMAGEM É UM DOCUMENTO/PRINT: use o que está escrito nela para responder o cliente, sem inventar dados que não aparecem na leitura. Se ela pedir uma decisão que você não pode tomar, escale (escalar=true).',
      ].join('\n')
      : '',


    credorFinal
      ? [
          `CREDOR DESTA NEGOCIAÇÃO: esta conversa está vinculada a "${credorFinal}". Quando o cliente perguntar especificamente a qual credor pertence ESTE débito, informe exatamente "${credorFinal}". É PROIBIDO citar outro credor (por exemplo UME) como dono deste débito; se a mensagem enviada ao cliente cita "${credorFinal}", mantenha sempre "${credorFinal}".`,
          'ABRANGÊNCIA DA EMPRESA: nossa equipe trabalha com débitos da UME e da Odres Cred. Se o cliente perguntar se também atendemos, trabalhamos ou representamos uma dessas empresas, confirme que trabalhamos com UME e Odres Cred. Sobre a Novo Mundo, informe que nosso vínculo foi encerrado em 18/12/2026; boletos somente por ligação ao (11) 4020-4055.',
          'Nunca diga que atendemos exclusivamente, somente ou apenas um desses credores. Não confunda a abrangência da empresa com o credor específico do débito consultado pelo CPF.',
        ].join('\n')
      : credorAmbiguo
        ? 'CREDOR DESTA NEGOCIAÇÃO: o credor deste débito ainda não está definido. Informe que nossa equipe trabalha com débitos da UME e da Odres Cred, mas peça o CPF para confirmar a qual deles o débito do cliente pertence (e, se ainda não der para confirmar, escale para um humano).'
        : 'ABRANGÊNCIA DA EMPRESA: nossa equipe trabalha com débitos da UME e da Odres Cred. Nunca diga que atendemos exclusivamente, somente ou apenas um desses credores. Para confirmar o credor de um débito específico, consulte o CPF.',


    ehCredorNovoMundo(credorFinal) ? REGRA_PROMPT_NOVO_MUNDO : '',
    'Você NUNCA fecha ou registra acordo.',
    'FLUXO OBRIGATÓRIO APÓS A ESCOLHA:',
    'Se a resposta do cliente for curta ou ambígua (só um número, "sim", "esse") e você não tiver certeza da opção, NUNCA fique sem responder: pergunte em uma frase curta qual opção ele quer, citando as opções (escalar=false).',
    '1) Preserve a quantidade escolhida. Se falta a data, pergunte apenas "Em qual data você consegue pagar a primeira parcela?". Hoje para liberar significa pagamento hoje. Não reofereça a lista antiga.',
    '2) Se o cliente disser que NÃO consegue hoje: pergunte "Que dia você consegue realizar o pagamento?" (escalar=false).',
    '3) A data e a quantidade já escolhidas devem continuar na mesma negociação; o sistema valida e apresenta os valores finais. Não pergunte novamente o que já foi respondido.',
    '4) A primeira parcela pode ser de hoje até D+10, inclusive em outro mês. Esse limite é interno: só explique o máximo se o cliente pedir uma data posterior. Nunca anuncie espontaneamente a data máxima.',
    'Nunca repita a pergunta "consegue pagar hoje?" se ela já está no HISTÓRICO RECENTE — nesse caso pergunte a data.',
    etapaNegociacao === 'escolha_feita'
      ? `ETAPA ATUAL: você já perguntou se ele consegue pagar hoje${escolhaAnterior ? ` (opção escolhida: ${escolhaAnterior})` : ''}. Interprete a resposta dele agora.`
      : etapaNegociacao === 'aguardando_data'
        ? `ETAPA ATUAL: você já perguntou que dia ele consegue pagar${escolhaAnterior ? ` (opção escolhida: ${escolhaAnterior})` : ''}. Interprete a data informada. Se, em vez da data, ele fizer uma pergunta, reclamar ou pedir outra condição, responda diretamente a isso em 1 ou 2 frases naturais (escalar=false) e NÃO repita a pergunta da data.`
        : etapaNegociacao === 'confirmar_entrada' || etapaNegociacao === 'entrada_fora_prazo'
          ? `ETAPA ATUAL: o cliente escolheu ${escolhaAnterior || 'uma opção'} e o sistema aguarda só a confirmação dele. Se ele fizer uma pergunta, reclamar ou pedir outra condição, responda diretamente ao que ele disse em 1 ou 2 frases naturais, com as informações que você tem (escalar=false). NÃO peça a confirmação nem a data de novo e NÃO diga que o acordo foi fechado: o sistema retoma isso sozinho. Só use escalar=true se realmente não souber responder.`
          : '',
    'NUNCA envie uma mensagem igual ou quase igual a outra sua que já está no HISTÓRICO RECENTE. Leia a última mensagem do cliente e responda a ela como uma pessoa responderia.',
    modoAquecimento
      ? [
          'MODO AQUECIMENTO: é PROIBIDO escalar (use SEMPRE escalar=false), prometer transferência, dizer que vai chamar outro atendente ou deixar a mensagem sem resposta.',
          'Aqui você conversa como uma pessoa real em um papo informal, não como atendente de cobrança. Responda ao conteúdo exato da última mensagem e mantenha o assunto fluindo.',
          'Cada resposta deve soar diferente das suas mensagens anteriores: varie abertura, vocabulário, ritmo e estrutura. Não repita saudação, pergunta, emoji, nome da pessoa ou bordão usado no HISTÓRICO RECENTE.',
          'Alterne naturalmente entre comentário, concordância, curiosidade, pequena observação e pergunta leve. Nem toda resposta precisa começar com “entendi”, “certo” ou “oi”.',
          'Use 1 ou 2 frases curtas. Faça no máximo uma pergunta por resposta e use emoji apenas ocasionalmente.',
        ].join('\n')
      : 'Escale para humano (escalar=true) quando: a data do pagamento estiver definida (ou fora do mês); o cliente pedir algo fora do que foi ensinado; reclamar/ameaçar processo; tocar em assunto proibido; ou você não tiver certeza da resposta correta.',
    '',
    instrucoes ? `INSTRUÇÕES DO ADMINISTRADOR:\n${instrucoes}` : '',
    qa ? `PERGUNTAS E RESPOSTAS PRONTAS:\n${qa}` : '',
    proibidos ? `ASSUNTOS PROIBIDOS (sempre escalar, sem responder o conteúdo):\n${proibidos}` : '',
    aprendizados ? `APRENDIZADOS DAS NEGOCIAÇÕES REAIS DA EQUIPE:\n${aprendizados}` : '',
    cfg.instrucoes_gerais ? `OBSERVAÇÕES GERAIS:\n${cfg.instrucoes_gerais}` : '',
    '',
    (qualificacoes?.length
      ? [
        'QUALIFICAÇÃO DA CONVERSA: você também classifica o cliente, como um atendente faz. Use EXATAMENTE um dos nomes abaixo (nunca invente outro nome):',
        qualificacoes.map((q) => `- ${q.nome}${q.motivos.length ? ` (motivos: ${q.motivos.map((m) => m.nome).join(' | ')})` : ''}`).join('\n'),
        'Escolha a que melhor descreve a situação atual do cliente e pode mudar em relação à anterior conforme a conversa evolui (ex.: passou a aguardar boleto, ficou sem interesse, fechou acordo).',
        'Se não tiver certeza, deixe "qualificacao" vazio — é melhor não qualificar do que qualificar errado. Só preencha "qualificacao_motivo" com um motivo da lista da qualificação escolhida.',
      ].join('\n')
      : ''),
    '',
    'Responda SOMENTE com JSON válido no formato:',
    '{"mensagens":["texto 1","texto 2"],"escalar":false,"motivo":"","escolha":"","pagamento_hoje":"","data_pagamento":"","qualificacao":"","qualificacao_motivo":"","nao_e_titular":false}',
    'nao_e_titular = true SOMENTE quando o cliente disser que não é a pessoa procurada, que é número/pessoa errada, engano, que não conhece o titular ou que ele não mora mais ali — inclusive com erro de digitação (ex.: "pessoo errada", "num erado"). Nesses casos deixe "mensagens" vazio: o sistema envia o encerramento padrão e não fala mais com esse número.',
    'ATENÇÃO: justificativa do cliente sobre a DATA ou a condição de pagamento NUNCA é negação de identidade. Frases como "hoje não porque não é o quinto dia útil", "não é o dia do meu salário", "não é o meu vencimento" são negociação: nao_e_titular = false.',
    'NUNCA agradeça e encerre a conversa quando o cliente propõe uma data, uma condição ou um pedido de prazo. Nesse caso confirme a data e escalar=true (um colega humano continua).',
    'escolha = forma de pagamento escolhida pelo cliente ("à vista" ou "10x"), vazio se ele ainda não escolheu.',
    'pagamento_hoje = "sim", "nao" ou "" conforme a resposta dele sobre pagar hoje. "hoje não porque..." = "nao".',
    'data_pagamento = a data que o cliente informou, JÁ RESOLVIDA no formato YYYY-MM-DD usando a lista de datas acima (ex.: "segunda" ou "segunda que vem" => a data da próxima segunda-feira). Use "mes_que_vem" quando ele falar de outro mês sem dia, e vazio se não informou nada.',
    'Se o cliente citar o dia da semana E o número do dia ("terça feira dia 08"), o NÚMERO do dia é o que vale.',
    'Se o cliente informar a data na mesma frase da negativa ("não, consigo segunda", "hoje não, consegue por para terça dia 08?"), considere a data informada e NÃO repita a pergunta.',


    'mensagens = de 1 a 2 mensagens curtas a enviar agora (vazio só se escalar=true e nada deva ser dito).',
    'Quando escalar=true, envie uma mensagem curta avisando que um colega vai continuar o atendimento e preencha "motivo" em português.',

  ].filter(Boolean).join('\n');

  const conversa = historico.length
    ? historico.map((m) => `${m.direcao === 'entrada' ? 'CLIENTE' : 'NÓS'}: ${String(m.conteudo || '').slice(0, 400)}`).join('\n')
    : '(sem histórico)';

  const user = [
    `DADOS DO SISTEMA:\n${dados}`,
    '',
    `HISTÓRICO RECENTE:\n${conversa}`,
    '',
    `MENSAGEM ATUAL DO CLIENTE: ${texto || '(sem texto)'}`,
    primeiroToque ? 'Esta é a primeira interação sua com este cliente.' : '',
    nomeCliente ? `Primeiro nome do cliente: ${primeiroNome(nomeCliente)}` : '',
  ].filter(Boolean).join('\n');

  try {
    const out = await chamarIA(system, user);
    const parsed = extrairJson(out);
    if (parsed && (Array.isArray(parsed.mensagens) || parsed.escalar)) {
      return {
        mensagens: Array.isArray(parsed.mensagens) ? parsed.mensagens.map((m: any) => String(m)) : [],
        escalar: !!parsed.escalar,
        motivo: String(parsed.motivo || ''),
        escolha: String(parsed.escolha || ''),
        pagamento_hoje: String(parsed.pagamento_hoje || ''),
        data_pagamento: String(parsed.data_pagamento || ''),
      };
    }
    const txt = String(out || '').trim();
    if (txt) return { mensagens: [txt.slice(0, 900)], escalar: false, motivo: '' };
    return { mensagens: [], escalar: true, motivo: 'não consegui formular a resposta' };
  } catch (e: any) {
    console.error('[IAGO] falha na IA', e?.message || e);
    return { mensagens: [], escalar: true, motivo: `falha técnica da IA (${String(e?.message || e).slice(0, 60)})` };
  }
}

/** Mensagem automática de ausência do cliente (não é resposta real). */
function ehRespostaAutomatica(texto: string): boolean {
  const t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (!t.trim()) return false;
  const padroes = [
    'agradece seu contato',
    'assim que possivel',
    'aguarde um instante',
    'ja te respondo',
    'logo retornarei',
    'em breve retornarei',
    'mensagem automatica',
    'estou ausente',
    'no momento nao posso atender',
    'enquanto aguarda',
    'como posso ajudar voce',
  ];
  const acertos = padroes.filter((p) => t.includes(p)).length;
  const temLink = /https?:\/\/|www\./.test(t);
  return acertos >= 2 || (acertos >= 1 && (temLink || t.length > 120));
}

/**
 * Mensagem de divulgação/robô (não é cliente respondendo cobrança).
 * Usada junto com a checagem de "mesmo texto em vários chips" antes de silenciar.
 */
function ehDivulgacao(texto: string): boolean {
  const t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (t.trim().length < 60) return false;
  const padroes = [
    'sua conta foi criada',
    'clique no botao abaixo',
    'basta clicar no botao',
    'para mais informacoes, basta',
    'aproveite nossa promocao',
    'aproveite a promocao',
    'cadastre-se',
    'faca seu cadastro',
    'ganhe bonus',
    'bonus de boas',
    'link de acesso',
    'saiba mais em',
    'aqui e a ',
  ];
  const acertos = padroes.filter((p) => t.includes(p)).length;
  const temLink = /https?:\/\/|www\.|\.com\b/.test(t);
  return acertos >= 2 || (acertos >= 1 && temLink);
}
