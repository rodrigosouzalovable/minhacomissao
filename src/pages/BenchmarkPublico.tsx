import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { BarChart3, CheckCircle2, Handshake, Loader2, MessageCircle, Send, ShieldCheck, Sparkles, Target, Wallet } from 'lucide-react';
import { BenchmarkDados, Filtro, brl, num, pct, serieMensal, somar } from '@/lib/benchmark';

const C_UME = 'hsl(var(--bm-ume))', C_ODRES = 'hsl(var(--bm-odres))', C_GOLD = 'hsl(var(--bm-gold))';

function Contador({ valor, formato }: { valor: number; formato: (v: number) => string }) {
  const [v, setV] = useState(0);
  const raf = useRef<number>();
  useEffect(() => {
    const ini = performance.now();
    const passo = (t: number) => {
      const p = Math.min(1, (t - ini) / 1200);
      setV(valor * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf.current = requestAnimationFrame(passo);
    };
    raf.current = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf.current!);
  }, [valor]);
  return <>{formato(v)}</>;
}

const tooltipStyle = { background: 'hsl(var(--bm-card))', border: '1px solid hsl(var(--bm-border))', borderRadius: 12, color: 'hsl(var(--bm-fg))' };

export default function BenchmarkPublico() {
  const { token } = useParams();
  const [params, setParams] = useSearchParams();
  const filtro = (params.get('credor') as Filtro) || 'TOTAL';
  const grafico = params.get('grafico') || 'recebido';
  const setParam = (k: string, v: string) => setParams((p) => { const n = new URLSearchParams(p); n.set(k, v); return n; }, { replace: true });

  const { data, isLoading, error } = useQuery({
    queryKey: ['benchmark-publico', token],
    enabled: !!token,
    staleTime: 30 * 60_000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('benchmark_publico' as never, { p_token: token } as never);
      if (error) throw error;
      return data as unknown as BenchmarkDados;
    },
  });

  useEffect(() => { document.title = 'Benchmark de Performance | Souza & Ribeiro'; }, []);

  if (isLoading) return <div className="benchmark-theme min-h-screen grid place-items-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  if (error || !data) return (
    <div className="benchmark-theme min-h-screen grid place-items-center p-6 text-center">
      <div className="bm-card p-10 max-w-md"><ShieldCheck className="mx-auto mb-4 h-10 w-10 bm-muted" />
        <h1 className="text-xl font-semibold">Link indisponível</h1>
        <p className="bm-muted mt-2">Este link de apresentação expirou ou foi desativado. Peça um novo link à Souza & Ribeiro.</p></div>
    </div>
  );

  const t = somar(data.por_credor, filtro);
  const serie = serieMensal(data.mensal);
  const envios = (data.envios_mensal || []).filter((e) => e.mes >= '2026-05-01');
  const respTotal = envios.reduce((s, e) => s + e.responderam, 0);
  const entTotal = envios.reduce((s, e) => s + e.entregues, 0);
  const taxaResp = entTotal ? respTotal / entTotal : 0;
  const cpcEstimado = Math.round(t.entregues * taxaResp);
  const funil = [
    { nome: 'Acionamentos', desc: 'Mensagens disparadas no WhatsApp', valor: t.acionamentos, icon: Send },
    { nome: 'Entregues', desc: 'Mensagens que chegaram ao cliente', valor: t.entregues, icon: CheckCircle2 },
    { nome: 'Contato efetivo (CPC)', desc: 'Clientes que responderam', valor: cpcEstimado, icon: MessageCircle },
    { nome: 'Acordos', desc: 'Negociações formalizadas', valor: t.acordos, icon: Handshake },
    { nome: 'Recebimento', desc: 'Acordos com pagamento', valor: t.acordos_com_pagamento, icon: Wallet },
  ];
  const ume = data.por_credor.find((c) => c.credor === 'UME');
  const odres = data.por_credor.find((c) => c.credor === 'ODRES');
  const atualizado = new Date(data.atualizado_em).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
  const chave = grafico === 'acordos' ? 'acordos' : grafico === 'negociado' ? 'negociado' : grafico === 'acumulado' ? 'acumulado' : 'recebido';
  const fmtEixo = chave === 'acordos' ? (v: number) => num(v) : (v: number) => `R$${Math.round(v / 1000)}k`;
  const perfil = [
    { name: 'À vista', value: t.a_vista, fill: C_GOLD },
    { name: 'Parcelado', value: t.acordos - t.a_vista, fill: filtro === 'UME' ? C_UME : C_ODRES },
  ];

  const Chip = ({ v, l }: { v: Filtro; l: string }) => (
    <button onClick={() => setParam('credor', v)}
      className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${filtro === v ? 'bg-[hsl(var(--bm-fg))] text-[hsl(var(--bm-bg))]' : 'bm-card bm-muted hover:text-[hsl(var(--bm-fg))]'}`}>{l}</button>
  );

  return (
    <div className="benchmark-theme min-h-screen">
      <div className="mx-auto max-w-6xl px-5 py-10 md:py-16 space-y-16">
        <header className="bm-fade text-center space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bm-card px-4 py-1.5 text-xs uppercase tracking-widest bm-muted"><Sparkles className="h-3.5 w-3.5" /> Souza & Ribeiro · Assessoria de Cobrança</div>
          <h1 className="text-4xl md:text-6xl font-bold leading-tight">Benchmark de <span className="bm-grad-text">Performance</span></h1>
          <p className="bm-muted text-lg max-w-2xl mx-auto">Indicadores de atendimento, contato e conversão das carteiras <b className="text-[hsl(var(--bm-ume))]">UME</b> (desde mai/26) e <b className="text-[hsl(var(--bm-odres))]">ODRES CRED</b> (desde out/26).</p>
          <p className="text-xs bm-muted">Atualizado em {atualizado}</p>
          <div className="flex justify-center gap-2 pt-2"><Chip v="TOTAL" l="Consolidado" /><Chip v="UME" l="UME" /><Chip v="ODRES" l="ODRES CRED" /></div>
        </header>

        <section className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { l: 'Acordos fechados', v: t.acordos, f: num, i: Handshake },
            { l: 'Valor negociado', v: t.negociado, f: (x: number) => brl(x), i: BarChart3 },
            { l: 'Valor recebido', v: t.recebido, f: (x: number) => brl(x), i: Wallet },
            { l: 'Ticket médio', v: t.ticket, f: (x: number) => brl(x), i: Target },
            { l: 'Acordos com pagamento', v: t.pct_pagamento, f: (x: number) => pct(x), i: CheckCircle2 },
          ].map((k, idx) => (
            <div key={k.l} className="bm-card p-5 bm-fade" style={{ animationDelay: `${idx * 80}ms` }}>
              <k.i className="h-5 w-5 mb-3 text-[hsl(var(--bm-gold))]" />
              <div className="text-2xl md:text-[1.7rem] font-bold tabular-nums"><Contador valor={k.v} formato={k.f} /></div>
              <div className="text-sm bm-muted mt-1">{k.l}</div>
            </div>
          ))}
        </section>

        <section className="space-y-6">
          <Titulo n="01" t="Funil de cobrança" s="Do primeiro disparo ao dinheiro no caixa. Passe o mouse em cada etapa." />
          <div className="bm-card p-6 md:p-8 space-y-3">
            {funil.map((e, i) => {
              const largura = Math.max(14, Math.pow(e.valor / (funil[0].valor || 1), 0.28) * 100);
              const anterior = i > 0 ? funil[i - 1].valor : 0;
              return (
                <div key={e.nome} className="group grid md:grid-cols-[220px_1fr_150px] items-center gap-3">
                  <div className="flex items-center gap-3"><e.icon className="h-5 w-5 text-[hsl(var(--bm-gold))]" /><div><div className="font-semibold">{e.nome}</div><div className="text-xs bm-muted">{e.desc}</div></div></div>
                  <div className="h-12 flex items-center justify-center">
                    <div className="h-full rounded-xl flex items-center justify-center font-bold tabular-nums transition-all duration-700 group-hover:brightness-125"
                      style={{ width: `${largura}%`, background: `linear-gradient(90deg, ${C_UME}, ${C_ODRES})`, opacity: 1 - i * 0.1 }}>{num(e.valor)}</div>
                  </div>
                  <div className="text-right text-sm">
                    {i === 0 ? <span className="bm-muted">base</span> : <><b className="text-lg">{pct(anterior ? e.valor / anterior : 0)}</b><div className="text-xs bm-muted">da etapa anterior</div></>}
                  </div>
                </div>
              );
            })}
            <p className="text-xs bm-muted pt-3">CPC estimado pela taxa de resposta da operação ({pct(taxaResp)} dos entregues). Conversão de recebimento = acordos com pelo menos uma parcela paga.</p>
          </div>
        </section>

        <section className="space-y-6">
          <Titulo n="02" t="Evolução mês a mês" s="Escolha o indicador para comparar as duas carteiras." />
          <div className="bm-card p-6">
            <div className="flex flex-wrap gap-2 mb-6">
              {[['recebido', 'Recebido'], ['acumulado', 'Recebido acumulado'], ['acordos', 'Acordos'], ['negociado', 'Negociado']].map(([v, l]) => (
                <button key={v} onClick={() => setParam('grafico', v)} className={`rounded-lg px-3 py-1.5 text-sm transition ${grafico === v ? 'bg-[hsl(var(--bm-gold))] text-[hsl(var(--bm-bg))] font-semibold' : 'bm-muted hover:text-[hsl(var(--bm-fg))]'}`}>{l}</button>
              ))}
            </div>
            <div className="h-80">
              <ResponsiveContainer>
                {chave === 'acumulado' ? (
                  <AreaChart data={serie}>
                    <defs>{[['u', C_UME], ['o', C_ODRES]].map(([id, c]) => <linearGradient key={id} id={`bm${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c} stopOpacity={0.6} /><stop offset="100%" stopColor={c} stopOpacity={0} /></linearGradient>)}</defs>
                    <CartesianGrid stroke="hsl(var(--bm-border))" vertical={false} />
                    <XAxis dataKey="rotulo" stroke="hsl(var(--bm-muted))" /><YAxis stroke="hsl(var(--bm-muted))" tickFormatter={fmtEixo} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => brl(v)} /><Legend />
                    {filtro !== 'ODRES' && <Area type="monotone" stackId="1" dataKey="ume_acumulado" name="UME" stroke={C_UME} fill="url(#bmu)" />}
                    {filtro !== 'UME' && <Area type="monotone" stackId="1" dataKey="odres_acumulado" name="ODRES CRED" stroke={C_ODRES} fill="url(#bmo)" />}
                  </AreaChart>
                ) : (
                  <BarChart data={serie}>
                    <CartesianGrid stroke="hsl(var(--bm-border))" vertical={false} />
                    <XAxis dataKey="rotulo" stroke="hsl(var(--bm-muted))" /><YAxis stroke="hsl(var(--bm-muted))" tickFormatter={fmtEixo} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'hsl(var(--bm-border) / 0.4)' }} formatter={(v: number) => chave === 'acordos' ? num(v) : brl(v)} /><Legend />
                    {filtro !== 'ODRES' && <Bar dataKey={`ume_${chave}`} name="UME" stackId="a" fill={C_UME} radius={filtro === 'UME' ? [6, 6, 0, 0] : 0} />}
                    {filtro !== 'UME' && <Bar dataKey={`odres_${chave}`} name="ODRES CRED" stackId="a" fill={C_ODRES} radius={[6, 6, 0, 0]} />}
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <Titulo n="03" t="Tabela mensal por carteira" s="Volume fechado e recebido em cada mês." />
          <div className="bm-card overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead><tr className="bm-muted text-left">{['Mês', 'Acordos UME', 'Recebido UME', 'Acordos ODRES', 'Recebido ODRES', 'Recebido total', 'Acumulado'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {serie.map((m) => (
                  <tr key={m.mes} className="border-t border-[hsl(var(--bm-border))] hover:bg-[hsl(var(--bm-border)/0.35)]">
                    <td className="px-4 py-3 font-semibold capitalize">{m.rotulo}</td>
                    <td className="px-4 py-3">{num(m.ume_acordos)}</td><td className="px-4 py-3 text-[hsl(var(--bm-ume))]">{brl(m.ume_recebido)}</td>
                    <td className="px-4 py-3">{num(m.odres_acordos)}</td><td className="px-4 py-3 text-[hsl(var(--bm-odres))]">{brl(m.odres_recebido)}</td>
                    <td className="px-4 py-3 font-semibold">{brl(m.ume_recebido + m.odres_recebido)}</td>
                    <td className="px-4 py-3 bm-muted">{brl(m.ume_acumulado + m.odres_acumulado)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid md:grid-cols-2 gap-6">
          <div className="space-y-6">
            <Titulo n="04" t="Perfil dos acordos" s={filtro === 'TOTAL' ? 'Consolidado das duas carteiras.' : `Carteira ${filtro === 'UME' ? 'UME' : 'ODRES CRED'}.`} />
            <div className="bm-card p-6 h-72 flex items-center">
              <ResponsiveContainer><PieChart>
                <Pie data={perfil} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95} paddingAngle={3} stroke="none">{perfil.map((p) => <Cell key={p.name} fill={p.fill} />)}</Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => `${num(v)} (${pct(t.acordos ? v / t.acordos : 0)})`} /><Legend />
              </PieChart></ResponsiveContainer>
            </div>
          </div>
          <div className="space-y-6">
            <Titulo n="05" t="Comparativo das carteiras" s="Indicadores lado a lado." />
            <div className="bm-card p-6 space-y-4">
              {[ume, odres].filter(Boolean).map((c) => (
                <div key={c!.credor} className="space-y-2">
                  <div className="font-semibold" style={{ color: c!.credor === 'UME' ? C_UME : C_ODRES }}>{c!.credor === 'UME' ? 'UME' : 'ODRES CRED'}</div>
                  <div className="grid grid-cols-3 gap-3 text-sm">
                    <Mini l="Acordos" v={num(c!.acordos)} /><Mini l="Ticket médio" v={brl(c!.negociado / (c!.acordos || 1))} /><Mini l="Recebido" v={brl(c!.recebido)} />
                    <Mini l="À vista" v={pct(c!.a_vista / (c!.acordos || 1))} /><Mini l="Com pagamento" v={pct(c!.acordos_com_pagamento / (c!.acordos || 1))} /><Mini l="Parcelas pagas" v={num(c!.parcelas_pagas)} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <Titulo n="06" t="Ações em andamento" s="O que estamos fazendo para aumentar contato e conversão." />
          <div className="grid md:grid-cols-3 gap-4">
            {[
              ['Higienização da base', 'Telefones enriquecidos pela UME entram em campanhas dedicadas, priorizando clientes sem resposta anterior.'],
              ['Repescagem da 1ª parcela', 'Clientes com a entrada vencida recebem PIX atualizado entre D+1 e D+3, com atendimento automático 24h.'],
              ['Priorização por Score', 'Clientes com maior propensão de pagamento são acionados primeiro, com controle de fadiga de contato.'],
            ].map(([h, d], i) => (
              <div key={h} className="bm-card p-6 bm-fade" style={{ animationDelay: `${i * 100}ms` }}>
                <div className="h-9 w-9 rounded-full grid place-items-center mb-4 font-bold text-[hsl(var(--bm-bg))]" style={{ background: `linear-gradient(135deg, ${C_UME}, ${C_ODRES})` }}>{i + 1}</div>
                <h3 className="font-semibold mb-2">{h}</h3><p className="text-sm bm-muted">{d}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="bm-card p-6 text-xs bm-muted space-y-2">
          <div className="font-semibold text-[hsl(var(--bm-fg))] text-sm">Metodologia</div>
          <p>Acordos e recebimentos vêm das baixas registradas no sistema da Souza & Ribeiro e podem diferir levemente do analítico oficial do credor. Acionamentos e entregas são separados por carteira pelo nome da campanha; antes de dezembro, esses valores são aproximados. A taxa de resposta considera toda a operação de WhatsApp. Nenhum dado pessoal de clientes é exibido nesta página.</p>
        </footer>
      </div>
    </div>
  );
}

function Titulo({ n, t, s }: { n: string; t: string; s: string }) {
  return <div><div className="text-xs font-mono text-[hsl(var(--bm-gold))]">{n}</div><h2 className="text-2xl md:text-3xl font-bold">{t}</h2><p className="bm-muted">{s}</p></div>;
}
function Mini({ l, v }: { l: string; v: string }) {
  return <div className="rounded-xl bg-[hsl(var(--bm-bg)/0.6)] p-3"><div className="font-semibold tabular-nums">{v}</div><div className="text-xs bm-muted">{l}</div></div>;
}
