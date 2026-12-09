import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, afterAll, beforeEach, describe, expect, it } from "vitest";

describe("captura automática de identidade no Inbox", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE TYPE public.app_role AS ENUM ('admin');
      CREATE FUNCTION public.has_role(uuid,public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT $1='00000000-0000-0000-0000-000000000002'::uuid $$;
      CREATE FUNCTION public.cpf_normalize(text) RETURNS text LANGUAGE sql AS $$ SELECT $1 $$;
      CREATE FUNCTION public.phone_suffix8(text) RETURNS text LANGUAGE sql AS $$ SELECT right(regexp_replace($1,'\\D','','g'),8) $$;
      CREATE TABLE public.meta_whatsapp_instances(id uuid,user_id uuid,partner_client_id uuid);
      CREATE TABLE public.meta_whatsapp_contatos(id uuid,instancia_id uuid,telefone text,cpf text,atualizado_em timestamptz);
      CREATE TABLE public.ume_carteira_clientes(cpf text,carteira text);
      CREATE TABLE public.meta_whatsapp_mensagens(id uuid DEFAULT gen_random_uuid(),instancia_id uuid,telefone text,direcao text,conteudo text,timestamp_msg timestamptz DEFAULT now(),criado_em timestamptz DEFAULT now());
      CREATE TABLE public.higienizacao_contatos_inbox(user_id uuid,cpf text,telefone text,telefone_sufixo text,credor text,status text,motivo text,evidencia text,origem text,instancia_id uuid,contato_id uuid,mensagem_id uuid,identificado_em timestamptz,UNIQUE(user_id,cpf,telefone_sufixo,credor));
      INSERT INTO public.meta_whatsapp_instances VALUES
        ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002',null),
        ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000004'),
        ('00000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000008',null);
      INSERT INTO public.meta_whatsapp_contatos VALUES
        ('00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000001','5562999990000','00000000001',now()),
        ('00000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000003','5562999990000','00000000001',now()),
        ('00000000-0000-0000-0000-000000000009','00000000-0000-0000-0000-000000000001','5562999990001','00000000002',now()),
        ('00000000-0000-0000-0000-000000000010','00000000-0000-0000-0000-000000000007','5562999990000','00000000001',now());
      INSERT INTO public.ume_carteira_clientes VALUES ('00000000001','201845262'),('00000000002','217490215');
    `);
    await db.exec(readFileSync("drizzle/migrations/0295_higienizacao_captura_resposta_automatica.sql", "utf8"));
  });
  afterAll(async () => { await db.close(); });
  beforeEach(async () => { await db.exec("DELETE FROM public.higienizacao_contatos_inbox; DELETE FROM public.meta_whatsapp_mensagens;"); });
  const incoming = async (text: string, phone = "5562999990000", instance = "00000000-0000-0000-0000-000000000001", direction = "entrada") => {
    await db.query("INSERT INTO public.meta_whatsapp_mensagens(instancia_id,telefone,direcao,conteudo) VALUES ($1,$2,$3,$4)", [instance, phone, direction, text]);
    return (await db.query("SELECT cpf,credor,status,origem,evidencia FROM public.higienizacao_contatos_inbox")).rows;
  };
  it("registra declaração clara com CPF e credor UME por sufixo", async () => {
    expect(await incoming("Não conheço essa pessoa", "+55 (62) 99999-0000")).toEqual([{ cpf: "00000000001", credor: "UME", status: "confirmado", origem: "resposta_automatica", evidencia: "Não conheço essa pessoa" }]);
  });
  it("registra ODRES separadamente", async () => {
    expect(await incoming("Número errado", "5562999990001")).toMatchObject([{ cpf: "00000000002", credor: "ODRES CRED", status: "confirmado" }]);
  });
  it("separa vendedores para conferência", async () => {
    expect(await incoming("Sou vendedor e cadastraram meu número para o cliente")).toMatchObject([{ status: "revisar" }]);
  });
  it("separa resposta comercial de loja", async () => {
    expect(await incoming("Casa do Celular agradece seu contato")).toMatchObject([{ status: "revisar" }]);
  });
  it("citar a loja da compra não identifica contato errado", async () => {
    expect(await incoming("Comprei meu aparelho na Casa do Celular")).toEqual([]);
  });
  it("não trata contestação de dívida como declaração de identidade", async () => {
    expect(await incoming("Não sou obrigado a pagar")).toEqual([]);
    expect(await incoming("Não conheço este acordo")).toMatchObject([{ status: "revisar" }]);
  });
  it("exclui parceiros e proprietários sem papel de admin", async () => {
    expect(await incoming("Número errado", undefined, "00000000-0000-0000-0000-000000000003")).toEqual([]);
    expect(await incoming("Número errado", undefined, "00000000-0000-0000-0000-000000000007")).toEqual([]);
  });
  it("ignora saídas, grupos e contatos sem CPF vinculado", async () => {
    expect(await incoming("Número errado", undefined, undefined, "saida")).toEqual([]);
    expect(await incoming("Número errado", "5562999990000@g.us")).toEqual([]);
    expect(await incoming("Número errado", "5562999990011")).toEqual([]);
  });
  it("não duplica nem rebaixa confirmação por suspeita posterior", async () => {
    await incoming("Número errado");
    expect(await incoming("Casa do Celular agradece seu contato")).toMatchObject([{ status: "confirmado", evidencia: "Número errado" }]);
    expect(await incoming("Não sou o cliente")).toHaveLength(1);
  });
  it("preserva marcação manual", async () => {
    await incoming("Número errado");
    await db.exec("UPDATE public.higienizacao_contatos_inbox SET origem='marcacao_manual',evidencia='Marcação humana'");
    expect(await incoming("Não sou o cliente")).toMatchObject([{ origem: "marcacao_manual", evidencia: "Marcação humana" }]);
  });
  it("não deixa falha do histórico impedir chegada da mensagem", async () => {
    await db.exec("ALTER TABLE public.higienizacao_contatos_inbox ADD CONSTRAINT simular_falha CHECK (false)");
    try {
      expect(await incoming("Número errado")).toEqual([]);
      expect((await db.query("SELECT count(*)::int AS n FROM public.meta_whatsapp_mensagens")).rows).toEqual([{ n: 1 }]);
    } finally { await db.exec("ALTER TABLE public.higienizacao_contatos_inbox DROP CONSTRAINT simular_falha"); }
  });
});