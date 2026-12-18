import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, it, expect } from 'vitest';
let db: PGlite;
const uid = '00000000-0000-0000-0000-000000000001';
const other = '00000000-0000-0000-0000-000000000002';
beforeAll(async () => {
 db = new PGlite();
 await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role; CREATE SCHEMA auth;
 CREATE TYPE app_role AS ENUM ('admin');
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT '${uid}'::uuid $$;
 CREATE FUNCTION has_role(uuid,app_role) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT current_setting('test.admin',true)='yes' $$;
 CREATE FUNCTION can_access_meta_inbox_default(uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT current_setting('test.default',true)='yes' $$;
 CREATE TABLE meta_inbox_folders(id uuid,owner_id uuid);
 CREATE TABLE meta_inbox_folder_members(folder_id uuid,user_id uuid);
 CREATE TABLE meta_whatsapp_contatos(id int,folder_id uuid);
 ALTER TABLE meta_whatsapp_contatos ENABLE ROW LEVEL SECURITY;
 GRANT SELECT ON meta_whatsapp_contatos TO authenticated;
 CREATE POLICY meta_contatos_folder_member_select ON meta_whatsapp_contatos FOR SELECT TO authenticated USING (false);
 CREATE POLICY meta_contatos_folder_restrict ON meta_whatsapp_contatos AS RESTRICTIVE TO authenticated USING (false);
 INSERT INTO meta_inbox_folders VALUES ('${uid}','${uid}'),('${other}','${other}');
 INSERT INTO meta_whatsapp_contatos VALUES (1,NULL),(2,'${uid}'),(3,'${other}');`);
 await db.exec(readFileSync('scripts/inbox-meta-acesso-cache.sql','utf8'));
});
afterAll(async () => db.close());
async function visible(admin: boolean, def: boolean) {
 await db.exec(`RESET ROLE; SELECT set_config('test.admin','${admin?'yes':'no'}',false),set_config('test.default','${def?'yes':'no'}',false); SET ROLE authenticated;`);
 const r = await db.query<{id:number}>('SELECT id FROM meta_whatsapp_contatos ORDER BY id');
 await db.exec('RESET ROLE');
 return r.rows.map(r=>r.id);
}
it('mantém caixas do dono sem liberar PADRÃO ou caixas de terceiros', async()=>expect(await visible(false,false)).toEqual([2]));
it('PADRÃO só aparece quando autorizado', async()=>expect(await visible(false,true)).toEqual([1,2]));
it('administrador continua vendo todas as caixas', async()=>expect(await visible(true,false)).toEqual([1,2,3]));
it('membro pode ler a caixa concedida', async()=>{
 await db.exec(`INSERT INTO meta_inbox_folder_members VALUES ('${other}','${uid}')`);
 expect(await visible(false,false)).toEqual([2,3]);
});
