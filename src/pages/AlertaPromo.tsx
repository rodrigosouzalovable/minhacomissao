import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ConexaoMercadoLivre } from "@/components/alerta-promo/ConexaoMercadoLivre";
import { CadastroOfertaManual } from "@/components/alerta-promo/CadastroOfertaManual";
import { Megaphone, Search, Send, Check, X, Loader2, Users, PlugZap } from "lucide-react";

const brl = (v: number | null) => (v == null ? "" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));

async function chamar(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("alerta-promo", { body });
  if (error) throw new Error(error.message);
  if (data?.ok === false) throw new Error(typeof data.error === "string" ? data.error : "Falha");
  return data;
}

export default function AlertaPromo() {
  const qc = useQueryClient();
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [diagnostico, setDiagnostico] = useState<any>(null);
  const testarML = async () => {
    setOcupado("ml");
    setDiagnostico(null);
    try { setDiagnostico(await chamar({ acao: "status_ml" })); }
    catch (e: any) { toast.error(e.message); }
    finally { setOcupado(null); }
  };

  const cfgQ = useQuery({
    queryKey: ["alerta-promo-config"],
    queryFn: async () => (await supabase.from("alerta_promo_config").select("*").eq("id", 1).single()).data,
    staleTime: 60_000,
  });
  const instQ = useQuery({
    queryKey: ["alerta-promo-instancias"],
    queryFn: async () => (await supabase.from("user_whatsapp_instances").select("id, nome").eq("ativo", true).order("nome")).data || [],
    staleTime: 300_000,
  });
  const prodQ = useQuery({
    queryKey: ["alerta-promo-produtos"],
    queryFn: async () => (await supabase.from("alerta_promo_produtos").select("*").order("created_at", { ascending: false }).limit(300)).data || [],
    staleTime: 30_000,
  });

  const [form, setForm] = useState<any>(null);
  useEffect(() => { if (cfgQ.data && !form) setForm({ ...cfgQ.data, buscasTxt: (cfgQ.data.buscas || []).join("\n") }); }, [cfgQ.data, form]);
  const [grupos, setGrupos] = useState<{ jid: string; nome: string }[]>([]);

  const salvar = async () => {
    const { buscasTxt, updated_at, ...rest } = form;
    const buscas = String(buscasTxt).split("\n").map((s: string) => s.trim()).filter(Boolean);
    const { error } = await supabase.from("alerta_promo_config").update({ ...rest, buscas, updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) return toast.error(error.message);
    toast.success("Configuração salva");
    qc.invalidateQueries({ queryKey: ["alerta-promo-config"] });
  };

  const carregarGrupos = async () => {
    if (!form?.instance_id) return toast.error("Escolha o WhatsApp primeiro");
    setOcupado("grupos");
    const { data } = await supabase.functions.invoke("get-group-jid", { body: { instance_id: form.instance_id, name_contains: "Alerta" } });
    setOcupado(null);
    if (!data?.ok) return toast.error(data?.reason === "disconnected" ? "WhatsApp desconectado" : "Não foi possível listar os grupos");
    setGrupos(data.groups || []);
    if (!data.groups?.length) toast.info("Nenhum grupo com 'Alerta' no nome encontrado");
  };

  const acao = async (chave: string, body: Record<string, unknown>, ok: (d: any) => string) => {
    setOcupado(chave);
    try { const d = await chamar(body); toast.success(ok(d)); qc.invalidateQueries({ queryKey: ["alerta-promo-produtos"] }); }
    catch (e: any) { toast.error(e.message); }
    finally { setOcupado(null); }
  };

  const mudarStatus = async (id: string, status: string) => {
    await supabase.from("alerta_promo_produtos").update({ status }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["alerta-promo-produtos"] });
  };

  const produtos = prodQ.data || [];
  const por = (s: string) => produtos.filter((p: any) => p.status === s);

  const Lista = ({ itens }: { itens: any[] }) => (
    itens.length === 0 ? <p className="text-sm text-muted-foreground py-8 text-center">Nada por aqui ainda.</p> :
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {itens.map((p) => (
        <Card key={p.id} className="overflow-hidden">
          <div className="flex gap-3 p-3">
            {p.imagem && <img src={p.imagem} alt={p.titulo} className="h-24 w-24 rounded object-contain bg-muted shrink-0" loading="lazy" />}
            <div className="min-w-0 space-y-1">
              <a href={p.permalink} target="_blank" rel="noreferrer" className="text-sm font-medium line-clamp-2 hover:underline">{p.titulo}</a>
              <div className="text-xs text-muted-foreground line-through">{brl(p.preco_original)}</div>
              <div className="flex items-center gap-2"><span className="font-bold">{brl(p.preco)}</span>{p.desconto ? <Badge>{p.desconto}% OFF</Badge> : null}</div>
              {p.full_envio && <Badge variant="secondary">FULL</Badge>}
              {p.erro && <p className="text-xs text-destructive line-clamp-2">{p.erro}</p>}
            </div>
          </div>
          {p.status !== "postado" && (
            <CardContent className="flex flex-wrap gap-2 p-3 pt-0">
              <Input placeholder="Link de afiliado (meli.la/...)" defaultValue={p.link_afiliado || ""} className="h-8 text-xs"
                onBlur={async (e) => { if (e.target.value !== (p.link_afiliado || "")) { await supabase.from("alerta_promo_produtos").update({ link_afiliado: e.target.value || null }).eq("id", p.id); qc.invalidateQueries({ queryKey: ["alerta-promo-produtos"] }); } }} />
              {p.status === "pendente" && <Button size="sm" variant="outline" onClick={() => mudarStatus(p.id, "aprovado")}><Check className="h-4 w-4 mr-1" />Aprovar</Button>}
              <Button size="sm" disabled={ocupado === p.id || p.status !== "aprovado"} onClick={() => acao(p.id, { acao: "postar", id: p.id }, (d) => d.skipped ? `Não enviado: ${d.skipped}` : "Oferta aceita pelo WhatsApp do grupo")}>
                {ocupado === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 mr-1" />}Postar agora
              </Button>
              <Button size="sm" variant="ghost" onClick={() => mudarStatus(p.id, "descartado")}><X className="h-4 w-4" /></Button>
            </CardContent>
          )}
          {p.status === "postado" && <p className="px-3 pb-3 text-xs text-muted-foreground">Postado em {new Date(p.postado_em).toLocaleString("pt-BR")}</p>}
        </Card>
      ))}
    </div>
  );

  return (
    <AppLayout>
      <div className="space-y-6 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Megaphone className="h-7 w-7 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Alerta de Promo</h1>
              <p className="text-sm text-muted-foreground">Ofertas do Mercado Livre encontradas e divulgadas no grupo {form?.grupo_nome || ""}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" disabled={!!ocupado} onClick={testarML}>
              <PlugZap className="h-4 w-4 mr-2" />Testar Mercado Livre
            </Button>
            <Button disabled={!!ocupado} onClick={() => acao("buscar", { acao: "buscar" }, (d) => d.skipped ? `Busca não iniciada: ${d.skipped}` : d.pendente ? "Busca em andamento na Apify; será recolhida no próximo horário" : `${d.novos} novas ofertas · ${d.busca || "Apify"}`)}>
              {ocupado === "buscar" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Search className="h-4 w-4 mr-2" />}Buscar ofertas agora
            </Button>
          </div>
        </div>

        {diagnostico && <Card role="status"><CardHeader><CardTitle>Diagnóstico Mercado Livre</CardTitle><CardDescription>Conectar a conta não garante acesso à busca ou aos preços de produtos de terceiros.</CardDescription></CardHeader><CardContent className="space-y-3">
          {diagnostico.consultas?.map((c: any) => <div key={c.nome} className="rounded-md border p-3"><div className="flex items-center justify-between gap-2"><span className="font-medium">{c.nome}</span><Badge variant={c.liberado ? "default" : "outline"}>{c.liberado ? "Liberado" : c.status === 0 ? "Inconclusivo" : "Não liberado"}</Badge></div><p className="text-sm text-muted-foreground mt-1">{c.mensagem}</p></div>)}
          {!diagnostico.consultas && <p>{diagnostico.erro}</p>}
          {diagnostico.consultas && <p className="text-sm text-muted-foreground">{diagnostico.busca_ok ? "Busca geral respondeu nesta verificação." : "A busca geral não está disponível nesta verificação. Você pode cadastrar ofertas manualmente."} Catálogo e destaques não garantem preço atual nem desconto. Nenhum produto foi cadastrado ou postado pelo teste.</p>}
        </CardContent></Card>}

        <Card><CardHeader><CardTitle>Automação econômica · Apify</CardTitle><CardDescription>Uma busca diária, alternando 08h30 e 17h30 (Brasília), e uma categoria por vez. Até 48 resultados por busca, com filtro de desconto e sem repetir ofertas postadas.</CardDescription></CardHeader><CardContent className="text-sm text-muted-foreground space-y-2"><p>Teto de buscas: US$ {Number(cfgQ.data?.apify_teto_mensal ?? 5).toFixed(2)}/mês. O consumo da conta Apify também é conferido antes de iniciar; ao chegar perto do teto, as buscas param.</p><p>Postagens: uma por hora, das 09h às 20h, respeitando o máximo diário e a aprovação configurada. A chave de postagem automática pausa buscas e envios.</p><p>Links incluem seus parâmetros salvos. A atribuição de comissão depende das regras do Mercado Livre; copiar parâmetros não comprova comissão.</p></CardContent></Card>

        <Tabs defaultValue={new URLSearchParams(window.location.search).has("code") ? "config" : "fila"}>
          <TabsList>
            <TabsTrigger value="fila">Aguardando ({por("pendente").length})</TabsTrigger>
            <TabsTrigger value="aprovados">Aprovados ({por("aprovado").length})</TabsTrigger>
            <TabsTrigger value="postados">Postados ({por("postado").length})</TabsTrigger>
            <TabsTrigger value="conferir">Conferir ({por("conferir").length + por("enviando").length})</TabsTrigger>
            <TabsTrigger value="config">Configuração</TabsTrigger>
          </TabsList>
          <TabsContent value="fila"><Lista itens={por("pendente")} /></TabsContent>
          <TabsContent value="aprovados"><Lista itens={por("aprovado")} /></TabsContent>
          <TabsContent value="postados"><Lista itens={por("postado")} /></TabsContent>
          <TabsContent value="conferir"><p className="text-sm text-muted-foreground mb-3">Envios em andamento ou inconclusivos. Confira o grupo antes de qualquer nova tentativa; não há reenvio automático.</p><Lista itens={[...por("conferir"), ...por("enviando")]} /></TabsContent>
          <TabsContent value="config">
            <ConexaoMercadoLivre />
            <div className="mb-4"><CadastroOfertaManual /></div>
            {form && (
              <Card>
                <CardHeader><CardTitle>Grupo e regras</CardTitle><CardDescription>Escolha o WhatsApp admin, o grupo e o que buscar.</CardDescription></CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>WhatsApp administrador do grupo</Label>
                    <Select value={form.instance_id || ""} onValueChange={(v) => setForm({ ...form, instance_id: v })}>
                      <SelectTrigger><SelectValue placeholder="Escolha" /></SelectTrigger>
                      <SelectContent>{(instQ.data || []).map((i: any) => <SelectItem key={i.id} value={i.id}>{i.nome}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Grupo</Label>
                    <div className="flex gap-2">
                      <Select value={form.grupo_jid || ""} onValueChange={(v) => setForm({ ...form, grupo_jid: v, grupo_nome: grupos.find((g) => g.jid === v)?.nome || form.grupo_nome })}>
                        <SelectTrigger><SelectValue placeholder={form.grupo_nome || "Carregue os grupos"} /></SelectTrigger>
                        <SelectContent>
                          {form.grupo_jid && !grupos.some((g) => g.jid === form.grupo_jid) && <SelectItem value={form.grupo_jid}>{form.grupo_nome || form.grupo_jid}</SelectItem>}
                          {grupos.map((g) => <SelectItem key={g.jid} value={g.jid}>{g.nome}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Button variant="outline" onClick={carregarGrupos} disabled={ocupado === "grupos"}>{ocupado === "grupos" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />}</Button>
                    </div>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Buscas (uma por linha)</Label>
                    <textarea className="w-full min-h-[120px] rounded-md border bg-background p-2 text-sm" value={form.buscasTxt} onChange={(e) => setForm({ ...form, buscasTxt: e.target.value })} />
                  </div>
                  <div className="space-y-2"><Label>Desconto mínimo (%)</Label><Input type="number" value={form.desconto_minimo} onChange={(e) => setForm({ ...form, desconto_minimo: Number(e.target.value) })} /></div>
                  <div className="space-y-2"><Label>Preço máximo (R$, opcional)</Label><Input type="number" value={form.preco_maximo ?? ""} onChange={(e) => setForm({ ...form, preco_maximo: e.target.value ? Number(e.target.value) : null })} /></div>
                  <div className="space-y-2"><Label>Máximo de postagens por dia</Label><Input type="number" value={form.max_posts_dia} onChange={(e) => setForm({ ...form, max_posts_dia: Number(e.target.value) })} /></div>
                  <div className="space-y-2"><Label>Parâmetros de afiliado (opcional)</Label><Input placeholder="matt_word=alertadepromo&matt_tool=..." value={form.afiliado_parametros || ""} onChange={(e) => setForm({ ...form, afiliado_parametros: e.target.value })} /></div>
                  <div className="flex items-center gap-3"><Switch checked={form.aprovacao_manual} onCheckedChange={(v) => setForm({ ...form, aprovacao_manual: v })} /><Label>Aprovar cada oferta antes de postar</Label></div>
                  <div className="flex items-center gap-3"><Switch checked={form.ativo} onCheckedChange={(v) => setForm({ ...form, ativo: v })} /><Label>Postagem automática ligada</Label></div>
                  <div className="md:col-span-2"><Button onClick={salvar}>Salvar configuração</Button></div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
