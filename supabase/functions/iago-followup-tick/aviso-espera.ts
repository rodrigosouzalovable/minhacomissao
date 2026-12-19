import { textoSemResposta } from '../_shared/iago-varredura.ts';
import { decidirProtecao, qualificacoesProtecao } from '../_shared/iago-protecao.ts';
import { finalizaNegociacaoHumana } from '../_shared/negociacao-humana.ts';

export const TEXTO_AVISO_ESPERA = 'Passando para te pedir desculpas pela demora no retorno! Como estamos com muitas mensagens hoje, caso você precise resolver pendências ou solicitar seu boleto de forma imediata, nos chame no (62) 98181-0202, nosso canal oficial. Estamos à disposição!';
const HORA = 3_600_000;
export function elegivelAvisoEspera(c: any, estado: any, agora: number): boolean {
  const entrada = Date.parse(c.ultima_msg_entrada_em || '');
  const saida = Date.parse(c.ultima_msg_saida_em || '');
  return c.folder_id == null && c.arquivado === false && c.nao_lido > 0
    && Number.isFinite(entrada) && agora - entrada > HORA && agora - entrada < 24 * HORA
    && (!Number.isFinite(saida) || saida < entrada)
    && !estado?.optout && !['numero_errado','falecido','optout','pagamento_informado'].includes(estado?.etapa)
    && estado?.contexto?.pagamento_informado !== true
    && String(c.cpf || '').replace(/\D/g, '') !== '01694121720';
}

/** Fixed notice only: never clears unread, changes tags/state, emits invoices or calls AI. */
export async function avisarEspera(db: any, enviar: (db: any, c: any, texto: string) => Promise<any>,
  aguardar: () => Promise<void> = () => new Promise(resolve => setTimeout(resolve, (1 + Math.random() * 2) * 1000))): Promise<number> {
  const inicio = Date.now();
  let enviados = 0;
  let cursor: { p_antes_em: string; p_antes_id: string } | undefined;
  while (Date.now() - inicio <= 40_000) {
    const { data: candidatos, error } = await db.rpc('iago_aviso_espera_elegiveis', cursor);
    if (error) throw error;
    if (!candidatos?.length) break;
    for (const c of candidatos || []) {
      if (Date.now() - inicio > 40_000) return enviados;
      cursor = { p_antes_em: c.ultima_mensagem_em, p_antes_id: c.id };
      let reservado = false;
      try {
        const { data: estado, error: erroEstado } = await db.from('iago_conversa_estado')
          .select('optout, etapa, contexto').eq('contato_id', c.id).maybeSingle();
        if (erroEstado) throw erroEstado;
        if (!elegivelAvisoEspera(c, estado, Date.now())) continue;
        const { data: mensagens, error: erroMensagens } = await db.from('meta_whatsapp_mensagens')
          .select('direcao, conteudo, transcricao, criado_em, template_nome, origem_envio, tipo_conteudo')
          .eq('instancia_id', c.instancia_id).eq('telefone', c.telefone)
          .gte('criado_em', new Date(Date.now() - 24 * HORA).toISOString()).order('criado_em', { ascending: false }).limit(30);
        if (erroMensagens) throw erroMensagens;
        const entrada = (mensagens || []).find((m: any) => m.direcao === 'entrada');
        if (!entrada || textoSemResposta(String(entrada.transcricao || entrada.conteudo || ''))) continue;
        if ((mensagens || []).some((m: any) => m.direcao === 'saida' && !m.template_nome &&
          (Date.parse(m.criado_em) >= Date.parse(c.ultima_msg_entrada_em) ||
            (m.origem_envio !== 'iago' && finalizaNegociacaoHumana(m))))) continue;
        const qual = await qualificacoesProtecao(db, c.id, c.telefone);
        if (decidirProtecao({ numeroErrado: false, qualificacoes: qual,
          textos: (mensagens || []).filter((m: any) => m.direcao === 'entrada')
            .sort((a: any, b: any) => Date.parse(a.criado_em) - Date.parse(b.criado_em))
            .map((m: any) => m.transcricao || m.conteudo || ''),
          pagamentoPersistido: estado?.contexto?.pagamento_informado === true })) continue;
        const { data: reserva, error: erroReserva } = await db.rpc('iago_aviso_espera_reservar', { p_contato_id: c.id });
        if (erroReserva) throw erroReserva;
        if (!reserva?.length) continue;
        reservado = true;
        await aguardar(); // Random 1–3 seconds; revalidate after the wait, immediately before sending.
        // Re-read after atomic claim: do not send if a human replied or the customer changed their turn.
        const { data: atual, error: erroAtual } = await db.from('meta_whatsapp_contatos')
          .select('folder_id, arquivado, nao_lido, ultima_msg_entrada_em, ultima_msg_saida_em, cpf')
          .eq('id', c.id).single();
        if (erroAtual) throw erroAtual;
        if (!elegivelAvisoEspera(atual, estado, Date.now()) || atual.ultima_msg_entrada_em !== c.ultima_msg_entrada_em) {
          const { error: erroCancelamento } = await db.from('iago_avisos_espera').update({ status: 'cancelado' }).eq('contato_id', c.id);
          if (erroCancelamento) throw erroCancelamento;
          continue;
        }
        const resultado = await enviar(db, c, TEXTO_AVISO_ESPERA);
        const ok = !!resultado.mensagemId && !resultado.destinatarioInvalido;
        const { error: erroRegistro } = await db.from('iago_avisos_espera').update({
          status: ok ? 'enviado' : 'falha', mensagem_id: resultado.mensagemId || null,
        }).eq('contato_id', c.id);
        if (erroRegistro) throw erroRegistro;
        if (ok) enviados++;
      } catch (e: any) {
        console.error('[IAGO aviso espera]', { contato_id: c.id, erro: e?.message || String(e) });
        if (reservado) await db.from('iago_avisos_espera').update({ status: 'falha' }).eq('contato_id', c.id);
        // An uncertain delivery remains claimed; never retry automatically.
      }
    }
    if (candidatos.length < 30) break;
  }
  return enviados;
}
