// Pure lottery rules. Frequency is descriptive, never a claim of predictive odds.
export const MODALIDADES = [
  { id: 'megasena', nome: 'Mega-Sena', min: 1, max: 60, aposta: 6, sorteio: 6 },
  { id: 'lotofacil', nome: 'Lotofácil', min: 1, max: 25, aposta: 15, sorteio: 15 },
  { id: 'quina', nome: 'Quina', min: 1, max: 80, aposta: 5, sorteio: 5 },
  { id: 'lotomania', nome: 'Lotomania', min: 0, max: 99, aposta: 50, sorteio: 20 },
  { id: 'timemania', nome: 'Timemania', min: 1, max: 80, aposta: 10, sorteio: 7 },
  { id: 'duplasena', nome: 'Dupla Sena', min: 1, max: 50, aposta: 6, sorteio: 6 },
  { id: 'federal', nome: 'Federal', min: 0, max: 99999, aposta: 1, sorteio: 5 },
  { id: 'loteca', nome: 'Loteca', min: 0, max: 2, aposta: 14, sorteio: 14 },
  { id: 'diadesorte', nome: 'Dia de Sorte', min: 1, max: 31, aposta: 7, sorteio: 7 },
  { id: 'supersete', nome: 'Super Sete', min: 0, max: 9, aposta: 7, sorteio: 7 },
  { id: 'maismilionaria', nome: '+Milionária', min: 1, max: 50, aposta: 6, sorteio: 6 },
] as const;
export type Modalidade = typeof MODALIDADES[number]['id'];
export type Estrategia = 'frequentes' | 'atrasadas' | 'aleatorio' | 'principal';
export type Extras = { trevos?: number[]; mes?: string; time?: string; estimativa?: number; estrategia_base?: string };
export type Premio = { faixa: number; descricao: string; valor: number; ganhadores: number };
export type Resultado = {
  modalidade: Modalidade; concurso: number; data_sorteio: string;
  proximo_concurso: number | null; proxima_data: string | null;
  dezenas: number[]; segundo_sorteio: number[]; extras: Extras; premios: Premio[]; fonte: string;
};
export type Jogo = { dezenas: number[]; extras: Extras };
export const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
export function regra(id: string) {
  const r = MODALIDADES.find(m => m.id === id);
  if (!r) throw new Error('Modalidade inválida');
  return r;
}
export function dataISO(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  return new Date(`${iso}T12:00:00Z`).toISOString().slice(0,10) === iso ? iso : null;
}
const numeros = (v: unknown): number[] => Array.isArray(v) ? v.map(Number) : [];
const texto = (v: unknown): string => String(v ?? '').replace(/\u0000/g, '').trim();
export function normalizarResultado(id: Modalidade, raw: Record<string, any>, fonte: string): Resultado {
  const r = regra(id);
  const oficial = fonte === 'Caixa';
  const concurso = Number(oficial ? raw.numero : raw.concurso);
  const data = dataISO(oficial ? raw.dataApuracao : raw.data);
  let dezenas = numeros(oficial ? raw.listaDezenas : raw.dezenas);
  let segundo = numeros(raw.listaDezenasSegundoSorteio);
  if (id === 'duplasena' && dezenas.length === 12) { segundo = dezenas.slice(6); dezenas = dezenas.slice(0,6); }
  if (id === 'loteca') {
    const jogos = raw.listaResultadoEquipeEsportiva;
    if (!Array.isArray(jogos) || jogos.length !== 14) throw new Error('Loteca: resultados dos 14 jogos indisponíveis');
    dezenas = [...jogos].sort((a,b) => a.numeroJogo-b.numeroJogo).map(j => {
      if (!Number.isFinite(Number(j.nuGolEquipeUm)) || !Number.isFinite(Number(j.nuGolEquipeDois)) || j.nuGolEquipeUm == null || j.nuGolEquipeDois == null) throw new Error('Loteca: placar incompleto');
      return Number(j.nuGolEquipeUm) > Number(j.nuGolEquipeDois) ? 1 : Number(j.nuGolEquipeUm) < Number(j.nuGolEquipeDois) ? 2 : 0;
    });
  }
  const unique = id === 'supersete' || id === 'loteca' || new Set(dezenas).size === dezenas.length;
  if (!Number.isInteger(concurso) || concurso < 1 || !data || dezenas.length !== r.sorteio || !unique || dezenas.some(n => !Number.isInteger(n) || n < r.min || n > r.max)) throw new Error('Resultado incompleto ou inválido');
  if (id === 'duplasena' && (segundo.length !== 6 || new Set(segundo).size !== 6 || segundo.some(n => n<1 || n>50))) throw new Error('Dupla Sena: segundo sorteio incompleto');
  const extras: Extras = { estimativa: Number(raw.valorEstimadoProximoConcurso) || 0 };
  if (id === 'maismilionaria') {
    extras.trevos = numeros(oficial ? raw.trevosSorteados : raw.trevos);
    if (extras.trevos.length !== 2 || new Set(extras.trevos).size !== 2 || extras.trevos.some(n => !Number.isInteger(n) || n<1 || n>6)) throw new Error('Trevos incompletos');
  }
  if (id === 'diadesorte') {
    extras.mes = texto(oficial ? raw.nomeMesSorte : raw.mesSorte);
    if (!MESES.some(m => m.toLowerCase() === String(extras.mes).toLowerCase())) throw new Error('Mês da sorte ausente');
  }
  if (id === 'timemania') {
    extras.time = texto(oficial ? raw.nomeTimeCoracaoMesSorte : raw.timeCoracao);
    if (!extras.time) throw new Error('Time do coração ausente');
  }
  const lista = oficial ? raw.listaRateioPremio : raw.premiacoes;
  const premios: Premio[] = Array.isArray(lista) ? lista.map(p => ({ faixa: Number(p.faixa), descricao: texto(oficial ? p.descricaoFaixa : p.descricao), valor: Number(p.valorPremio), ganhadores: Number(oficial ? p.numeroDeGanhadores : p.ganhadores) })) : [];
  if (!premios.length || premios.some(p => !Number.isInteger(p.faixa) || !Number.isFinite(p.valor) || p.valor<0)) throw new Error('Rateio indisponível');
  const proximo = Number(oficial ? raw.numeroConcursoProximo : raw.proximoConcurso);
  return { modalidade: id, concurso, data_sorteio: data, proximo_concurso: proximo > concurso ? proximo : null, proxima_data: dataISO(raw.dataProximoConcurso), dezenas, segundo_sorteio: segundo, extras, premios, fonte };
}
export function combina(n: number, k: number): number {
  if (k<0 || k>n) return 0;
  let v=1;
  for (let i=1; i<=Math.min(k,n-k); i++) v=v*(n-i+1)/i;
  return v;
}
export function probabilidadeMaxima(id: Modalidade): number | null {
  const r=regra(id);
  if (id==='federal' || id==='loteca') return null;
  if (id==='supersete') return 1/10**7;
  const p=combina(r.aposta,r.sorteio)/combina(r.max-r.min+1,r.sorteio);
  return id==='maismilionaria' ? p/combina(6,2) : p;
}
export function frequencias(hist: Resultado[], id: Modalidade) {
  const r=regra(id);
  if (id==='federal' || id==='loteca' || id==='supersete') return [];
  const ordered=[...hist].sort((a,b)=>b.concurso-a.concurso);
  return Array.from({length:r.max-r.min+1},(_,i)=>{
    const n=i+r.min; const atraso=ordered.findIndex(h=>h.dezenas.includes(n));
    return {numero:n, vezes:ordered.filter(h=>h.dezenas.includes(n)).length, atraso:atraso<0 ? ordered.length : atraso};
  });
}
export function gerarJogo(id: Modalidade, estrategia: Exclude<Estrategia,'principal'>, hist: Resultado[], random: ()=>number, totalFrequencias?: {numero:number;vezes:number}[]): Jogo | null {
  const r=regra(id);
  // Federal requires the actual offered tickets/series; Loteca requires upcoming fixtures.
  if (id==='federal' || id==='loteca') return null;
  let dezenas: number[];
  if (id==='supersete') {
    dezenas=Array.from({length:7},(_,col)=>{
      const counts=Array.from({length:10},(_,n)=>({n,c:hist.filter(h=>h.dezenas[col]===n).length,t:random()}));
      if (estrategia==='aleatorio') return Math.floor(random()*10);
      if (estrategia==='atrasadas') counts.forEach(c=>{const pos=hist.findIndex(h=>h.dezenas[col]===c.n);c.c=pos<0?hist.length:pos;});
      return counts.sort((a,b)=>b.c-a.c || a.t-b.t)[0].n;
    });
  } else {
    const totais=new Map((totalFrequencias||[]).map(f=>[f.numero,f.vezes]));
    const ranked=frequencias(hist,id).map(f=>({...f,vezes:totais.get(f.numero)??f.vezes,t:random()}));
    ranked.sort((a,b)=>estrategia==='aleatorio' ? a.t-b.t : (estrategia==='frequentes' ? b.vezes-a.vezes : b.atraso-a.atraso) || a.t-b.t);
    dezenas=ranked.slice(0,r.aposta).map(f=>f.numero).sort((a,b)=>a-b);
  }
  const extras: Extras={};
  if(id==='maismilionaria') extras.trevos=Array.from({length:6},(_,i)=>({n:i+1,t:random()})).sort((a,b)=>a.t-b.t).slice(0,2).map(v=>v.n).sort((a,b)=>a-b);
  if(id==='diadesorte') extras.mes=MESES[Math.floor(random()*12)];
  // Observed teams are used only when there is an identified historical team; no invented team.
  if(id==='timemania') {const times=[...new Set(hist.map(h=>h.extras.time).filter((t):t is string=>!!t))];if(!times.length)return null;extras.time=times[Math.floor(random()*times.length)];}
  return {dezenas,extras};
}
export function conferirJogo(jogo: Jogo, resultado: Resultado) {
  const id=resultado.modalidade;
  const hits=(draw: number[])=>id==='supersete' || id==='loteca' ? draw.filter((n,i)=>jogo.dezenas[i]===n).length : draw.filter(n=>jogo.dezenas.includes(n)).length;
  const acertos=hits(resultado.dezenas);
  const segundo=id==='duplasena'?hits(resultado.segundo_sorteio):0;
  const trevos=(resultado.extras.trevos||[]).filter(n=>jogo.extras.trevos?.includes(n)).length;
  const faixas=resultado.premios.filter(p=>{
    if(id==='federal') return false;
    if(id==='diadesorte' && p.faixa===5) return jogo.extras.mes?.toLowerCase()===resultado.extras.mes?.toLowerCase();
    if(id==='timemania' && p.faixa===6) return jogo.extras.time===resultado.extras.time;
    if(id==='maismilionaria') {
      const map: Record<number,[number,number[]]>={1:[6,[2]],2:[6,[0,1]],3:[5,[2]],4:[5,[0,1]],5:[4,[2]],6:[4,[0,1]],7:[3,[2]],8:[3,[1]],9:[2,[2]],10:[2,[1]]};
      const pair=map[p.faixa]; return !!pair && acertos===pair[0] && pair[1].includes(trevos);
    }
    const n=/^(\d+)\s+acertos/i.exec(p.descricao);
    return !!n && Number(n[1])===(id==='duplasena' && p.faixa>4 ? segundo : acertos);
  });
  // Zero published payout does not mean a hypothetical jackpot would be zero.
  return {acertos,segundo,trevos,faixas,premio:faixas.some(f=>f.valor===0)?null:faixas.reduce((s,p)=>s+p.valor,0)};
}
export function podeGerarPara(proximo: Resultado, now: Date) {
  // Conservative same-day cutoff, before evening draws; no guessed sales deadline.
  const hoje=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  const hora=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'America/Sao_Paulo',hour:'2-digit',hour12:false}).format(now));
  return !!proximo.proxima_data && (proximo.proxima_data>hoje || proximo.proxima_data===hoje && hora<17) && !!proximo.proximo_concurso && proximo.proximo_concurso>proximo.concurso;
}
export function palpiteAnteriorAoSorteio(criado: string, data: string) {
  const dia=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(criado));
  const hora=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'America/Sao_Paulo',hour:'2-digit',hour12:false}).format(new Date(criado)));
  return dia<data || dia===data && hora<17;
}
// True when every number of the official draw is in the stored pick (jackpot-equivalent combination).
export function combinacaoSorteada(jogo: Jogo, resultado: Resultado): boolean {
  const id=resultado.modalidade;
  if(id==='federal'||id==='loteca') return false;
  const todos=(draw:number[])=>draw.length>0&&(id==='supersete'?draw.every((n,i)=>jogo.dezenas[i]===n):draw.every(n=>jogo.dezenas.includes(n)));
  return todos(resultado.dezenas)||(id==='duplasena'&&todos(resultado.segundo_sorteio));
}
