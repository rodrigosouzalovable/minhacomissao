import {describe,it,expect,beforeAll,afterAll} from 'vitest';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {permiteAcaoPreparacao,campanhasSeguras} from '../../supabase/functions/discador-3c/regras';
const OWNER='ee649720-b8ce-47a2-859e-100a3a9ae6bb';
let db:PGlite;
beforeAll(async()=>{
 db=new PGlite();
 await db.exec(`create role authenticated; create role anon; create role service_role; create schema auth;
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
 create function public.has_role(uuid,text) returns boolean language sql stable as $$ select coalesce(current_setting('test.role',true),'funcionario')=$2 $$;
 create function public.cobmais_pode_acessar() returns boolean language sql stable as $$ select coalesce(current_setting('test.cobmais',true),'true')='true' $$;
 create table public.profiles(id uuid primary key);
 create table public.user_permissions(user_id uuid,parceiro_meta boolean,equipe_ume text);
 create table public.ume_carteira_clientes(cpf text primary key,nome text,carteira text,telefone text,telefones text[]);
 create table public.meta_destinatario_supressao(telefone_sufixo text,categoria text);
 insert into profiles values('${OWNER}');
 insert into user_permissions values('${OWNER}',false,'padrao');
 select set_config('test.uid','${OWNER}',false); select set_config('test.role','admin',false);`);
 await db.exec(readFileSync('drizzle/migrations/0331_preparar_discador_cobmais.sql','utf8'));
 await db.exec(readFileSync('drizzle/migrations/0332_discador_config_politicas_cache.sql','utf8'));
 await db.exec(readFileSync('scripts/discador-config-server.sql','utf8'));
 await db.exec(`insert into ume_carteira_clientes values
 ('00000000001','Liberado','201845262','5562981112222',ARRAY['62981112222','6281112222']),
 ('00000000002','Sem WhatsApp','217490215','62983334444',null),
 ('00000000003','Bloqueado','201845262','62985556666',null),
 ('00000000004','Incompleto','217490215','123',null),
 ('00000000005','Telefone proibido','217490215','62989990000',null),
 ('01694121720','CPF proibido','201845262','62989990000',null);
 insert into meta_destinatario_supressao values('83334444','sem_whatsapp'),('85556666','nao_cliente');`);
},30000);
afterAll(async()=>{await db.close();});
async function pagina(cursor='',limite=50){const r=await db.query<{r:any}>('select discador_3c_carteira($1,$2) r',[cursor,limite]);return r.rows[0].r;}
describe('Preparação do Discador',()=>{
 it('nunca autoriza importar listas ou ligar na preparação',()=>{expect(permiteAcaoPreparacao('enviar')).toBe(false);expect(permiteAcaoPreparacao('iniciar')).toBe(false);expect(permiteAcaoPreparacao('carteira')).toBe(true);});
 it('catálogo não expõe dados privados da campanha',()=>expect(campanhasSeguras([{id:1,name:'Teste',paused:false,token:'privado'}])).toEqual([{id:1,nome:'Teste',pausada:false}]));
 it('não interpreta catálogo inválido como ausência de campanhas',()=>expect(()=>campanhasSeguras(null)).toThrow());
 it('preserva UME/Odres e exclui bloqueios, CPF e telefone proibidos',async()=>{const p=await pagina();expect(p.itens.map((i:any)=>i.cpf)).toEqual(['00000000001','00000000002']);expect(p.total_base).toBe(6);});
 it('deduplica sufixo e mantém telefone sem WhatsApp para telefonia',async()=>{const p=await pagina();expect(p.itens[0].telefones).toHaveLength(1);expect(p.itens[1].telefones).toEqual(['62983334444']);});
 it('página vazia avança o cursor sem truncar a carteira',async()=>{const p=await pagina('00000000002',2);expect(p.itens).toEqual([]);expect(p.proximo).toBe('00000000004');expect(p.fim).toBe(false);});
 it('valida o tamanho máximo de página',async()=>{await expect(pagina('',101)).rejects.toThrow('Página inválida');});
 it('banco recusa ativação mesmo pelo administrador',async()=>{await expect(db.exec(`insert into discador_3c_config values('${OWNER}',1,'Teste',true,now())`)).rejects.toThrow();});
 it('administrador autenticado não grava campanha sem validação do servidor',async()=>{
  await db.exec('set role authenticated');
  try {
   await expect(db.exec(`insert into discador_3c_config values('${OWNER}',999,'Não verificada',false,now())`)).rejects.toThrow('permission denied');
   await expect(db.exec(`update discador_3c_config set campanha_id=999 where owner_id='${OWNER}'`)).rejects.toThrow('permission denied');
   expect((await db.query('select * from discador_3c_config')).rows).toEqual([]);
  } finally {await db.exec('reset role');}
 });
 it('servidor mantém permissão de salvar a campanha verificada',async()=>{
  const r=await db.query<{permitido:boolean}>(`select has_table_privilege('service_role','public.discador_3c_config','INSERT,UPDATE') permitido`);
  expect(r.rows[0].permitido).toBe(true);
 });
 it('parceiro e Amaral não consultam carteira',async()=>{
  const u='11111111-1111-4111-8111-111111111111';
  await db.exec(`insert into user_permissions values('${u}',false,'amaral'); select set_config('test.uid','${u}',false);select set_config('test.role','funcionario',false);`);
  await expect(pagina()).rejects.toThrow('Sem permissão');
  await db.exec(`update user_permissions set equipe_ume='padrao',parceiro_meta=true where user_id='${u}'`);
  await expect(pagina()).rejects.toThrow('Sem permissão');
  await db.exec(`select set_config('test.uid','${OWNER}',false);select set_config('test.role','admin',false);`);
 });
 it('autorização CobMais continua obrigatória para o proprietário',async()=>{await db.exec(`select set_config('test.cobmais','false',false)`);await expect(pagina()).rejects.toThrow('Sem permissão');await db.exec(`select set_config('test.cobmais','true',false)`);});
});
