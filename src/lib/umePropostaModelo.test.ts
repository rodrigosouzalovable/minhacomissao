import { describe, it, expect } from "vitest";
import { preencherModelo, detectarCamposLocal, finalizarMensagemProposta, type DadosProposta } from './umePropostaModelo';

const d: DadosProposta = {
  nome: 'Larissa Souza', cpf: '057.194.283-05', diasAtraso: 179, fase: 'Fase 006',
  totalSemJuros: 4713, totalComJuros: 10461, totalProposta: 4713, avista: 4713,
  parcelas: [{ parcelas: 1, valorParcela: 4713 }, { parcelas: 12, valorParcela: 432.03 }, { parcelas: 60, valorParcela: 90 }],
  tabela: 'Sem Juros + 10%',
};

describe('modelo de proposta UME', () => {
  it('preenche os campos e esconde parcelas abaixo de R$ 100', () => {
    const t = preencherModelo('Oi {primeiro_nome}\n{parcelas_lista}\nAté {maior_parcelamento}', d);
    expect(t).toContain('Oi Larissa');
    expect(t).toContain('12x de R$');
    expect(t).not.toContain('60x');
    expect(t).toContain('Até 12x de');
  });
  it('mantém campos desconhecidos como estão', () => {
    expect(preencherModelo('{xpto}', d)).toBe('{xpto}');
  });
  it('detecta nome e valores do texto colado', () => {
    const colado = preencherModelo('Oi Larissa, à vista {avista}', d);
    expect(detectarCamposLocal(colado, d)).toBe('Oi {primeiro_nome}, à vista {avista}');
  });
});

import { preencherModelo as pm2, filtrarTextoPadrao as ftp } from './umePropostaModelo';
describe('opções habilitadas na proposta', () => {
  const d: any = { nome: 'Ana Souza', cpf: '1', diasAtraso: 1, fase: '', totalSemJuros: 1, totalComJuros: 1, totalProposta: 1, avista: 900, tabela: 't',
    parcelas: [2,3,6,12,18].map((n) => ({ parcelas: n, valorParcela: n === 18 ? 50 : 1800 / n })) };
  it('à vista desligado remove a linha', () => {
    expect(pm2('Oi\nÀ vista {avista}\nfim', d, { avista: false, parcelas: [3] })).toBe('Oi\nfim');
  });
  it('somente as opções pares marcadas entram na lista', () => {
    expect(pm2('{parcelas_lista}', d, { avista: true, parcelas: [3, 6, 12] }).split('\n').map((l) => l.match(/(\d+)x/)![1])).toEqual(['6', '12']);
  });
  it('parcela marcada abaixo de R$100 continua fora', () => {
    expect(pm2('{parcelas_lista}', d, { avista: true, parcelas: [18] })).toBe('');
  });
  it('texto padrão remove opções desmarcadas e ímpares', () => {
    expect(ftp('À vista: R$ 900\n• 2x de R$ 900\n• 3x de R$ 600', { avista: false, parcelas: [2, 3] })).toBe('• 2x de R$ 900');
  });
});

it('maior_parcelamento lista somente 12x e 16x pares marcadas', () => {
  const d: any = { nome: 'Ana', cpf: '', diasAtraso: 1, fase: '', totalSemJuros: 3000, totalComJuros: 3000, totalProposta: 3000, avista: 1000, tabela: 'T',
    parcelas: [12, 15, 16, 17].map((n) => ({ parcelas: n, valorParcela: 200 })) };
  const out = pm2('{maior_parcelamento}', d, { avista: false, parcelas: [12, 15, 16] });
  expect(out).toContain('12x');
  expect(out).toContain('16x');
  expect(out).not.toContain('15x');
  expect(out).not.toContain('17x');
});

describe('finalização da mensagem de proposta', () => {
  it('acrescenta o esclarecimento mensal e destaca a pergunta final', () => {
    const out = finalizarMensagemProposta('Olá!\n\n• 2x de R$ 100,00\n\nQual opção fica melhor para você?');
    expect(out).toContain('✅ São parcelas MENSAIS, não quinzenais.');
    expect(out).toContain('*Qual opção fica melhor para você?*');
    expect(out.indexOf('MENSAIS')).toBeLessThan(out.indexOf('Qual opção'));
  });
  it('não duplica o esclarecimento nem o transforma em aceite', () => {
    const texto = '• 2x de R$ 100,00\n\n✅ São parcelas MENSAIS, não quinzenais.\n\n*Qual opção fica melhor para você?*';
    expect(finalizarMensagemProposta(texto)).toBe(texto);
    expect(finalizarMensagemProposta('À vista: R$ 100,00')).not.toContain('quinzenais');
  });
});

import { modeloDoCredor } from './umePropostaModelo';
describe('modelo por credor', () => {
  it('usa o modelo do credor escolhido', () => {
    const mapa = { ume: { texto: 'A', opcoes: { avista: true, parcelas: [12] } }, odres_cred: { texto: 'B', opcoes: { avista: false, parcelas: [3] } } };
    expect(modeloDoCredor(mapa, 'odres_cred').texto).toBe('B');
    expect(modeloDoCredor(mapa, 'odres_cred').opcoes.avista).toBe(false);
  });
  it('credor sem modelo usa o padrão', () => {
    expect(modeloDoCredor({}, 'novo_mundo').texto).toBeNull();
  });
});
