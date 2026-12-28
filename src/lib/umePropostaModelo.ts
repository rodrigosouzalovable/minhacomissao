// Modelo editável da proposta UME: campos {xxx} preenchidos com os dados da consulta.
export interface DadosProposta {
  nome: string;
  cpf: string;
  diasAtraso: number | null;
  fase: string;
  totalSemJuros: number | null;
  totalComJuros: number | null;
  totalProposta: number | null;
  avista: number | null;
  parcelas: { parcelas: number; valorParcela: number }[];
  tabela: string;
}

export const VARIAVEIS_PROPOSTA: { chave: string; descricao: string }[] = [
  { chave: 'primeiro_nome', descricao: 'Primeiro nome' },
  { chave: 'nome', descricao: 'Nome completo' },
  { chave: 'cpf', descricao: 'CPF' },
  { chave: 'dias_atraso', descricao: 'Dias de atraso' },
  { chave: 'fase', descricao: 'Fase' },
  { chave: 'total_sem_juros', descricao: 'Total sem juros' },
  { chave: 'total_com_juros', descricao: 'Total com juros' },
  { chave: 'total_proposta', descricao: 'Total da tabela escolhida' },
  { chave: 'avista', descricao: 'Valor à vista' },
  { chave: 'parcelas_lista', descricao: 'Lista de parcelas' },
  { chave: 'maior_parcelamento', descricao: 'Maior parcelamento' },
  { chave: 'menor_parcela', descricao: 'Menor parcela' },
  { chave: 'tabela', descricao: 'Nome da tabela' },
];

export const PARCELA_MINIMA = 100;
export const MAX_PARCELAS_UME = 18;

/** Completa a tabela UME até 18x usando o "Total - 4x ou mais" (valor arredondado como na UME). */
export function estenderParcelasUme(
  parcelas: { parcelas: number; valorParcela: number }[],
  total4xMais: number | null,
): { parcelas: number; valorParcela: number }[] {
  if (!total4xMais || total4xMais <= 0) return parcelas;
  const out = [...parcelas];
  for (let n = 4; n <= MAX_PARCELAS_UME; n++) {
    if (!out.some((p) => p.parcelas === n)) out.push({ parcelas: n, valorParcela: Math.round(total4xMais / n) });
  }
  return out.sort((a, b) => a.parcelas - b.parcelas);
}

const fmt = (v: number | null | undefined) =>
  v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 2 });

/** Opções que o atendente quer exibir na mensagem (padrão: todas). */
export interface OpcoesProposta { avista: boolean; parcelas: number[] }
export const TODAS_PARCELAS = Array.from({ length: MAX_PARCELAS_UME / 2 }, (_, i) => (i + 1) * 2);
export const OPCOES_PADRAO: OpcoesProposta = { avista: true, parcelas: TODAS_PARCELAS };

const chaveOpcoes = (uid: string) => `ume-opcoes-proposta:${uid}`;
export function carregarOpcoes(uid?: string | null): OpcoesProposta {
  if (!uid) return OPCOES_PADRAO;
  try {
    const o = JSON.parse(localStorage.getItem(chaveOpcoes(uid)) || 'null');
    if (o && typeof o.avista === 'boolean' && Array.isArray(o.parcelas)) return { avista: o.avista, parcelas: o.parcelas.filter((n: unknown) => typeof n === 'number') };
  } catch { /* padrão */ }
  return OPCOES_PADRAO;
}
export function opcoesDeJson(o: any): OpcoesProposta | null {
  return o && typeof o.avista === 'boolean' && Array.isArray(o.parcelas)
    ? { avista: o.avista, parcelas: o.parcelas.filter((n: unknown) => typeof n === 'number') } : null;
}
export function salvarOpcoes(uid: string, o: OpcoesProposta) {
  localStorage.setItem(chaveOpcoes(uid), JSON.stringify(o));
}

/** Parcelas oferecidas: 2x ou mais, nunca abaixo de R$ 100 e só as habilitadas. */
export function parcelasOferecidas(d: DadosProposta, o: OpcoesProposta = OPCOES_PADRAO) {
  return d.parcelas.filter((p) => p.parcelas >= 2 && p.parcelas % 2 === 0 && p.valorParcela >= PARCELA_MINIMA && o.parcelas.includes(p.parcelas));
}

/** Remove do texto padrão as linhas de opções desabilitadas. */
export function filtrarTextoPadrao(texto: string, o: OpcoesProposta = OPCOES_PADRAO): string {
  return texto.split('\n').filter((l) => {
    if (!o.avista && /vista/i.test(l) && /R\$/.test(l)) return false;
    const m = l.match(/(\d{1,2})\s*x\s*de\s*R\$/i);
    if (m && (Number(m[1]) % 2 !== 0 || !o.parcelas.includes(Number(m[1])))) return false;
    return true;
  }).join('\n');
}

export function valoresProposta(d: DadosProposta, o: OpcoesProposta = OPCOES_PADRAO): Record<string, string> {
  const opcoes = parcelasOferecidas(d, o);
  const maior = opcoes.reduce<typeof opcoes[number] | null>((m, p) => (!m || p.parcelas > m.parcelas ? p : m), null);
  return {
    primeiro_nome: (d.nome || '').trim().split(/\s+/)[0] || '',
    nome: d.nome || '',
    cpf: d.cpf || '',
    dias_atraso: d.diasAtraso == null ? '—' : String(d.diasAtraso),
    fase: d.fase || '',
    total_sem_juros: fmt(d.totalSemJuros),
    total_com_juros: fmt(d.totalComJuros),
    total_proposta: fmt(d.totalProposta),
    avista: fmt(d.avista),
    parcelas_lista: opcoes.map((p) => `• ${p.parcelas}x de ${fmt(p.valorParcela)}`).join('\n'),
    // Com seleção parcial de várias parcelas, lista exatamente as marcadas.
    maior_parcelamento: o.parcelas.length < TODAS_PARCELAS.length && opcoes.length > 1
      ? opcoes.map((p) => `${p.parcelas}x de ${fmt(p.valorParcela)}`).join('\n')
      : maior ? `${maior.parcelas}x de ${fmt(maior.valorParcela)}` : '',
    menor_parcela: maior ? fmt(maior.valorParcela) : '',
    tabela: d.tabela,
  };
}

export const ESCLARECIMENTO_PARCELAS_MENSAIS = '✅ São parcelas MENSAIS, não quinzenais.';
export const PERGUNTA_PROPOSTA = 'Qual opção fica melhor para você?';

/** Aplica o esclarecimento obrigatório sem apagar um modelo personalizado. */
export function finalizarMensagemProposta(texto: string): string {
  let out = String(texto || '').trim();
  if (!/\b\d{1,2}\s*x\s+de\s+R\$/i.test(out)) return out;
  const pergunta = /(^|\n)[ \t]*\*?Qual opção fica melhor para você\?\*?[ \t]*(?=\n|$)/i;
  out = out.replace(pergunta, '$1*Qual opção fica melhor para você?*');
  if (!/sao parcelas mensais,\s*nao quinzenais/i.test(out.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase())) {
    if (pergunta.test(out)) {
      out = out.replace(pergunta, `\n${ESCLARECIMENTO_PARCELAS_MENSAIS}\n\n*${PERGUNTA_PROPOSTA}*`);
    } else {
      out = `${out}\n\n${ESCLARECIMENTO_PARCELAS_MENSAIS}`;
    }
  }
  return out.trim();
}

export function preencherModelo(texto: string, d: DadosProposta, o: OpcoesProposta = OPCOES_PADRAO): string {
  const v = valoresProposta(d, o);
  if (!o.avista) texto = texto.split('\n').filter((l) => !/\{\s*avista\s*\}/.test(l)).join('\n');
  return texto.replace(/\{\s*([a-z_]+)\s*\}/g, (m, k) => (k in v ? v[k] : m));
}

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Detecção local (reserva da IA): troca valores atuais do cliente pelos campos. */
export function detectarCamposLocal(texto: string, d: DadosProposta): string {
  const v = valoresProposta(d);
  let out = texto;
  // lista de parcelas: linhas "Nx de R$ ..." consecutivas viram {parcelas_lista}
  out = out.replace(/(?:^[^\n]*\d{1,2}\s*x\s*de\s*R\$\s?[\d.,]+[^\n]*(?:\n|$)){2,}/gim, (m) => `{parcelas_lista}${m.endsWith('\n') ? '\n' : ''}`);
  const pares: [string, string][] = [
    [v.maior_parcelamento, 'maior_parcelamento'],
    [v.total_com_juros, 'total_com_juros'],
    [v.avista, 'avista'],
    [v.total_sem_juros, 'total_sem_juros'],
    [v.total_proposta, 'total_proposta'],
    [v.cpf, 'cpf'],
    [v.nome, 'nome'],
    [v.primeiro_nome, 'primeiro_nome'],
  ];
  for (const [valor, chave] of pares) {
    if (!valor || valor === '—' || valor.length < 2) continue;
    const alvo = valor.replace(/\u00a0/g, ' ');
    const re = new RegExp(escapar(alvo).replace(/ /g, '[\\s\\u00a0]?'), 'g');
    out = out.replace(re, `{${chave}}`);
  }
  // nome escrito em caixa diferente
  if (v.primeiro_nome) out = out.replace(new RegExp(`\\b${escapar(v.primeiro_nome)}\\b`, 'gi'), '{primeiro_nome}');
  return out;
}

export type CredorProposta = 'ume' | 'odres_cred' | 'novo_mundo';
export const CREDORES_PROPOSTA: { valor: CredorProposta; nome: string }[] = [
  { valor: 'ume', nome: 'UME' },
  { valor: 'odres_cred', nome: 'Odres Cred' },
  { valor: 'novo_mundo', nome: 'Novo Mundo' },
];
export type ModeloCredor = { texto: string | null; opcoes: OpcoesProposta };
/** Modelo do credor escolhido; credor sem modelo salvo usa o texto padrão com todas as opções. */
export function modeloDoCredor(mapa: Partial<Record<CredorProposta, ModeloCredor>>, credor: CredorProposta): ModeloCredor {
  return mapa[credor] ?? { texto: null, opcoes: OPCOES_PADRAO };
}
