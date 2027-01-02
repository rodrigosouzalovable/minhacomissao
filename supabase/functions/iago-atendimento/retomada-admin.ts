import { propostaRetomada, pedidoHumanoRealRetomada, contextoNegociacaoIgual } from './retomada-confirmacao.ts';
import { processarPropostaPortalPlantao } from './proposta-portal-handler.ts';
import { enviarTexto, ehOptOut, ehNumeroErrado, ehFalecido } from '../_shared/iago.ts';
import { finalizaNegociacaoHumana } from '../_shared/negociacao-humana.ts';
import { avisarFalhaPagamentoIago } from '../_shared/iago-falha-pagamento.ts';
import { carregarConfig } from '../_shared/iago.ts';
import { decidirProtecao, qualificacoesProtecao } from '../_shared/iago-protecao.ts';

const OWNER = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
const uuid = (s: unknown) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
/** Explicit owner action, not a scheduler or an automatic retry loop. */
export async function retomarAdmin(db: any, body: any) {
  const corte = new Date(Date.now() - 24 * 3600_000).toISOString();
  if (body.acao === 'listar_negociacoes_abertas') {
    if (body.cursor && !uuid(body.cursor)) return { erro: 'cursor inválido' };
    let q = db.from('meta_whatsapp_contatos').select('id').eq('user_id', OWNER).eq('arquivado', false)
      .is('folder_id', null).gte('ultima_msg_entrada_em', corte).order('id').limit(100);
    if (body.cursor) q = q.gt('id', body.cursor);
    const { data, error } = await q;
    if (error) throw error;
    return { contatos: data || [], cursor: data?.at(-1)?.id || null };
  }
  if (!uuid(body.contato_id)) return { erro: 'contato inválido' };
  const { data: c, error: ec } = await db.from('meta_whatsapp_contatos').select('*').eq('id', body.contato_id).single();
  if (ec) throw ec;
  if (c.user_id !== OWNER || c.folder_id != null || c.arquivado || !c.ultima_msg_entrada_em || c.ultima_msg_entrada_em < corte) return { etapa: 'fora_escopo' };
  const cfg = await carregarConfig(db);
  if (!cfg?.ativo) return { etapa: 'iago_desligado' };
  const { data: estado, error: ee } = await db.from('iago_conversa_estado').select('*').eq('contato_id', c.id).maybeSingle();
  if (ee) throw ee;
  const ler = async () => {
    const { data, error } = await db.from('meta_whatsapp_mensagens')
      .select('id, wa_message_id, direcao, conteudo, transcricao, criado_em, origem_envio, template_nome, tipo_conteudo')
      .eq('instancia_id', c.instancia_id).eq('telefone', c.telefone).gte('criado_em', corte)
      .order('criado_em', { ascending: false }).order('id', { ascending: false }).limit(80);
    if (error) throw error;
    return [...(data || [])].reverse();
  };
  const msgs = await ler();
  const entradas = msgs.filter(m => m.direcao === 'entrada');
  if (!entradas.length || Date.parse(entradas.at(-1).criado_em) < Date.now() - 24 * 3600_000) return { etapa: 'janela_fechada' };
  const humanas = msgs.filter(m => m.direcao === 'saida' && m.origem_envio !== 'iago' && !m.template_nome);
  if (humanas.some(finalizaNegociacaoHumana)) return { etapa: 'boleto_humano_preservado' };
  if (humanas.some(m => Date.parse(m.criado_em) > Date.now() - 10 * 60_000)) return { etapa: 'humano_recente' };
  if (estado?.optout || c.cpf?.replace(/\D/g, '') === '01694121720' || entradas.some(m => [ehOptOut, ehNumeroErrado, ehFalecido, pedidoHumanoRealRetomada].some(fn => fn(m.transcricao || m.conteudo || '')))) return { etapa: 'contato_protegido' };
  let credor = /odres/i.test(c.credor || '') ? 'Odres Cred' : /ume/i.test(c.credor || '') ? 'UME' : '';
  if (!credor && c.cpf && (estado?.contexto?.opcao_escolhida || estado?.contexto?.termos_negociacao)) {
    const { data: carteira, error } = await db.from('ume_carteira_clientes').select('nome, carteira').eq('cpf', c.cpf.replace(/\D/g, '')).maybeSingle();
    if (error) throw error;
    credor = carteira?.carteira === '201845262' ? 'UME' : carteira?.carteira === '217490215' ? 'Odres Cred' : '';
    if (carteira?.nome) c.nome = carteira.nome;
  }
  const candidato = propostaRetomada(msgs, String(c.cpf || '').replace(/\D/g, ''), credor, estado?.contexto);
  const motivo = String(estado?.contexto?.ultimo_motivo || '');
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  if (!candidato) {
    if (/boleto_log|UME recusou emissão|fechamento automático recusado|confirmacao_desatualizada|condicoes_desatualizadas|acordoFechado.*initialization/.test(motivo)) {
      await avisarFalhaPagamentoIago(db, { contato: c, hoje, motivo });
      return { etapa: 'conferencia_avisada' };
    }
    return { etapa: 'sem_aceite_completo' };
  }
  if (candidato.proposta.cpf === '01694121720') return { etapa: 'contato_protegido' };
  const { data: suprimido, error: es } = await db.from('meta_destinatario_supressao').select('telefone_sufixo')
    .eq('telefone_sufixo', String(c.telefone).replace(/\D/g, '').slice(-8)).maybeSingle();
  if (es) throw es;
  if (suprimido || decidirProtecao({ numeroErrado: false, qualificacoes: await qualificacoesProtecao(db, c.id, c.telefone),
    textos: entradas.map(m => m.transcricao || m.conteudo || ''), pagamentoPersistido: !!estado?.contexto?.pagamento_informado })) return { etapa: 'contato_protegido' };
  // Only pre-financial validation failures may be retried. Unknown acceptance stays protected.
  if (estado?.aguardando_humano && !/confirmacao_desatualizada|condições desatualizadas|condicoes_desatualizadas|Cannot access 'acordoFechado' before initialization|Cliente confirmou (?:o parcelamento|as condições do acordo|o acordo)/.test(motivo)) {
    await avisarFalhaPagamentoIago(db, { contato: c, hoje, motivo, escolha: candidato.proposta.escolha });
    return { etapa: 'conferencia_avisada' };
  }
  const chave = `retomada-v2:${candidato.entrada.id}`;
  const { data: claimed, error: claimError } = await db.rpc('iago_claim_message', { p_contato_id: c.id, p_entrada_id: chave });
  if (claimError) throw claimError;
  if (!claimed) return { etapa: 'ja_processada_ou_em_processamento' };
  try {
    const { data: atual, error } = await db.from('iago_conversa_estado').select('*').eq('contato_id', c.id).single();
    if (error) throw error;
    if (!contextoNegociacaoIgual(atual.contexto, estado?.contexto) || atual.optout) return { etapa: 'estado_alterado' };
    const cpf = candidato.proposta.cpf;
    const mascara = cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
    const { data: outros, error: eo } = await db.from('meta_whatsapp_contatos').select('id, telefone, instancia_id').eq('user_id', OWNER)
      .in('cpf', [cpf, mascara]).neq('id', c.id).gte('ultima_msg_entrada_em', corte).limit(31);
    if (eo) throw eo;
    if (outros?.length) {
      const { data: humanasOutras, error: eh } = await db.from('meta_whatsapp_mensagens').select('conteudo, tipo_conteudo, criado_em')
        .in('instancia_id', outros.map((o: any) => o.instancia_id)).in('telefone', outros.map((o: any) => o.telefone))
        .eq('direcao', 'saida').is('template_nome', null).or('origem_envio.is.null,origem_envio.neq.iago')
        .gte('criado_em', corte).order('criado_em', { ascending: false }).limit(81);
      if (eh) throw eh;
      if (humanasOutras.length > 80 || humanasOutras.some((m: any) => finalizaNegociacaoHumana(m) || Date.parse(m.criado_em) > Date.now() - 10 * 60_000)) return { etapa: 'humano_em_outra_conversa_preservado' };
      const { data: estados, error } = await db.from('iago_conversa_estado').select('contexto').in('contato_id', outros.map((o: any) => o.id));
      if (error) throw error;
      if (outros.length > 30 || estados.some((e: any) => e.contexto?.data_pagamento && (e.contexto.data_pagamento !== candidato.proposta.vencimento || e.contexto.opcao_escolhida && e.contexto.opcao_escolhida !== candidato.proposta.escolha))) {
        await avisarFalhaPagamentoIago(db, { contato: c, hoje, motivo: 'Condições diferentes em conversas do mesmo CPF; confirmar manualmente.' });
        return { etapa: 'condicoes_concorrentes_avisadas' };
      }
    }
    const { data: ativos, error: ea } = await db.from('acordos').select('id, boleto_enviado')
      .in('cliente_cpf', [cpf, mascara]).eq('status', 'ativo').limit(1);
    if (ea) throw ea;
    if (ativos?.length) {
      if (!ativos[0].boleto_enviado) await avisarFalhaPagamentoIago(db, { contato: c, hoje, motivo: 'acordo_existente', acordoId: ativos[0].id });
      return { etapa: 'acordo_existente_preservado' };
    }
    const { data: financeiro, error: ef } = await db.from('ume_acordo_api_log').select('id')
      .eq('cpf', cpf).eq('acao', 'efetivar').gte('criado_em', candidato.entrada.criado_em).limit(1);
    if (ef) throw ef;
    if (financeiro?.length) {
      await avisarFalhaPagamentoIago(db, { contato: c, hoje, motivo: 'Operação financeira anterior; conferir na UME antes de repetir.' });
      return { etapa: 'financeiro_anterior_preservado' };
    }
    return await processarPropostaPortalPlantao(db, {
      contato: c, proposta: candidato.proposta, entradaId: candidato.entrada.id, estado: atual, hoje,
      origemPortal: candidato.portal,
      ...(candidato.portal ? {} : { confirmacaoAtual: async () => {
        const atual = propostaRetomada(await ler(), cpf, credor, estado?.contexto);
        return !!atual && atual.entrada.id === candidato.entrada.id && JSON.stringify(atual.proposta) === JSON.stringify(candidato.proposta);
      } }),
      enviarTexto: texto => enviarTexto(db, c, texto),
    });
  } finally {
    const { error } = await db.rpc('iago_finish_message', { p_contato_id: c.id, p_entrada_id: chave });
    if (error) throw error;
  }
}