import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { it, expect } from "vitest";

it("guarda marcação manual própria, preserva histórico e exclui parceiros", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated;
      CREATE TYPE public.app_role AS ENUM ('admin');
      CREATE FUNCTION public.has_role(uuid,public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
      CREATE FUNCTION public.cpf_normalize(text) RETURNS text LANGUAGE sql AS $$ SELECT $1 $$;
      CREATE FUNCTION public.phone_suffix8(text) RETURNS text LANGUAGE sql AS $$ SELECT right($1,8) $$;
      CREATE TABLE public.meta_whatsapp_instances(id uuid,user_id uuid,partner_client_id uuid);
      CREATE TABLE public.meta_whatsapp_contatos(id uuid,instancia_id uuid,telefone text,cpf text,atualizado_em timestamptz);
      CREATE TABLE public.ume_carteira_clientes(cpf text,carteira text);
      CREATE TABLE public.meta_destinatario_supressao(telefone_sufixo text,telefone text,motivo text,instancia_id uuid,atualizado_em timestamptz DEFAULT now());
      CREATE TABLE public.higienizacao_contatos_inbox(user_id uuid,cpf text,telefone text,telefone_sufixo text,credor text,status text,motivo text,evidencia text,origem text,instancia_id uuid,contato_id uuid,identificado_em timestamptz,UNIQUE(user_id,cpf,telefone_sufixo,credor));
      INSERT INTO public.meta_whatsapp_instances VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002',null),('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000004');
      INSERT INTO public.meta_whatsapp_contatos VALUES ('00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000001','5562999990000','00000000001',now()),('00000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000003','5562999990001','00000000002',now());
      INSERT INTO public.ume_carteira_clientes VALUES ('00000000001','201845262'),('00000000002','217490215');
    `);
    await db.exec(readFileSync("drizzle/migrations/0294_higienizacao_captura_marcacao_manual.sql", "utf8"));
    await db.exec(`INSERT INTO public.meta_destinatario_supressao(telefone_sufixo,telefone,motivo,instancia_id) VALUES ('99990000','5562999990000','blacklist: não é o cliente','00000000-0000-0000-0000-000000000001'),('99990001','5562999990001','blacklist: não é o cliente','00000000-0000-0000-0000-000000000003');`);
    const first = await db.query("SELECT cpf,credor,status FROM public.higienizacao_contatos_inbox");
    expect(first.rows).toEqual([{ cpf: "00000000001", credor: "UME", status: "confirmado" }]);
    await db.exec(`UPDATE public.meta_destinatario_supressao SET motivo='blacklist: cliente pediu bloqueio de contato' WHERE telefone_sufixo='99990000'; DELETE FROM public.meta_destinatario_supressao WHERE telefone_sufixo='99990000';`);
    expect((await db.query("SELECT cpf FROM public.higienizacao_contatos_inbox")).rows).toEqual([{ cpf: "00000000001" }]);
  } finally { await db.close(); }
});