import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import { filtrarParcelasPorTeto, tetoManualUme, UME_PROPRIETARIO_ID } from '@/lib/umeTetoEquipe';
const rodrigo='00000000-0000-0000-0000-000000000001', thiago='00000000-0000-0000-0000-000000000002', colaborador='00000000-0000-0000-0000-000000000003';
describe('limite UME isolado por equipe com políticas reais', () => {
 let db:PGlite;
 beforeAll(async()=>{
  db=new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
  GRANT USAGE ON SCHEMA auth TO authenticated;
  CREATE TABLE user_permissions(user_id uuid PRIMARY KEY,equipe_ume text);
  CREATE TABLE meta_inbox_folders(owner_id uuid);
  CREATE FUNCTION is_staff_member(u uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT u IN ('${rodrigo}'::uuid,'${thiago}'::uuid,'${colaborador}'::uuid) $$;
  CREATE FUNCTION has_role(u uuid,r text) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT u='${rodrigo}'::uuid AND r='admin' $$;
  CREATE TABLE ume_teto_parcelas_caixa(caixa text PRIMARY KEY,max_parcelas integer NOT NULL CHECK(max_parcelas BETWEEN 1 AND 18));
  GRANT SELECT,INSERT,UPDATE ON ume_teto_parcelas_caixa TO authenticated;
  ALTER TABLE ume_teto_parcelas_caixa ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "staff le teto" ON ume_teto_parcelas_caixa FOR SELECT TO authenticated USING(true);
  CREATE POLICY "gestor insere teto" ON ume_teto_parcelas_caixa FOR INSERT TO authenticated WITH CHECK(true);
  CREATE POLICY "gestor altera teto" ON ume_teto_parcelas_caixa FOR UPDATE TO authenticated USING(true);
  INSERT INTO user_permissions VALUES('${rodrigo}','padrao'),('${thiago}','amaral'),('${colaborador}','padrao');
  INSERT INTO meta_inbox_folders VALUES('${thiago}');`);
  await db.exec(readFileSync('scripts/ume-teto-equipe.sql','utf8'));
 });
 afterAll(async()=>{await db.close()});
 beforeEach(async()=>{await db.exec(`RESET ROLE; TRUNCATE ume_teto_parcelas_caixa; INSERT INTO ume_teto_parcelas_caixa VALUES('padrao',18),('amaral',18),('global',18); SET ROLE authenticated;`)});
 const entrar=async(id:string)=>{await db.query(`SELECT set_config('test.uid',$1,false)`,[id])};
 const limite=async()=> (await db.query<{config:{equipe:string,max_parcelas:number,pode_editar:boolean}}>('SELECT obter_teto_ume_equipe() config')).rows[0].config;
 it('Thiago salva 10 sem alterar 18 de Rodrigo e colaboradores',async()=>{
  await entrar(thiago); await db.exec("UPDATE ume_teto_parcelas_caixa SET max_parcelas=10 WHERE caixa='amaral'"); expect((await limite()).max_parcelas).toBe(10);
  await entrar(rodrigo); expect((await limite()).max_parcelas).toBe(18);
  await entrar(colaborador); expect((await limite()).max_parcelas).toBe(18);
 });
 it('alteração de Rodrigo não modifica a equipe Thiago',async()=>{
  await entrar(rodrigo); await db.exec("UPDATE ume_teto_parcelas_caixa SET max_parcelas=12 WHERE caixa='padrao'");
  await entrar(thiago); expect((await limite()).max_parcelas).toBe(18);
 });
 it.each([[rodrigo,'amaral'],[thiago,'padrao']])('recusa edição e leitura cruzada por %s',async(id,equipe)=>{
  await entrar(id); expect((await db.query('UPDATE ume_teto_parcelas_caixa SET max_parcelas=10 WHERE caixa=$1 RETURNING caixa',[equipe])).rows).toEqual([]);
  expect((await db.query('SELECT * FROM ume_teto_parcelas_caixa WHERE caixa=$1',[equipe])).rows).toEqual([]);
 });
 it('colaborador lê mas não altera e não pode simular o administrador',async()=>{
  await entrar(colaborador); expect((await limite()).pode_editar).toBe(false);
  expect((await db.query("UPDATE ume_teto_parcelas_caixa SET max_parcelas=10 WHERE caixa='padrao' RETURNING caixa")).rows).toEqual([]);
  expect((await db.query<{ok:boolean}>('SELECT pode_gerir_teto_caixa($1,$2) ok',[rodrigo,'padrao'])).rows[0].ok).toBe(false);
 });
 it('não permite mover sua configuração para outra equipe',async()=>{
  await entrar(thiago); await expect(db.exec("UPDATE ume_teto_parcelas_caixa SET caixa='outra' WHERE caixa='amaral'")).rejects.toThrow(/row-level security/);
 });
 it('global antigo é invisível e não aceita alteração',async()=>{
  await entrar(rodrigo); expect((await db.query("SELECT * FROM ume_teto_parcelas_caixa WHERE caixa='global'")).rows).toEqual([]);
  expect((await db.query("UPDATE ume_teto_parcelas_caixa SET max_parcelas=10 WHERE caixa='global' RETURNING caixa")).rows).toEqual([]);
 });
 it('sem sessão não resolve uma equipe nem consulta configuração',async()=>{
  await entrar(''); expect((await db.query<{e:string|null}>('SELECT ume_equipe_teto() e')).rows[0].e).toBeNull();
  await expect(limite()).rejects.toThrow('Acesso não autorizado');
 });
});
it('calculadoras simultâneas filtram limites próprios sem modificar a tabela base',()=>{
 const opcoes=[1,10,12,18].map(parcelas=>({parcelas,valorParcela:110}));
 expect(filtrarParcelasPorTeto(opcoes,18).map(p=>p.parcelas)).toEqual([1,10,12,18]);
 expect(filtrarParcelasPorTeto(opcoes,10).map(p=>p.parcelas)).toEqual([1,10]);
 expect(filtrarParcelasPorTeto(opcoes,18).map(p=>p.parcelas)).toEqual([1,10,12,18]);
 expect(opcoes).toHaveLength(4);
});


describe('teto manual por usuário', () => {
 it('somente o proprietário usa 12x a 18x; demais atendentes ficam em 10x', () => {
  expect(tetoManualUme(UME_PROPRIETARIO_ID, 18)).toBe(18);
  expect(tetoManualUme(UME_PROPRIETARIO_ID, 12)).toBe(12);
  expect(tetoManualUme('00000000-0000-0000-0000-000000000003', 18)).toBe(10);
  expect(tetoManualUme('00000000-0000-0000-0000-000000000003', 12)).toBe(10);
 });
 it('teto menor da equipe e configuração inválida continuam preservados', () => {
  expect(tetoManualUme(UME_PROPRIETARIO_ID, 8)).toBe(8);
  expect(tetoManualUme('outro-usuario', 8)).toBe(8);
  expect(tetoManualUme(null, 18)).toBe(10);
  expect(tetoManualUme(UME_PROPRIETARIO_ID, 0)).toBe(0);
 });
});
