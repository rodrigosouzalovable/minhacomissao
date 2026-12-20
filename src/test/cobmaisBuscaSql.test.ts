import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, it, expect } from 'vitest';
let db: PGlite;
beforeAll(async () => {
 db = new PGlite();
 await db.exec(`CREATE FUNCTION cobmais_pode_acessar() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('test.allowed',true),'yes') <> 'no' $$;
 CREATE FUNCTION cpf_normalize(text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT regexp_replace($1,'\\D','','g') $$;
 CREATE TABLE ume_carteira_clientes(cpf text,nome text,carteira text,telefone text,telefones text[]);
 CREATE TABLE ume_carteira_parcelas(cpf text,contrato text,carteira text,valor numeric,vencimento date);
 CREATE TABLE profiles(id uuid,nome text);
 CREATE TABLE acordos(id uuid,user_id uuid,cliente_cpf text,status text,criado_em timestamptz);
 INSERT INTO ume_carteira_clientes VALUES ('02028890681','ANTONIO','217490215','5538998848899',ARRAY['5538998848899']),('12345678901','CLIENTE UME','201845262','5562999998888',ARRAY['5562999998888']);
 INSERT INTO ume_carteira_parcelas VALUES ('12345678901','C1','201845262',150,current_date-5);
 INSERT INTO acordos VALUES ('00000000-0000-0000-0000-000000000001',NULL,'020.288.906-81','ativo',now());`);
 await db.exec(readFileSync('scripts/cobmais-clientes-sem-parcelas.sql','utf8'));
});
afterAll(async()=>db.close());
async function search(args: string) {
 const r=await db.query<{r:any}>(`SELECT cobmais_pesquisar(${args}) AS r`); return r.rows[0].r;
}
it('CPF sem parcelas aparece com credor e sem valores presumidos',async()=>{
 const r=await search("p_cpf := '020.288.906-81'");
 expect(r.total_clientes).toBe(1); expect(r.total_contratos).toBe(0);
 expect(r.itens[0]).toMatchObject({cpf:'02028890681',credor:'ODRES CRED',sem_parcelas_lote:true,total:null,atraso:null,acordo:true});
});
it('nome e telefone encontram cadastro sem parcelas',async()=>{
 expect((await search("p_nome := 'ANTONIO'")).itens).toHaveLength(1);
 expect((await search("p_telefone := '(38) 99884-8899'")).itens).toHaveLength(1);
});
it('credor e contrato não são ignorados no cadastro sem parcelas',async()=>{
 expect((await search("p_cpf := '02028890681', p_credor := 'ume'")).itens).toHaveLength(0);
 expect((await search("p_cpf := '02028890681', p_credor := 'odres'")).itens).toHaveLength(1);
 expect((await search("p_cpf := '02028890681', p_contrato := 'C1'")).itens).toHaveLength(0);
});
it('faixa de atraso não presume atraso zero para cadastro sem parcelas',async()=>{
 expect((await search("p_cpf := '02028890681', p_atraso_de := 0")).itens).toHaveLength(0);
 expect((await search("p_cpf := '02028890681', p_atraso_ate := 10")).itens).toHaveLength(0);
});
it('contrato atual mantém quantidade, atraso e valores',async()=>{
 const r=await search("p_cpf := '12345678901', p_credor := 'ume', p_atraso_de := 1");
 expect(r.total_contratos).toBe(1); expect(r.itens[0]).toMatchObject({contrato:'C1',sem_parcelas_lote:false,parcelas:1,total:150,atraso:5});
});
it('filtro acordo é respeitado sem parcelas',async()=>{
 expect((await search("p_cpf := '02028890681', p_acordo := 'nao'")).itens).toHaveLength(0);
 expect((await search("p_cpf := '02028890681', p_acordo := 'sim'")).itens).toHaveLength(1);
});
it('nega usuário sem acesso à aba',async()=>{
 await db.exec("SELECT set_config('test.allowed','no',false)");
 await expect(search("p_cpf := '02028890681'")).rejects.toThrow('Sem permissão');
});
