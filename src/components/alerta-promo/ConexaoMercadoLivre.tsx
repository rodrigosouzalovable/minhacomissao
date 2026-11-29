import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Copy, Loader2, Link2, Unlink } from "lucide-react";

async function chamar(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("alerta-promo", { body });
  if (error) throw new Error(error.message);
  if (data?.ok === false) throw new Error(typeof data.error === "string" ? data.error : "Falha");
  return data;
}

export function ConexaoMercadoLivre() {
  const qc = useQueryClient();
  const redirectPadrao = `${window.location.origin}/admin/alerta-promo`;
  const st = useQuery({ queryKey: ["alerta-promo-ml-cred"], queryFn: () => chamar({ acao: "credenciais_status" }), staleTime: 60_000 });
  const [clientId, setClientId] = useState("");
  const [secret, setSecret] = useState("");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const trocou = useRef(false);

  useEffect(() => { if (st.data?.client_id && !clientId) setClientId(st.data.client_id); }, [st.data, clientId]);

  useEffect(() => {
    const code = params.get("code");
    if (!code || trocou.current) return;
    trocou.current = true;
    setParams((p) => { p.delete("code"); p.delete("state"); return p; }, { replace: true });
    setOcupado("oauth");
    chamar({ acao: "oauth_callback", code })
      .then(() => toast.success("Conta Mercado Livre conectada"))
      .catch((e) => toast.error(e.message))
      .finally(() => { setOcupado(null); qc.invalidateQueries({ queryKey: ["alerta-promo-ml-cred"] }); });
  }, [params, setParams, qc]);

  const salvar = async () => {
    setOcupado("salvar");
    try {
      await chamar({ acao: "salvar_credenciais", client_id: clientId.trim(), client_secret: secret.trim() || undefined, redirect_uri: redirectPadrao });
      setSecret("");
      toast.success("Chaves salvas");
      qc.invalidateQueries({ queryKey: ["alerta-promo-ml-cred"] });
    } catch (e: any) { toast.error(e.message); } finally { setOcupado(null); }
  };

  const conectar = () => {
    const cid = st.data?.client_id;
    if (!cid) return toast.error("Salve as chaves primeiro");
    window.location.href = `https://auth.mercadolivre.com.br/authorization?response_type=code&client_id=${encodeURIComponent(cid)}&redirect_uri=${encodeURIComponent(st.data?.redirect_uri || redirectPadrao)}`;
  };

  const desconectar = async () => {
    setOcupado("desc");
    try { await chamar({ acao: "desconectar" }); toast.success("Conta desconectada"); qc.invalidateQueries({ queryKey: ["alerta-promo-ml-cred"] }); }
    catch (e: any) { toast.error(e.message); } finally { setOcupado(null); }
  };

  const d = st.data;
  const status = !d?.client_id || !d?.tem_secret ? { t: "Sem chaves", v: "outline" as const } : d.conectado ? { t: "Conectado", v: "default" as const } : { t: "Chaves salvas", v: "secondary" as const };

  return (
    <Card className="mb-4">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Conexão Mercado Livre</CardTitle>
          <Badge variant={status.v}>{status.t}</Badge>
        </div>
        <CardDescription>Chaves do seu aplicativo no DevCenter do Mercado Livre. O segredo fica guardado no servidor e não volta a aparecer.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="ml-client-id">Client ID</Label><Input id="ml-client-id" value={clientId} onChange={(e) => setClientId(e.target.value)} placeholder="Ex.: 1234567890123456" /></div>
        <div className="space-y-2">
          <Label htmlFor="ml-secret">Client Secret</Label>
          <Input id="ml-secret" type="password" autoComplete="off" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder={d?.tem_secret ? "Chave salva ✓ (preencha só para trocar)" : "Cole a chave secreta"} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label>Redirect URI (cole no cadastro do app no Mercado Livre)</Label>
          <div className="flex gap-2">
            <Input readOnly value={d?.redirect_uri || redirectPadrao} />
            <Button variant="outline" aria-label="Copiar Redirect URI" onClick={() => { navigator.clipboard.writeText(d?.redirect_uri || redirectPadrao); toast.success("Copiado"); }}><Copy className="h-4 w-4" /></Button>
          </div>
        </div>
        {d?.credenciais_em && <p className="text-xs text-muted-foreground md:col-span-2">Chaves salvas em {new Date(d.credenciais_em).toLocaleString("pt-BR")}{d.conectado && d.expira_em ? ` · acesso renovado até ${new Date(d.expira_em).toLocaleString("pt-BR")} (renova sozinho)` : ""}</p>}
        <div className="flex flex-wrap gap-2 md:col-span-2">
          <Button onClick={salvar} disabled={!clientId.trim() || !!ocupado}>{ocupado === "salvar" && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Salvar chaves</Button>
          <Button variant="outline" onClick={conectar} disabled={!d?.tem_secret || !!ocupado}>{ocupado === "oauth" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Link2 className="h-4 w-4 mr-2" />}Conectar conta Mercado Livre</Button>
          {d?.conectado && <Button variant="ghost" onClick={desconectar} disabled={!!ocupado}><Unlink className="h-4 w-4 mr-2" />Desconectar</Button>}
        </div>
      </CardContent>
    </Card>
  );
}
