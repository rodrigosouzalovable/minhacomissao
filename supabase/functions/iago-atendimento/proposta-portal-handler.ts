import { efetivarAcordoIago, mensagemAcordoIago, mensagemPosPixIago, type ResultadoAcordoIago } from '../_shared/iago-acordo-auto.ts';
import { etiquetarAcordoFechado, etiquetarAguardandoHumano } from '../_shared/iago.ts';
import { aplicarEtiquetaRodrigo } from '../_shared/etiqueta-portal-avista.ts';
import { registrarEsperaHumana } from '../_shared/iago-espera-humana.ts';
import { vinculoPropostaPortal, type PropostaPortalIago } from './proposta-portal.ts';

import { avisarFalhaPagamentoIago } from '../_shared/iago-falha-pagamento.ts';
import { escolhaAcimaTetoIago, MENSAGEM_LIMITE_IAGO } from '../_shared/limite-negociacao.ts';
import { portalConfirmadoAtual } from './retomada-confirmacao.ts';

type Sucesso = Extract<ResultadoAcordoIago, { ok: true }>;

/** Fecha uma proposta atual do portal no plantão. Nunca chama rodízio nem repete POST financeiro. */
export async function processarPropostaPortalPlantao(db: any, p: {
  contato: any;
  proposta: PropostaPortalIago;
  entradaId: string;
  estado: any;
  hoje: string;
  enviarTexto: (texto: string) => Promise<any>;
  fecharAcordo?: typeof efetivarAcordoIago;
  origemPortal?: boolean;
  confirmacaoAtual?: () => Promise<boolean>;
}): Promise<{ ok: boolean; etapa: string; motivo?: string; enviadas: number; acordoId?: string | null }> {
  let acordo: Sucesso | null = null;
  let enviadas = 0;
  const idsEnviados: string[] = [];
  try {
    if (escolhaAcimaTetoIago(p.proposta.escolha)) {
      const { error } = await db.from('iago_conversa_estado').update({
        etapa: 'proposta', contexto: { ...(p.estado?.contexto || {}), opcao_escolhida: null, entrada_pendente: null, data_pagamento: null },
      }).eq('contato_id', p.contato.id);
      if (error) throw error;
      const envio = await p.enviarTexto(MENSAGEM_LIMITE_IAGO);
      return { ok: false, etapa: 'proposta', motivo: 'parcelas_acima_teto', enviadas: envio?.mensagemId && !envio?.erro ? 1 : 0 };
    }
    const { data: cliente, error: erroCarteira } = await db.from('ume_carteira_clientes')
      .select('cpf, nome, carteira').eq('cpf', p.proposta.cpf).maybeSingle();
    if (erroCarteira) throw new Error('consulta_inconclusiva');
    const vinculo = vinculoPropostaPortal(p.proposta, cliente);
    if (!vinculo.ok) throw new Error(vinculo.motivo);
    const { error: erroContato } = await db.from('meta_whatsapp_contatos').update({
      cpf: p.proposta.cpf, credor: vinculo.credor, atualizado_em: new Date().toISOString(),
    }).eq('id', p.contato.id);
    if (erroContato) throw new Error('falha_atualizar_contato');
    p.contato.cpf = p.proposta.cpf;
    p.contato.credor = vinculo.credor;

    const fecharAcordo = p.fecharAcordo || efetivarAcordoIago;
    const resultado = await fecharAcordo(db, {
      cpf: p.proposta.cpf, escolha: p.proposta.escolha, vencimento: p.proposta.vencimento,
      hoje: p.hoje, telefone: String(p.contato.telefone || ''), instanciaId: p.contato.instancia_id,
      totalEsperado: p.proposta.total,
      origemPortal: p.origemPortal !== false,
      confirmacaoAtual: p.confirmacaoAtual || (async () => {
        const { data, error } = await db.from('meta_whatsapp_mensagens').select('id, wa_message_id, direcao, conteudo, transcricao, origem_envio, criado_em')
          .eq('instancia_id', p.contato.instancia_id).eq('telefone', p.contato.telefone || '')
          .order('criado_em', { ascending: false }).order('id', { ascending: false }).limit(40);
        // O webhook entrega wa_message_id; chamadas manuais podem usar o UUID local.
        // A comparação continua restrita à entrada mais recente desta conversa.
        const atual = data?.[0];
        return !error && !!atual && ((atual.direcao === 'entrada' && (atual.id === p.entradaId || atual.wa_message_id === p.entradaId))
          || portalConfirmadoAtual([...(data || [])].reverse(), p.entradaId));
      }),
    });
    if (!resultado.ok) throw new Error(resultado.motivo);
    acordo = resultado;
    await etiquetarAcordoFechado(db, p.contato.id);
    await aplicarEtiquetaRodrigo(db, p.contato.id);
    if (!resultado.acordoId) throw new Error('acordo_nao_registrado');
    if (!resultado.pixCode && !resultado.invoiceUrl && !resultado.barcode) throw new Error('boleto_nao_emitido');

    const nome = String(cliente?.nome || resultado.nome || '').trim().split(/\s+/)[0];
    const mensagens = [mensagemAcordoIago(resultado, nome), mensagemPosPixIago(resultado)].filter(Boolean) as string[];
    for (const mensagem of mensagens) {
      const envio = await p.enviarTexto(mensagem);
      if (envio?.erro || envio?.destinatarioInvalido || envio?.repetida || !envio?.mensagemId) throw new Error(String(envio?.erro || 'envio_nao_realizado'));
      if (envio?.mensagemId) idsEnviados.push(String(envio.mensagemId));
      enviadas++;
    }

    const { error: erroEnviado } = await db.from('acordos').update({ boleto_enviado: true }).eq('id', resultado.acordoId);
    if (erroEnviado) throw erroEnviado;

    const { data: etiquetas, error: erroEtiquetas } = await db.from('meta_whatsapp_contato_etiquetas')
      .select('etiqueta_id, meta_whatsapp_etiquetas!inner(nome)').eq('contato_id', p.contato.id);
    if (erroEtiquetas) throw erroEtiquetas;
    const esperas = (etiquetas || []).filter((e: any) => String(e.meta_whatsapp_etiquetas?.nome || '').toLowerCase() === 'aguardando humano')
      .map((e: any) => e.etiqueta_id);
    if (esperas.length) {
      const { error } = await db.from('meta_whatsapp_contato_etiquetas').delete().eq('contato_id', p.contato.id).in('etiqueta_id', esperas);
      if (error) throw error;
    }

    const agora = new Date().toISOString();
    const { error: erroEstado } = await db.from('iago_conversa_estado').update({
      etapa: 'acordo_fechado_iago', aguardando_humano: false,
      followup_em: new Date(Date.now() + 2 * 3600_000).toISOString(), followup_feito: false, followup_etapa: 0,
      ultima_msg_em: agora, ultima_msg_cliente_em: agora,
      contexto: {
        ...(p.estado?.contexto || {}), conferencia_humana_pendente: false, transferencia_humana_definitiva: false,
        negociacao_fechada_iago: true, opcao_escolhida: p.proposta.escolha, data_pagamento: p.proposta.vencimento,
        entrada_pendente: null, pix_data_etapa: null, proposta_enviada: true, pix_enviado_em: agora,
        ultimo_motivo: 'proposta do portal formalizada pelo IAGO no plantão',
        msgs_ia: [...(p.estado?.contexto?.msgs_ia || []), ...idsEnviados].slice(-30), ultimo_envio_ia: agora,
      },
    }).eq('contato_id', p.contato.id);
    if (erroEstado) throw erroEstado;
    return { ok: true, etapa: 'acordo_fechado_iago', enviadas, acordoId: resultado.acordoId };
  } catch (e) {
    const motivo = String((e as Error)?.message || e).slice(0, 180);
    await avisarFalhaPagamentoIago(db, { contato: p.contato, hoje: p.hoje, motivo, escolha: p.proposta.escolha, data: p.proposta.vencimento, acordoId: acordo?.acordoId });
    if (acordo) {
      await etiquetarAcordoFechado(db, p.contato.id);
      await aplicarEtiquetaRodrigo(db, p.contato.id);
    }
    await registrarEsperaHumana(db, p.contato.id,
      `${acordo ? 'acordo do portal aguardando conferência' : 'proposta do portal no plantão'}: ${motivo}`,
      acordo ? 'acordo_fechado_iago' : 'aguardando_humano');
    await etiquetarAguardandoHumano(db, p.contato.id);
    console.error('[IAGO] proposta do portal no plantão aguardando conferência', { contato_id: p.contato.id, motivo });
    return { ok: false, etapa: acordo ? 'acordo_fechado_iago' : 'aguardando_humano', motivo, enviadas, acordoId: acordo?.acordoId || null };
  }
}
