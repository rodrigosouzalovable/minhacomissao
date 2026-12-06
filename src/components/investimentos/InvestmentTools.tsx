import { useState } from 'react';
import { AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { compound, positionSize, realReturn } from '@/lib/investmentMath';

export const money = (n: number) => n.toLocaleString('pt-BR', { style:'currency', currency:'BRL' });
export function NumberField({ label, value, onChange, min, max, step = 'any' }: { label:string; value:number; onChange:(v:number)=>void; min?:number; max?:number; step?:number|string }) {
  return <Label className="block space-y-2"><span>{label}</span><Input type="number" min={min} max={max} step={step} value={Number.isNaN(value)?'':value} onChange={e=>onChange(e.target.value===''?NaN:Number(e.target.value))}/></Label>;
}
function tryCalculate<T,>(fn:()=>T): { result?:T; error?:string } {
  try { return { result:fn() }; } catch(e) { return { error:e instanceof Error?e.message:'Confira os valores.' }; }
}
function ErrorNotice({ error }: {error?:string}) { return error?<p role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">{error}</p>:null; }
function Metric({label,value}:{label:string;value:string}) {return <div className="rounded-xl bg-muted/60 p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-xl font-semibold tabular-nums">{value}</p></div>;}

export function InvestmentTools() {
  const [initial,setInitial]=useState(10000), [monthly,setMonthly]=useState(1000), [rate,setRate]=useState(8), [years,setYears]=useState(5);
  const [capital,setCapital]=useState(10000), [risk,setRisk]=useState(0.5), [entry,setEntry]=useState(20), [stop,setStop]=useState(18), [cost,setCost]=useState(5);
  const [gross,setGross]=useState(10), [tax,setTax]=useState(15), [fee,setFee]=useState(0.5), [inflation,setInflation]=useState(5);
  const growth=tryCalculate(()=>compound(initial,monthly,rate,years));
  const position=tryCalculate(()=>positionSize(capital,risk,entry,stop,cost));
  const returns=tryCalculate(()=>realReturn(gross,tax,fee,inflation));
  return <div className="space-y-5"><div><h2 className="text-2xl font-semibold">Aprenda fazendo as contas</h2><p className="mt-2 text-sm text-muted-foreground">Todos os valores e taxas iniciais são exemplos hipotéticos. Não são cotações nem recomendações.</p></div>
    <Tabs defaultValue="juros"><TabsList className="h-auto flex flex-wrap justify-start gap-1"><TabsTrigger value="juros">Juros compostos</TabsTrigger><TabsTrigger value="risco">Risco de uma operação</TabsTrigger><TabsTrigger value="real">Retorno real</TabsTrigger></TabsList>
      <TabsContent value="juros"><Card className="shadow-none"><CardHeader><CardTitle>Quanto o tempo pode mudar seu saldo?</CardTitle></CardHeader><CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><NumberField label="Valor inicial (R$)" value={initial} onChange={setInitial} min={0}/><NumberField label="Aporte mensal (R$)" value={monthly} onChange={setMonthly} min={0}/><NumberField label="Taxa anual hipotética (%)" value={rate} onChange={setRate} min={-99}/><NumberField label="Prazo em anos" value={years} onChange={setYears} min={1} max={50} step={1}/></div>
        <ErrorNotice error={growth.error}/>{growth.result&&<><div className="grid gap-3 sm:grid-cols-3"><Metric label="Saldo bruto hipotético" value={money(growth.result.balance)}/><Metric label="Dinheiro colocado por você" value={money(growth.result.contributed)}/><Metric label="Ganho ou perda simulada" value={money(growth.result.balance-growth.result.contributed)}/></div>
          <div className="h-64" role="img" aria-label="Curva hipotética do saldo e do dinheiro aportado ao longo dos anos"><ResponsiveContainer width="100%" height="100%"><AreaChart data={growth.result.points} margin={{left:10,right:12,top:12,bottom:5}}><CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3"/><XAxis dataKey="year" tickFormatter={v=>`${v}a`} stroke="hsl(var(--muted-foreground))"/><YAxis tickFormatter={v=>`${(v/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})} mil`} stroke="hsl(var(--muted-foreground))"/><Tooltip formatter={(v:number)=>money(v)} labelFormatter={v=>`Ano ${v}`}/><Area type="monotone" dataKey="balance" name="Saldo hipotético" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.15)"/><Area type="monotone" dataKey="contributed" name="Aportes acumulados" stroke="hsl(var(--muted-foreground))" fill="transparent"/></AreaChart></ResponsiveContainer></div></>}
        <p className="text-sm text-muted-foreground">Aportes no fim de cada mês; taxa mensal equivalente à anual. Sem impostos, custos ou inflação. Retorno constante é apenas uma hipótese de cálculo, nunca uma promessa.</p>
      </CardContent></Card></TabsContent>
      <TabsContent value="risco"><Card className="shadow-none"><CardHeader><CardTitle>Como o tamanho da compra muda a perda?</CardTitle></CardHeader><CardContent className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><NumberField label="Capital fictício disponível (R$)" value={capital} onChange={setCapital} min={0}/><NumberField label="Perda planejada (% do capital)" value={risk} onChange={setRisk} min={0.01} max={100}/><NumberField label="Preço de entrada (R$)" value={entry} onChange={setEntry} min={0.01}/><NumberField label="Preço de saída planejado (stop, R$)" value={stop} onChange={setStop} min={0}/><NumberField label="Custos totais estimados (R$)" value={cost} onChange={setCost} min={0}/></div>
        <ErrorNotice error={position.error}/>{position.result&&<div className="grid gap-3 sm:grid-cols-3"><Metric label="Unidades inteiras na simulação" value={String(position.result.units)}/><Metric label="Capital necessário, com custos" value={money(position.result.invested)}/><Metric label="Perda estimada no preço indicado" value={money(position.result.estimatedLoss)}/></div>}
        <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm"><strong>Não existe limite garantido de perda.</strong><p className="mt-2">Um stop pode executar a um preço pior ou não executar nas condições esperadas. O percentual é uma hipótese sua, não uma regra de segurança. A conta não usa alavancagem, considera unidades inteiras e desconta os custos informados do orçamento.</p></div>
      </CardContent></Card></TabsContent>
      <TabsContent value="real"><Card className="shadow-none"><CardHeader><CardTitle>O saldo cresceu. Mas ele compra mais?</CardTitle></CardHeader><CardContent className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><NumberField label="Retorno bruto anual (%)" value={gross} onChange={setGross}/><NumberField label="Imposto hipotético sobre o ganho (%)" value={tax} onChange={setTax} min={0} max={100}/><NumberField label="Custo anual (% do capital inicial)" value={fee} onChange={setFee} min={0} max={100}/><NumberField label="Inflação anual hipotética (%)" value={inflation} onChange={setInflation}/></div><ErrorNotice error={returns.error}/>{returns.result&&<div className="grid gap-3 sm:grid-cols-2"><Metric label="Retorno líquido simplificado" value={`${returns.result.net.toFixed(2)}%`}/><Metric label="Retorno real (poder de compra)" value={`${returns.result.real.toFixed(2)}%`}/></div>}
        <p className="text-sm text-muted-foreground">Base: um ano, sem aportes. Imposto aplicado apenas ao ganho positivo; custo sobre o capital inicial. Retorno real = (1 + retorno líquido) ÷ (1 + inflação) − 1. Não substitui cálculo fiscal: produtos, prazos, isenções e obrigações variam.</p>
      </CardContent></Card></TabsContent>
    </Tabs>
  </div>;
}