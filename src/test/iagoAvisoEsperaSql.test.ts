import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, it, expect } from 'vitest';
let db:PGlite;
const uid='00000000-0000-0000-0000-000000000001';
const partner='00000000-0000-0000-0000-000000000002';
beforeAll(async()=>{
 db=new PGlite();
 await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;
 CREATE TABLE iago_config(id uuid PRIMARY KEY);
 CREATE TABLE meta_whatsapp_instances(id uuid,user_id uuid,ativo boolean,provider text);
 CREATE TYPE app_role AS ENUM ('admin','funcionario');
 CREATE TABLE user_roles(user_id uuid,role app_role);
 CREATE TABLE user_permissions(user_id uuid,parceiro_meta boolean);
 CREATE TABLE meta_whatsapp_contatos(id uuid PRIMARY KEY,instancia_id uuid,telefone text,cpf text,folder_id uuid,arquivado boolean,nao_lido int,ultima_mensagem_em timestamptz,ultima_msg_entrada_em timestamptz,ultima_msg_saida_em timestamptz);
 CREATE TABLE iago_conversa_estado(contato_id uuid,optout boolean,etapa text,contexto jsonb,aguardando_humano boolean);
 CREATE TABLE meta_destinatario_supressao(telefone_sufixo text);
 CREATE TABLE meta_whatsapp_mensagens(instancia_id uuid,telefone text,direcao text,criado_em timestamptz,conteudo text,transcricao text);
 CREATE TABLE meta_contato_qualificacao(contato_id uuid,qualificacao_id uuid);
 CREATE TABLE meta_qualificacoes(id uuid,nome text);
 INSERT INTO meta_whatsapp_instances VALUES('${uid}','${uid}',true,'meta'),('${partner}','${partner}',true,'meta');
 INSERT INTO user_roles VALUES('${uid}','admin'),('${partner}','admin');
 INSERT INTO user_permissions VALUES('${partner}',true);
 INSERT INTO meta_whatsapp_contatos VALUES('${uid}','${uid}','5562999999999','12345678901',null,false,1,now()-interval '23 hours 30 minutes',now()-interval '23 hours 30 minutes',null),('${partner}','${partner}','5562999999998','12345678902',null,false,1,now()-interval '23 hours 30 minutes',now()-interval '23 hours 30 minutes',null);
 INSERT INTO meta_whatsapp_mensagens VALUES('${uid}','5562999999999','entrada',now()-interval '23 hours 30 minutes','Quero meu boleto',null),('${partner}','5562999999998','entrada',now()-interval '23 hours 30 minutes','Quero meu boleto',null);
 INSERT INTO iago_conversa_estado VALUES('${uid}',false,'aguardando_humano','{"conferencia_humana_pendente":true}',true);`);
 await db.exec(readFileSync('scripts/iago-aviso-espera.sql','utf8'));
});
afterAll(async()=>db.close());
it('inclui aguardando humano da PADRÃO e exclui parceiro',async()=>{
 const r=await db.query<{id:string}>('select id from iago_aviso_espera_elegiveis()');expect(r.rows.map(x=>x.id)).toEqual([uid]);
});
it('seleciona somente a última hora da janela Meta',async()=>{
 for(const intervalo of ['22 hours 59 minutes','24 hours']){
  await db.exec(`UPDATE meta_whatsapp_contatos SET ultima_mensagem_em=now()-interval '${intervalo}',ultima_msg_entrada_em=now()-interval '${intervalo}' WHERE id='${uid}'`);
  expect((await db.query('select id from iago_aviso_espera_elegiveis()')).rows).toHaveLength(0);
 }
 await db.exec(`UPDATE meta_whatsapp_contatos SET ultima_mensagem_em=now()-interval '23 hours',ultima_msg_entrada_em=now()-interval '23 hours' WHERE id='${uid}'`);
 expect((await db.query('select id from iago_aviso_espera_elegiveis()')).rows.map((x:any)=>x.id)).toEqual([uid]);
});
it('não libera acesso a usuários ou visitantes',async()=>{
 const r=await db.query<{ok:boolean}>(`select has_function_privilege('authenticated','iago_aviso_espera_reservar(uuid)','EXECUTE') as ok`);expect(r.rows[0].ok).toBe(false);
});
it('recurso nasce desativado até consentimento explícito',async()=>{
 await db.exec(`INSERT INTO iago_config(id) VALUES('${uid}')`);
 expect((await db.query<{aviso_espera_ativo:boolean}>('select aviso_espera_ativo from iago_config')).rows[0].aviso_espera_ativo).toBe(false);
});
it('cursor avança além da página anterior e supressão não ocupa cota',async()=>{
 expect((await db.query('select * from iago_aviso_espera_elegiveis(null,now()-interval \'23 hours 31 minutes\',$1)',[uid])).rows).toHaveLength(0);
 await db.exec("INSERT INTO meta_destinatario_supressao VALUES('99999999')");
 expect((await db.query('select * from iago_aviso_espera_elegiveis()')).rows).toHaveLength(0);
 await db.exec("DELETE FROM meta_destinatario_supressao WHERE telefone_sufixo='99999999'");
});
it('reserva uma única vez e retira contato dos próximos lotes',async()=>{
 const a=await db.query('select * from iago_aviso_espera_reservar($1)',[uid]);expect(a.rows).toHaveLength(1);
 const b=await db.query('select * from iago_aviso_espera_reservar($1)',[uid]);expect(b.rows).toHaveLength(0);
 expect((await db.query('select * from iago_aviso_espera_elegiveis()')).rows).toHaveLength(0);
 const r=await db.query<{nao_lido:number;aguardando_humano:boolean}>('select c.nao_lido,e.aguardando_humano from meta_whatsapp_contatos c join iago_conversa_estado e on c.id=e.contato_id');expect(r.rows[0]).toEqual({nao_lido:1,aguardando_humano:true});
});
it('resposta recebida antes da reserva impede envio',async()=>{
 await db.exec(`DELETE FROM iago_avisos_espera WHERE contato_id='${uid}';UPDATE meta_whatsapp_contatos SET ultima_msg_saida_em=now() WHERE id='${uid}'`);
 expect((await db.query('select * from iago_aviso_espera_reservar($1)',[uid])).rows).toHaveLength(0);
});
