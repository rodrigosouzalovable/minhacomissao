import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, beforeEach, afterAll, it, expect } from 'vitest';
const aid='00000000-0000-0000-0000-000000000001';
const uid='00000000-0000-0000-0000-000000000002';
let db:PGlite;
const oficial=()=>({renegotiationId:'123',customerId:'9',status:'DUE',payments:[
  {number:1,paymentId:'41',amount:125.18,dueDate:'2026-12-23'},
  {number:2,paymentId:'42',amount:125.19,dueDate:'2027-01-23'},
]});
beforeAll(async()=>{
  db=new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TYPE app_role AS ENUM('admin','funcionario');
    CREATE FUNCTION has_role(uuid,app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.admin',true)='yes' $$;
    CREATE FUNCTION cpf_normalize(text) RETURNS text LANGUAGE sql AS $$ SELECT regexp_replace($1,'[^0-9]','','g') $$;
    CREATE TABLE acordos(id uuid PRIMARY KEY,user_id uuid,status text,empresa text,cliente_cpf text,valor_total numeric,parcelas integer,data_primeiro_pagamento date,ume_renegotiation_id text,observacoes text);
    CREATE TABLE pagamentos(id uuid DEFAULT gen_random_uuid(),acordo_id uuid,numero_parcela integer,valor_parcela numeric,data_prevista date,status text,data_paga date,ume_payment_id text);
    CREATE TABLE ume_carteira_clientes(cpf text,borrower_id text,carteira text);
    CREATE TABLE ume_acordo_api_log(user_id uuid,cpf text,borrower_id text,ambiente text,acao text,parcelas integer,primeiro_vencimento date,desconto numeric,juros numeric,installment_ids text[],sucesso boolean,resposta jsonb);`);
  await db.exec(readFileSync('drizzle/migrations/0345_ume_v3_vinculo_quebra_confirmados.sql','utf8'));
});
afterAll(async()=>{await db.close();});
beforeEach(async()=>{
  await db.exec(`SELECT set_config('test.admin','yes',false); DELETE FROM pagamentos; DELETE FROM acordos; DELETE FROM ume_acordo_api_log; DELETE FROM ume_carteira_clientes;
    INSERT INTO acordos VALUES('${aid}','${uid}','ativo','odres_cred','001.522.125-31',250.37,2,'2026-12-23',null,null);
    INSERT INTO pagamentos(acordo_id,numero_parcela,valor_parcela,data_prevista,status,data_paga) VALUES('${aid}',1,125.18,'2026-12-23','pago','2026-12-22'),('${aid}',2,125.19,'2027-01-23','pendente',null);
    INSERT INTO ume_carteira_clientes VALUES('00152212531','9','217490215');`);
});
const aplicar=(r:any=oficial(),quebra=false)=>db.query('SELECT ume_aplicar_resposta_oficial($1,$2,$3,$4::jsonb,$5)',[aid,uid,'9',JSON.stringify(r),quebra]);
it('vincula IDs sem alterar dinheiro, datas ou pagamentos',async()=>{
  const antes=(await db.query('SELECT valor_parcela,data_prevista,status,data_paga FROM pagamentos ORDER BY numero_parcela')).rows;
  await aplicar();
  expect((await db.query('SELECT valor_parcela,data_prevista,status,data_paga FROM pagamentos ORDER BY numero_parcela')).rows).toEqual(antes);
  expect((await db.query('SELECT ume_payment_id FROM pagamentos ORDER BY numero_parcela')).rows).toEqual([{ume_payment_id:'41'},{ume_payment_id:'42'}]);
});
it('quebra somente após status oficial DEFAULTED e preserva baixas',async()=>{
  await aplicar(); await expect(aplicar(oficial(),true)).rejects.toThrow('não comprovada');
  const antes=(await db.query('SELECT * FROM pagamentos')).rows;
  await aplicar({...oficial(),status:'DEFAULTED'},true);
  expect((await db.query('SELECT status FROM acordos')).rows).toEqual([{status:'quebrado'}]);
  expect((await db.query('SELECT * FROM pagamentos')).rows).toEqual(antes);
  expect((await db.query("SELECT acao FROM ume_acordo_api_log WHERE acao='quebrar_oficial'")).rows).toHaveLength(1);
});
it('recusa funcionário',async()=>{await db.exec("SELECT set_config('test.admin','no',false)");await expect(aplicar()).rejects.toThrow('administradores');});
it('não expõe gravação oficial a usuários autenticados',async()=>{
  const r=await db.query<{allowed:boolean}>("SELECT has_function_privilege('authenticated','ume_aplicar_resposta_oficial(uuid,uuid,text,jsonb,boolean)','EXECUTE') AS allowed");
  expect(r.rows[0].allowed).toBe(false);
});
it('recusa outro credor',async()=>{await db.exec("UPDATE ume_carteira_clientes SET carteira='201845262'");await expect(aplicar()).rejects.toThrow('não comprovado');});
it('divergência de vencimento não grava qualquer ID',async()=>{
  const r=oficial();r.payments[1].dueDate='2027-01-24';await expect(aplicar(r)).rejects.toThrow('diverge');
  expect((await db.query('SELECT ume_renegotiation_id FROM acordos')).rows).toEqual([{ume_renegotiation_id:null}]);
});
it('recusa vínculo já usado em outro acordo',async()=>{await db.exec("INSERT INTO acordos(id,ume_renegotiation_id) VALUES(gen_random_uuid(),'123')");await expect(aplicar()).rejects.toThrow('outro acordo');});