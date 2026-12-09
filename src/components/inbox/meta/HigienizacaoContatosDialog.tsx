import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

const PAGE_SIZE = 100;

export function HigienizacaoContatosDialog() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("confirmado");
  const [page, setPage] = useState(0);
  const { data, isFetching, error } = useQuery({
    queryKey: ["higienizacao-contatos-inbox", status, page],
    enabled: open,
    staleTime: 300_000,
    queryFn: async () => {
      const result = await supabase.from("higienizacao_contatos_inbox")
        .select("id,cpf,telefone,credor,status,motivo,evidencia,identificado_em", { count: "exact" })
        .eq("status", status).order("identificado_em", { ascending: false }).order("id")
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
      if (result.error) throw result.error;
      return { rows: result.data, count: result.count || 0 };
    },
  });
  const changeStatus = (next: string) => { setStatus(next); setPage(0); };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline">Base de higienização</Button></DialogTrigger>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Higienização UME e ODRES CRED</DialogTitle>
          <DialogDescription>Histórico protegido de contatos errados. Suspeitas de lojas e vendedores precisam de conferência. Esta lista não desbloqueia telefones nem envia mensagens.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2">
          <Button variant={status === "confirmado" ? "default" : "outline"} onClick={() => changeStatus("confirmado")}>Confirmados</Button>
          <Button variant={status === "revisar" ? "default" : "outline"} onClick={() => changeStatus("revisar")}>Conferir identidade</Button>
        </div>
        {error && <p role="alert" className="text-destructive">Não foi possível consultar o histórico. Tente novamente.</p>}
        <p className="text-sm text-muted-foreground">{isFetching ? "Carregando histórico..." : `${data?.count || 0} registros · página ${page + 1}`}</p>
        <div className="max-h-[55vh] overflow-auto">
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b"><th className="p-2">CPF</th><th className="p-2">Telefone</th><th className="p-2">Credor</th><th className="p-2">Motivo e evidência interna</th></tr></thead>
            <tbody>{data?.rows.map(row => <tr key={row.id} className="border-b align-top">
              <td className="p-2 whitespace-nowrap">{row.cpf}</td><td className="p-2 whitespace-nowrap">{row.telefone}</td><td className="p-2 whitespace-nowrap">{row.credor}</td>
              <td className="p-2"><p className="font-medium">{row.motivo}</p><details><summary className="cursor-pointer text-muted-foreground">Ver evidência interna</summary><p className="mt-2 whitespace-pre-wrap break-words">{row.evidencia}</p></details></td>
            </tr>)}</tbody>
          </table>
          {!isFetching && !error && !data?.rows.length && <p className="p-6 text-muted-foreground">Nenhum registro neste grupo.</p>}
        </div>
        <div className="flex justify-between gap-2">
          <Button variant="outline" disabled={page === 0 || isFetching} onClick={() => setPage(p => p - 1)}>Página anterior</Button>
          <Button variant="outline" disabled={isFetching || !data || (page + 1) * PAGE_SIZE >= data.count} onClick={() => setPage(p => p + 1)}>Próxima página</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}