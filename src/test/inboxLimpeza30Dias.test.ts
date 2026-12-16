import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';

const owner='ee649720-b8ce-47a2-859e-100a3a9ae6bb';
const inst='00000000-0000-0000-0000-000000000001';
const id='00000000-0000-0000-0000-000000000002';
const msg='00000000-0000-0000-0000-000000000003';
const reference='2026-12-16T12:00:00Z';

describe('limpeza real em PostgreSQL: campanhas sem resposta após 30 dias',()=>{
 let db:PGlite;
 beforeAll(async()=>{
  db=new PGlite();
  await db.exec(`
   CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
   CREATE FUNCTION phone_suffix8(text) RETURNS text IMMUTABLE LANGUAGE sql AS $$ SELECT right(regexp_replace($1,'[^0-9]','','g'),8) $$;
   CREATE FUNCTION cpf_normalize(text) RETURNS text IMMUTABLE LANGUAGE sql AS $$ SELECT regexp_replace($1,'[^0-9]','','g') $$;
   CREATE TABLE meta_whatsapp_instances(id uuid PRIMARY KEY,user_id uuid);
   CREATE TABLE meta_whatsapp_contatos(id uuid PRIMARY KEY,instancia_id uuid,telefone text,cpf text,ultima_mensagem_em timestamptz,ultima_msg_entrada_em timestamptz,fixado boolean DEFAULT false,nao_lido integer DEFAULT 0);
   CREATE TABLE meta_whatsapp_mensagens(id uuid PRIMARY KEY,instancia_id uuid,telefone text,direcao text,template_nome text,origem_envio text,timestamp_msg timestamptz);
   CREATE TABLE meta_mensagem_custos(id uuid PRIMARY KEY,mensagem_id uuid REFERENCES meta_whatsapp_mensagens ON DELETE CASCADE,contato_id uuid REFERENCES meta_whatsapp_contatos ON DELETE SET NULL,valor_brl numeric);
   CREATE TABLE acordos(termo_meta_contato_id uuid,cliente_telefone text,cliente_cpf text);
   CREATE TABLE acordos_devedor(termo_meta_contato_id uuid,cliente_telefone text,devedor_cpf text);
   CREATE TABLE retornos(meta_contato_id uuid,cliente_telefone text,cliente_cpf text);
   CREATE TABLE whatsapp_chamadas(contato_id uuid);
   CREATE TABLE meta_recuperacao_log(contato_id uuid);
   CREATE TABLE meta_contato_qualificacao(contato_id uuid);
   CREATE TABLE meta_whatsapp_contato_etiquetas(contato_id uuid);
   CREATE TABLE meta_ia_conversas_estado(contato_id uuid);
   CREATE TABLE clara_conversa_estado(contato_id uuid);
   CREATE TABLE meta_call_permissions(contato_id uuid);
   CREATE TABLE iago_conversa_estado(contato_id uuid);
   CREATE TABLE higienizacao_contatos_inbox(contato_id uuid,mensagem_id uuid);
  `);
  await db.exec(readFileSync('scripts/inbox-meta-limpeza.sql','utf8'));
  await db.exec(readFileSync('scripts/inbox-meta-limpeza-protecao.sql','utf8'));
  await db.exec(readFileSync('scripts/inbox-meta-faxina-7-dias.sql','utf8'));
  await db.exec(readFileSync('scripts/inbox-meta-faxina-protecao.sql','utf8'));
  await db.exec(readFileSync('scripts/inbox-meta-limpeza-criterio.sql','utf8'));
 });
 afterAll(async()=>{await db.close();});
 beforeEach(async()=>{
  await db.exec(`UPDATE meta_inbox_faxina_estado SET cursor_em=null,cursor_id=null,total_removidas=0,concluido=false,simulacao=true,referencia='2026-12-16T12:00:00Z'`);
  await db.exec(`TRUNCATE meta_mensagem_custos,meta_whatsapp_mensagens,meta_whatsapp_contatos,meta_whatsapp_instances,acordos,acordos_devedor,retornos,whatsapp_chamadas,meta_recuperacao_log,meta_contato_qualificacao,meta_whatsapp_contato_etiquetas,meta_ia_conversas_estado,clara_conversa_estado,meta_call_permissions,iago_conversa_estado,higienizacao_contatos_inbox CASCADE;
   UPDATE meta_inbox_limpeza_estado SET cursor_em=null,cursor_id=null,total_removidas=0;
   INSERT INTO meta_whatsapp_instances VALUES('${inst}','${owner}');
   INSERT INTO meta_whatsapp_contatos(id,instancia_id,telefone,cpf,ultima_mensagem_em) VALUES('${id}','${inst}','5562999987654','12345678901','2026-11-16T12:00:00Z');
   INSERT INTO meta_whatsapp_mensagens VALUES('${msg}','${inst}','5562999987654','saida','campanha','campanha','2026-11-16T12:00:00Z');
   UPDATE meta_whatsapp_contatos SET ultima_mensagem_em='2026-11-16T12:00:00Z';
  `);
 });
 const eligible=async()=> {
  const r=(await db.query<{ok:boolean,faxina:boolean}>('SELECT meta_inbox_pode_limpar(c,$1::timestamptz) AS ok, meta_inbox_faxina_pode_limpar(c,$1::timestamptz) faxina FROM meta_whatsapp_contatos c WHERE id=$2',[reference,id])).rows[0];
  return r.ok;
 };
 it('limpa uma campanha aos 30 dias',async()=>{expect(await eligible()).toBe(true);});
 it('preserva aos 29 dias',async()=>{await db.exec("UPDATE meta_whatsapp_contatos SET ultima_mensagem_em='2026-11-17T12:00:00Z'");expect(await eligible()).toBe(false);});
 it('novo envio reinicia o prazo mesmo com marcador desatualizado',async()=>{await db.exec("UPDATE meta_whatsapp_mensagens SET timestamp_msg='2026-12-15T12:00:00Z'");expect(await eligible()).toBe(false);});
 it('resposta antiga no histórico protege mesmo sem marcador',async()=>{await db.exec("UPDATE meta_whatsapp_mensagens SET direcao='entrada'");expect(await eligible()).toBe(false);});
 it('marcador de resposta protege',async()=>{await db.exec("UPDATE meta_whatsapp_contatos SET ultima_msg_entrada_em='2026-11-16T12:00:00Z'");expect(await eligible()).toBe(false);});
 it.each(['fixado=true','nao_lido=1'])('preserva %s',async(condition)=>{await db.exec(`UPDATE meta_whatsapp_contatos SET ${condition}`);expect(await eligible()).toBe(false);});
 it('não limpa parceiros',async()=>{await db.exec("UPDATE meta_whatsapp_instances SET user_id='00000000-0000-0000-0000-000000000099'");expect(await eligible()).toBe(false);});
 it('exige evidência de campanha',async()=>{await db.exec('DELETE FROM meta_whatsapp_mensagens');expect(await eligible()).toBe(false);});
 it.each(['humano','iago'])('preserva atendimento %s',async(origin)=>{await db.query('UPDATE meta_whatsapp_mensagens SET origem_envio=$1',[origin]);expect(await eligible()).toBe(false);});
 it('preserva custos sem vínculo no contato',async()=>{await db.exec(`INSERT INTO meta_mensagem_custos VALUES(gen_random_uuid(),'${msg}',null,0.035)`);expect(await eligible()).toBe(false);});
 it('preserva acordo pelo CPF normalizado',async()=>{await db.exec("INSERT INTO acordos(cliente_cpf) VALUES('123.456.789-01')");expect(await eligible()).toBe(false);});
 it('preserva acordo pelo telefone com formato diferente',async()=>{await db.exec("INSERT INTO acordos_devedor(cliente_telefone) VALUES('(62) 99998-7654')");expect(await eligible()).toBe(false);});
 it.each(['meta_contato_qualificacao','meta_whatsapp_contato_etiquetas','whatsapp_chamadas','meta_recuperacao_log','iago_conversa_estado'])('preserva vínculo em %s',async(table)=>{await db.exec(`INSERT INTO ${table}(contato_id) VALUES('${id}')`);expect(await eligible()).toBe(false);});
 it('preserva evidência de higienização na mensagem',async()=>{await db.exec(`INSERT INTO higienizacao_contatos_inbox(mensagem_id) VALUES('${msg}')`);expect(await eligible()).toBe(false);});
 it('não apaga histórico compartilhado por duas conversas',async()=>{await db.exec(`INSERT INTO meta_whatsapp_contatos(id,instancia_id,telefone,ultima_mensagem_em) VALUES(gen_random_uuid(),'${inst}','62999987654','2026-11-16T12:00:00Z')`);expect(await eligible()).toBe(false);});
 it('nova entrada protege atomicamente antes de a mensagem ser gravada',async()=>{
  await db.exec(`INSERT INTO meta_whatsapp_mensagens VALUES(gen_random_uuid(),'${inst}','62999987654','entrada',null,null,now())`);
  expect((await db.query<{ok:boolean}>(`SELECT ultima_msg_entrada_em IS NOT NULL AND ultima_mensagem_em>now()-interval '1 minute' AS ok FROM meta_whatsapp_contatos`)).rows[0].ok).toBe(true);
  expect(await eligible()).toBe(false);
 });
 it('remove apenas elegíveis; repetição não duplica; custos permanecem',async()=>{
  await db.exec(`INSERT INTO meta_whatsapp_contatos(id,instancia_id,telefone,ultima_mensagem_em) VALUES('00000000-0000-0000-0000-000000000004','${inst}','5562999976543','2026-11-16T12:00:00Z');
   INSERT INTO meta_whatsapp_mensagens VALUES('00000000-0000-0000-0000-000000000005','${inst}','5562999976543','saida','campanha','campanha','2026-11-16T12:00:00Z');
   UPDATE meta_whatsapp_contatos SET ultima_mensagem_em='2026-11-16T12:00:00Z';
   INSERT INTO meta_mensagem_custos VALUES(gen_random_uuid(),'00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000004',0.035);`);
  const run=async()=>(await db.query<{result:{removidas:number}}>('SELECT meta_inbox_limpar_lote(1000) AS result')).rows[0].result;
  expect((await run()).removidas).toBe(1);
  expect((await run()).removidas).toBe(0);
  expect((await db.query<{n:number}>('SELECT count(*)::int AS n FROM meta_whatsapp_contatos')).rows[0].n).toBe(1);
  expect((await db.query<{valor:string}>('SELECT valor_brl AS valor FROM meta_mensagem_custos')).rows[0].valor).toBe('0.035');
 });
 it('não concede execução a usuários comuns',async()=>{
  const r=await db.query<{ok:boolean}>("SELECT has_function_privilege('authenticated','meta_inbox_limpar_lote(integer)','execute') AS ok");
  expect(r.rows[0].ok).toBe(false);
 });
 it('faxina aceita exatamente 7 dias, mas a rotina diária preserva',async()=>{
  await db.exec("UPDATE meta_whatsapp_contatos SET ultima_mensagem_em='2026-12-09T12:00:00Z'; UPDATE meta_whatsapp_mensagens SET timestamp_msg='2026-12-09T12:00:00Z'");
  const r=await db.query<{ok:boolean}>('SELECT meta_inbox_faxina_pode_limpar(c,$1::timestamptz) ok FROM meta_whatsapp_contatos c',[reference]);
  expect(r.rows[0].ok).toBe(true);expect(await eligible()).toBe(false);
 });
 it('faxina preserva menos de 7 dias',async()=>{
  await db.exec("UPDATE meta_whatsapp_contatos SET ultima_mensagem_em='2026-12-09T12:00:01Z'");
  expect((await db.query<{ok:boolean}>('SELECT meta_inbox_faxina_pode_limpar(c,$1::timestamptz) ok FROM meta_whatsapp_contatos c',[reference])).rows[0].ok).toBe(false);
 });
 it('simulação não apaga e não altera o cursor diário',async()=>{
  await db.exec(`UPDATE meta_inbox_limpeza_estado SET cursor_em='2026-01-01',cursor_id='${id}'`);
  const r=(await db.query<{r:{simulacao:boolean,removidas:number}}>('SELECT meta_inbox_faxina_lote(5000) r')).rows[0].r;
  expect(r.simulacao).toBe(true);expect(r.removidas).toBe(1);
  expect((await db.query<{n:number}>('SELECT count(*)::int n FROM meta_whatsapp_contatos')).rows[0].n).toBe(1);
  expect((await db.query<{ok:boolean}>("SELECT cursor_em='2026-01-01'::timestamptz ok FROM meta_inbox_limpeza_estado")).rows[0].ok).toBe(true);
 });
 it('nova resposta protege uma conversa de 8 dias',async()=>{
  await db.exec("UPDATE meta_whatsapp_contatos SET ultima_mensagem_em=now()-interval '8 days'");
  await db.exec(`INSERT INTO meta_whatsapp_mensagens VALUES(gen_random_uuid(),'${inst}','62999987654','entrada',null,null,now())`);
  expect((await db.query<{ok:boolean}>('SELECT ultima_msg_entrada_em IS NOT NULL ok FROM meta_whatsapp_contatos')).rows[0].ok).toBe(true);
 });
 it('faxina efetiva remove só elegíveis e termina sem duplicar',async()=>{
  await db.exec('UPDATE meta_inbox_faxina_estado SET simulacao=false');
  const run=async()=>(await db.query<{r:{removidas:number,concluido:boolean}}>('SELECT meta_inbox_faxina_lote(5000) r')).rows[0].r;
  expect((await run()).removidas).toBe(1);expect((await run()).concluido).toBe(true);expect((await run()).concluido).toBe(true);
 });

 it.each(['acordos','acordos_devedor','retornos'])('faxina preserva histórico financeiro em %s',async(table)=>{
  const field=table==='acordos_devedor'?'devedor_cpf':'cliente_cpf';
  await db.exec(`INSERT INTO ${table}(${field}) VALUES('123.456.789-01')`);
  expect((await db.query<{ok:boolean}>('SELECT meta_inbox_faxina_pode_limpar(c,$1::timestamptz) ok FROM meta_whatsapp_contatos c',[reference])).rows[0].ok).toBe(false);
 });
 it('faxina preserva custos e resposta antiga mesmo sem marcador',async()=>{
  await db.exec(`INSERT INTO meta_mensagem_custos VALUES(gen_random_uuid(),'${msg}',null,0.035)`);
  expect((await db.query<{ok:boolean}>('SELECT meta_inbox_faxina_pode_limpar(c,$1::timestamptz) ok FROM meta_whatsapp_contatos c',[reference])).rows[0].ok).toBe(false);
  await db.exec("DELETE FROM meta_mensagem_custos;UPDATE meta_whatsapp_mensagens SET direcao='entrada'");
  expect((await db.query<{ok:boolean}>('SELECT meta_inbox_faxina_pode_limpar(c,$1::timestamptz) ok FROM meta_whatsapp_contatos c',[reference])).rows[0].ok).toBe(false);
 });

});
