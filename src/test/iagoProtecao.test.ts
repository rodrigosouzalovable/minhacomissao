import { describe, expect, it, vi } from 'vitest';
import { alegaPagamentoRealizado, decidirProtecao, executarProtecao, pagamentoInformado, encerrarProtecao, qualificacoesProtecao, identidadeErradaExplicita, contestacaoSemIdentidade } from '../../supabase/functions/_shared/iago-protecao';
import { decidirPixData, decidirPixTurno, executarPixData } from '../../supabase/functions/iago-atendimento/pix-data';

describe('pagamento informado interrompe o diálogo PIX', () => {
  for (const texto of ['Meu querido, eu já paguei, tá?', 'Paguei ontem', 'fiz o pagamento ontem à noite', 'efetuei o pagamento', 'o pagamento já foi realizado']) {
    it(texto, () => {
      expect(alegaPagamentoRealizado(texto)).toBe(true);
      expect(decidirPixData(texto, 'data', '2026-12-16')).toEqual({ acao: 'encerrar', motivo: 'pagamento_informado' });
    });
  }
  for (const texto of ['não paguei', 'ainda não fiz o pagamento', 'vou pagar sexta feira', 'já pago sexta', 'quero boleto', 'não efetuei o pagamento']) {
    it(`não considera pago: ${texto}`, () => expect(alegaPagamentoRealizado(texto)).toBe(false));
  }
  it('Paguei ontem + À noite não pergunta a data de novo', () => {
    expect(decidirPixTurno(['Paguei ontem', 'À noite'], 'data', '2026-12-16').acao).toBe('encerrar');
    expect(pagamentoInformado(['À noite'], true)).toBe(true);
  });
  it('qualificação já pagou também interrompe a etapa pendente', () => {
    expect(decidirProtecao({ numeroErrado: false, qualificacoes: ['Já pagou'], textos: ['À noite'] })).toBe('pagamento_informado');
  });
  it('nova parcela explícita não reutiliza pagamento antigo', () => {
    expect(pagamentoInformado(['já paguei', 'quero o boleto da próxima parcela'])).toBe(false);
  });
  it('corrigir que não pagou desfaz a interpretação anterior', () => {
    expect(pagamentoInformado(['não paguei'], true)).toBe(false);
  });
  it('encerra sem enviar, perguntar ou gerar cobrança', async () => {
    const enviar = vi.fn(), emitir = vi.fn(), salvar = vi.fn();
    await executarPixData(decidirPixTurno(['Paguei ontem', 'À noite'], 'data', '2026-12-16'), { enviar, emitir, salvar });
    expect(enviar).not.toHaveBeenCalled(); expect(emitir).not.toHaveBeenCalled(); expect(salvar).toHaveBeenCalledWith(null);
  });
});

describe('contato errado confirmado', () => {
  it('qualificação manual é respeitada mesmo quando só vier um xingamento', () => {
    expect(decidirProtecao({ numeroErrado: false, qualificacoes: ['Não é o Cliente'], textos: ['Vai pro inferno'] })).toBe('numero_errado');
  });
  it('xingamento sozinho não inventa negativa de identidade', () => {
    expect(decidirProtecao({ numeroErrado: false, qualificacoes: [], textos: ['Vai pro inferno'] })).toBeNull();
  });
  it('contestação sozinha não bloqueia o titular', () => {
    expect(decidirProtecao({ numeroErrado: false, qualificacoes: [], textos: ['Não conheço essa dívida'] })).toBeNull();
  });
  it('negativa inequívoca tem prioridade até sobre pedido de PIX', () => {
    expect(decidirProtecao({ numeroErrado: true, qualificacoes: [], textos: ['número errado', 'quero o boleto'] })).toBe('numero_errado');
  });
  it('supressão e qualificação precedem encerramento sem mensagem humana', async () => {
    const ordem: string[] = [];
    await executarProtecao('numero_errado', { suprimir: async () => { ordem.push('suprimir'); }, qualificar: async n => { ordem.push(n); }, encerrar: async () => { ordem.push('encerrar'); } });
    expect(ordem).toEqual(['suprimir', 'Não é o Cliente', 'encerrar']);
  });
  it('falha ao suprimir não afirma bloqueio concluído', async () => {
    const qualificar = vi.fn(), encerrar = vi.fn();
    await expect(executarProtecao('numero_errado', { suprimir: async () => { throw Error('gravação recusada'); }, qualificar, encerrar })).rejects.toThrow('gravação recusada');
    expect(qualificar).not.toHaveBeenCalled(); expect(encerrar).not.toHaveBeenCalled();
  });
  it('alegação de pagamento nunca suprime telefone', async () => {
    const suprimir = vi.fn(), qualificar = vi.fn(), encerrar = vi.fn();
    await executarProtecao('pagamento_informado', { suprimir, qualificar, encerrar });
    expect(suprimir).not.toHaveBeenCalled(); expect(qualificar).toHaveBeenCalledWith('Alega Pagamento'); expect(encerrar).toHaveBeenCalledOnce();
  });
  it('grava estado e qualificação sem alterar pagamentos nem excluir mensagens', async () => {
    const touched: string[] = []; let patch: any;
    const db = { from: (table: string) => {
      touched.push(table);
      return {
        select: () => ({ eq: () => ({ eq: () => ({ is: () => ({ maybeSingle: async () => ({ data: { id: 'q' }, error: null }) }) }) }) }),
        upsert: async () => ({ error: null }),
        update: (v: any) => { patch = v; return { eq: async () => ({ error: null }) }; },
      };
    } };
    await encerrarProtecao(db, { id: 'c' }, { contexto: { pix_data_etapa: 'data' } }, 'pagamento_informado', 'iago', 'Paguei ontem');
    expect(touched).toEqual(['meta_qualificacoes', 'meta_contato_qualificacao', 'iago_conversa_estado']);
    expect(patch.contexto.pix_data_etapa).toBeNull(); expect(patch.followup_em).toBeNull(); expect(patch.followup_etapa).toBe(3);
  });
});

it('negação inequívoca de titular vale mesmo durante negociação', () => expect(identidadeErradaExplicita('não sou o cliente, não me mande boleto')).toBe(true));
it('contestação de dívida não prova número errado', () => expect(contestacaoSemIdentidade('não conheço essa dívida')).toBe(true));
it('xingamento não comprova outra identidade', () => expect(identidadeErradaExplicita('Vai pro inferno')).toBe(false));

it('bloqueio manual é lido mesmo sem qualificação e sem sobrescrever a evidência', async () => {
  const db = { from: (table: string) => ({ select: () => ({ eq: () => table === 'meta_contato_qualificacao'
    ? Promise.resolve({ data: [], error: null })
    : { maybeSingle: async () => ({ data: { motivo: 'blacklist: não é o cliente' }, error: null }) } }) }) };
  expect(await qualificacoesProtecao(db, 'c', '5563992189588')).toEqual(['Não é o Cliente']);
});

it('proteção automática não substitui a origem de uma marcação manual existente', async () => {
  const upsert = vi.fn(async () => ({ error: null }));
  const db = { from: (table: string) => ({
    select: () => ({ eq: () => ({ eq: () => ({ is: () => ({ maybeSingle: async () => ({ data: { id: 'q' }, error: null }) }) }) }) }),
    upsert,
    update: () => ({ eq: async () => ({ error: null }) }),
  }) };
  await encerrarProtecao(db, { id: 'c' }, { contexto: {} }, 'pagamento_informado', 'iago', 'Paguei ontem');
  expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ origem: 'iago' }), { onConflict: 'contato_id,qualificacao_id', ignoreDuplicates: true });
});
