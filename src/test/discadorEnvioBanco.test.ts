import {beforeAll,afterAll,it,expect} from 'vitest';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
let db:PGlite;const OWNER='ee649720-b8ce-47a2-859e-100a3a9ae6bb',OTHER='11111111-1111-4111-8111-111111111111';
let job:string;
beforeAll(async()=>{
 db=new PGlite();
 await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;CREATE SCHEMA auth;
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT nullif(current_setting('test.uid',true),'')::uuid$$;
 CREATE FUNCTION public.has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$SELECT $1='${OWNER}' AND $2='admin'$$;
 CREATE FUNCTION public.discador_3c_pode_acessar() RETURNS boolean LANGUAGE sql AS $$SELECT true$$;
 CREATE TABLE profiles(id uuid PRIMARY KEY,ativo boolean);INSERT INTO profiles VALUES('${OWNER}',true),('${OTHER}',true);
 CREATE TABLE user_permissions(user_id uuid,abas_permitidas text[],parceiro_meta boolean,equipe_ume text);
 CREATE TABLE telefonia_3c_vinculos(user_id uuid,agente_id integer);INSERT INTO telefonia_3c_vinculos VALUES('${OWNER}',192731),('${OTHER}',7);
 CREATE TABLE discador_3c_config(owner_id uuid PRIMARY KEY);CREATE PUBLICATION supabase_realtime;
 GRANT USAGE ON SCHEMA public,auth TO authenticated;GRANT SELECT ON telefonia_3c_vinculos TO authenticated;`);
 await db.exec(readFileSync('scripts/discador-envio.sql','utf8'));
 await db.exec(readFileSync('scripts/discador-reserva-snapshot.sql','utf8'));
 const r=await db.query<{id:string}>(`INSERT INTO discador_3c_importacoes(owner_id,campanha_id,lista_id) VALUES('${OWNER}',2,3) RETURNING id`);job=r.rows[0].id;
},30000);
afterAll(async()=>{await db.close();});
it('reserva atômica permite somente um processo por lista',async()=>{
 expect((await db.query<{r:boolean}>('SELECT discador_3c_reservar($1) r',[job])).rows[0].r).toBe(true);
 expect((await db.query<{r:boolean}>('SELECT discador_3c_reservar($1) r',[job])).rows[0].r).toBe(false);
});
it('snapshot da reserva usa o cursor e os totais mais recentes',async()=>{
 const r=await db.query<{id:string}>(`INSERT INTO discador_3c_importacoes(owner_id,campanha_id,lista_id) VALUES('${OWNER}',4,5) RETURNING id`);
 const id=r.rows[0].id;
 await db.query(`UPDATE discador_3c_importacoes SET cursor_cpf='70112771459',importados=20,filtrados=3,examinados=100 WHERE id=$1`,[id]);
 const reservado=await db.query<{r:any}>('SELECT discador_3c_reservar_snapshot($1) r',[id]);
 expect(reservado.rows[0].r).toMatchObject({cursor_cpf:'70112771459',importados:20,filtrados:3,examinados:100,estado:'enviando'});
 expect((await db.query<{r:any}>('SELECT discador_3c_reservar_snapshot($1) r',[id])).rows[0].r).toBeNull();
});
it('reserva persistida impede repetir sufixo entre páginas',async()=>{
 const candidatos=[{phone:'5562981234567',identifier:'70112771459',data:{nome:'Cliente',credor:'UME'}}];
 const q=()=>db.query<{r:any}>('SELECT discador_3c_reservar_destinos($1,$2::jsonb) r',[job,JSON.stringify(candidatos)]);
 expect((await q()).rows[0].r).toHaveLength(1);expect((await q()).rows[0].r).toEqual([]);
});
it('não repete lote inconclusivo mesmo após nova tentativa',async()=>{
 await db.query(`UPDATE discador_3c_importacoes SET estado='conferir' WHERE id=$1`,[job]);
 expect((await db.query<{r:boolean}>('SELECT discador_3c_reservar($1) r',[job])).rows[0].r).toBe(false);
});
it('não permite gravação direta ou reserva por usuário autenticado',async()=>{
 await db.exec('SET ROLE authenticated');try{await expect(db.query('SELECT discador_3c_reservar($1)',[job])).rejects.toThrow('permission denied');await expect(db.query(`UPDATE discador_3c_importacoes SET estado='pronto' WHERE id=$1`,[job])).rejects.toThrow('permission denied');}finally{await db.exec('RESET ROLE');}
});
it('chamada só é entregue ao agente vinculado e autorizado',async()=>{
 await db.query(`SELECT discador_3c_atualizar_chamada($1,192731,'c1','70112771459',2,'2026-12-17T16:00:00Z')`,[OWNER]);
 await db.query(`SELECT discador_3c_atualizar_chamada($1,7,'c2','00092727123',2,'2026-12-17T16:01:00Z')`,[OTHER]);
 expect((await db.query('SELECT user_id,chamada_id FROM discador_3c_chamada_atual')).rows).toEqual([{user_id:OWNER,chamada_id:'c1'}]);
});
it('eventos duplicados ou antigos nunca sobrescrevem a chamada atual',async()=>{
 await db.query(`SELECT discador_3c_atualizar_chamada($1,192731,'c1','00092727123',2,'2026-12-17T16:02:00Z')`,[OWNER]);
 await db.query(`SELECT discador_3c_atualizar_chamada($1,192731,'antiga','00092727123',2,'2026-12-17T15:59:00Z')`,[OWNER]);
 expect((await db.query('SELECT cpf,chamada_id FROM discador_3c_chamada_atual')).rows).toEqual([{cpf:'70112771459',chamada_id:'c1'}]);
});
it('outro operador não lê a ficha recebida pelo proprietário',async()=>{
 await db.query(`SELECT set_config('test.uid',$1,false)`,[OTHER]);await db.exec('SET ROLE authenticated');try{expect((await db.query('SELECT * FROM discador_3c_chamada_atual')).rows).toEqual([]);}finally{await db.exec('RESET ROLE');}
});