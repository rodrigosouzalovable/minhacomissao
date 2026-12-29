import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { describe,it,expect } from 'vitest';
const OWNER='ee649720-b8ce-47a2-859e-100a3a9ae6bb';
const CID='11111111-1111-4111-8111-111111111111';
const INST='22222222-2222-4222-8222-222222222222';
const Q='33333333-3333-4333-8333-333333333333';
async function setup(){
 const db=new PGlite();
 await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;CREATE SCHEMA auth;CREATE SCHEMA net;
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT '${OWNER}'::uuid$$;
 CREATE FUNCTION net.http_post(url text,headers jsonb,body jsonb,timeout_milliseconds int) RETURNS bigint LANGUAGE plpgsql AS $$BEGIN RETURN 1;END;$$;
 CREATE FUNCTION phone_suffix8(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$SELECT right(regexp_replace(t,'\\D','','g'),8)$$;
 CREATE TABLE meta_whatsapp_instances(id uuid primary key,user_id uuid);
 CREATE TABLE meta_instance_parceiros(instancia_id uuid,user_id uuid);
 CREATE TABLE meta_inbox_folders(id uuid primary key,owner_id uuid);
 CREATE TABLE meta_whatsapp_contatos(id uuid primary key,user_id uuid,instancia_id uuid,folder_id uuid,origem_aquecimento text,telefone text,cpf text,credor text,atualizado_em timestamptz default now(),nao_lido int default 1);
 CREATE TABLE meta_whatsapp_mensagens(id uuid primary key default gen_random_uuid(),instancia_id uuid,telefone text,direcao text,conteudo text,transcricao text,tipo_conteudo text default 'text',timestamp_msg timestamptz default now(),origem_envio text,template_nome text);
 CREATE TABLE meta_qualificacoes(id uuid primary key,nome text,parent_id uuid,user_id uuid,ativo boolean default true);
 CREATE TABLE meta_contato_qualificacao(contato_id uuid,qualificacao_id uuid,user_id uuid,created_at timestamptz default now(),updated_at timestamptz default now(),primary key(contato_id,qualificacao_id));
 CREATE TABLE acordos(id uuid,cliente_cpf text,empresa text,status text,user_id uuid,termo_meta_contato_id uuid,criado_em timestamptz);
 CREATE TABLE pagamentos(id uuid,acordo_id uuid,status text,data_prevista date);
 INSERT INTO meta_whatsapp_instances VALUES('${INST}','${OWNER}');
 INSERT INTO meta_whatsapp_contatos(id,user_id,instancia_id,telefone) VALUES('${CID}','${OWNER}','${INST}','5562999988888');
 INSERT INTO meta_qualificacoes(id,nome) VALUES('${Q}','Interessado');`);
 await db.exec(readFileSync('scripts/meta-qualificacao-automatica.sql','utf8'));
 await db.exec('UPDATE meta_qualificacao_auto_config SET ativo=true');
 return db;
}
async function mensagem(db:PGlite){await db.exec(`INSERT INTO meta_whatsapp_mensagens(instancia_id,telefone,direcao,conteudo) VALUES('${INST}','5562999988888','entrada','Quero negociar')`)}
async function claim(db:PGlite){await db.exec(`SELECT meta_auto_qualificacao_claim('${CID}',(SELECT token FROM meta_qualificacao_auto_estado WHERE contato_id='${CID}'))`)}
async function apply(db:PGlite,v=1){return (await db.query<{ok:boolean}>(`SELECT meta_auto_qualificacao_aplicar('${CID}',(SELECT lease_id FROM meta_qualificacao_auto_estado WHERE contato_id='${CID}'),${v},ARRAY['${Q}']::uuid[],'Interesse confirmado') AS ok`)).rows[0].ok}
describe('Qualificação automática por mensagem',()=>{
 it('qualifica a conversa uma vez e mantém o não lido',async()=>{const db=await setup();try{await mensagem(db);await claim(db);expect(await apply(db)).toBe(true);expect((await db.query<{n:number}>(`SELECT count(*)::int n FROM meta_contato_qualificacao WHERE origem='automatica'`)).rows[0].n).toBe(1);expect((await db.query<{n:number}>(`SELECT nao_lido n FROM meta_whatsapp_contatos WHERE id='${CID}'`)).rows[0].n).toBe(1);await db.exec(`SELECT meta_auto_qualificacao_liberar('${CID}',(SELECT lease_id FROM meta_qualificacao_auto_estado WHERE contato_id='${CID}'),0)`);expect((await db.query<{n:number}>(`SELECT processada::int n FROM meta_qualificacao_auto_estado WHERE contato_id='${CID}'`)).rows[0].n).toBe(1);}finally{await db.close()}});
 it('nova mensagem impede aplicação de análise antiga',async()=>{const db=await setup();try{await mensagem(db);await claim(db);await mensagem(db);expect(await apply(db,1)).toBe(false);expect(await apply(db,2)).toBe(true);}finally{await db.close()}});
 it('preserva a qualificação manual',async()=>{const db=await setup();try{await db.exec(`INSERT INTO meta_contato_qualificacao(contato_id,qualificacao_id) VALUES('${CID}','${Q}')`);await mensagem(db);await claim(db);expect(await apply(db)).toBe(true);expect((await db.query<{origem:string}>(`SELECT origem FROM meta_contato_qualificacao WHERE contato_id='${CID}'`)).rows[0].origem).toBe('manual');}finally{await db.close()}});
 it('exclui instâncias compartilhadas com parceiros',async()=>{const db=await setup();try{await db.exec(`INSERT INTO meta_instance_parceiros VALUES('${INST}','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')`);await mensagem(db);expect((await db.query<{n:number}>('SELECT count(*)::int n FROM meta_qualificacao_auto_estado')).rows[0].n).toBe(0);}finally{await db.close()}});
 it('pausa impede nova execução',async()=>{const db=await setup();try{await db.exec(`UPDATE meta_qualificacao_auto_config SET pausado=true`);await mensagem(db);expect((await db.query<{n:number}>('SELECT count(*)::int n FROM meta_qualificacao_auto_estado')).rows[0].n).toBe(0);}finally{await db.close()}});
 it('primeira mensagem é capturada mesmo quando contato é criado depois',async()=>{const db=await setup();try{await db.exec(`DELETE FROM meta_whatsapp_contatos WHERE id='${CID}'`);await mensagem(db);await db.exec(`INSERT INTO meta_whatsapp_contatos(id,user_id,instancia_id,telefone) VALUES('${CID}','${OWNER}','${INST}','5562999988888')`);expect((await db.query<{n:number}>('SELECT count(*)::int n FROM meta_qualificacao_auto_estado')).rows[0].n).toBe(1);}finally{await db.close()}});
});
