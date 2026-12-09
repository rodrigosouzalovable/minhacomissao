import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, afterAll, beforeEach, describe, expect, it } from "vitest";

describe("bolinha de não lida no Inbox Meta", () => {
  let db: PGlite;
  const inst = "00000000-0000-0000-0000-000000000001";
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE FUNCTION public.phone_suffix8(text) RETURNS text LANGUAGE sql AS $$ SELECT right(regexp_replace($1,'\\D','','g'),8) $$;
      CREATE TABLE public.meta_whatsapp_contatos(id uuid,instancia_id uuid,telefone text,bsuid text,nao_lido int,ultima_msg_entrada_em timestamptz,ultima_msg_saida_em timestamptz,atualizado_em timestamptz);
      CREATE TABLE public.meta_whatsapp_mensagens(instancia_id uuid,telefone text,bsuid text,direcao text,status_envio text,origem_envio text,timestamp_msg timestamptz);
    `);
    await db.exec(readFileSync("drizzle/migrations/0298_iago_mantem_nao_lido.sql", "utf8"));
    await db.exec("CREATE TRIGGER t AFTER INSERT ON public.meta_whatsapp_mensagens FOR EACH ROW EXECUTE FUNCTION public.meta_concluir_nao_lido_apos_saida();");
  });
  afterAll(async () => { await db.close(); });
  beforeEach(async () => {
    await db.exec(`DELETE FROM public.meta_whatsapp_contatos; INSERT INTO public.meta_whatsapp_contatos VALUES (gen_random_uuid(),'${inst}','5562999990000',null,1,now()-interval '1 minute',null,now());`);
  });
  const saida = async (origem: string) => {
    await db.query("INSERT INTO public.meta_whatsapp_mensagens VALUES ($1,'5562999990000',null,'saida','enviado',$2,now())", [inst, origem]);
    return (await db.query<{ nao_lido: number }>("SELECT nao_lido FROM public.meta_whatsapp_contatos")).rows[0].nao_lido;
  };
  it("resposta do IAGO mantém a conversa não lida", async () => { expect(await saida("iago")).toBe(1); });
  it("resposta do atendente apaga a não lida", async () => { expect(await saida("humano")).toBe(0); });
});
