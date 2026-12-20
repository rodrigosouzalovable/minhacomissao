import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, beforeEach, afterAll, it, expect } from 'vitest';

const aid = '00000000-0000-0000-0000-000000000001';
const uid = '00000000-0000-0000-0000-000000000002';
let db: PGlite;
const response = () => ({ id: 360849, borrowerId: 'cliente-1', payments: [1,2].map(n => ({ id: 2305220+n, order: n, renegotiationId: 360849, value: 150.935, dueDate: n===1?'2026-12-20':'2027-01-20' })) });
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA auth;
    CREATE TYPE public.app_role AS ENUM ('admin','funcionario');
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '${uid}'::uuid $$;
    CREATE FUNCTION public.has_role(uuid,public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.admin',true)='yes' $$;
    CREATE FUNCTION public.cpf_normalize(text) RETURNS text LANGUAGE sql AS $$ SELECT regexp_replace($1,'[^0-9]','','g') $$;
    CREATE TABLE acordos(id uuid PRIMARY KEY,user_id uuid,status text,empresa text,cliente_cpf text,cliente_nome text,valor_total numeric,parcelas integer,criado_em timestamptz,ume_renegotiation_id text);
    CREATE TABLE pagamentos(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),acordo_id uuid,numero_parcela integer,valor_parcela numeric,data_prevista date,status text,data_paga date,ume_payment_id text);
    CREATE TABLE ume_carteira_clientes(cpf text,borrower_id text,carteira text);
    CREATE TABLE ume_acordo_api_log(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,cpf text,borrower_id text,ambiente text,acao text,sucesso boolean,resposta jsonb,criado_em timestamptz DEFAULT now());`);
  await db.exec(readFileSync('scripts/ume-vincular-legado.sql','utf8'));
});
afterAll(async () => { await db.close(); });
beforeEach(async () => {
  await db.exec(`SELECT set_config('test.admin','yes',false); DELETE FROM pagamentos; DELETE FROM acordos; DELETE FROM ume_acordo_api_log; DELETE FROM ume_carteira_clientes;
    INSERT INTO acordos VALUES('${aid}','${uid}','ativo','odres_cred','001.522.125-31','CLIENTE',301.87,2,'2026-12-10 22:22:03Z',null);
    INSERT INTO pagamentos(acordo_id,numero_parcela,valor_parcela,data_prevista,status,data_paga) VALUES('${aid}',1,150.93,'2026-12-20','pago','2026-12-11'),('${aid}',2,150.94,'2027-01-20','pendente',null);
    INSERT INTO ume_carteira_clientes VALUES('00152212531','cliente-1','217490215');`);
  await db.query(`INSERT INTO ume_acordo_api_log(user_id,cpf,borrower_id,ambiente,acao,sucesso,resposta,criado_em) VALUES('${uid}','00152212531','cliente-1','prd','efetivar',true,$1::jsonb,'2026-12-10 22:21:58Z')`,[JSON.stringify(response())]);
});
const bind = (confirmar=false, id='360849') => db.query<{ vincular_acordo_ume_legado: { confirmado: boolean; parcelas: number } }>('SELECT vincular_acordo_ume_legado($1::uuid,$2,$3)',[aid,id,confirmar]);
it('confere sem gravar nem emitir cobranças',async () => {
  expect((await bind()).rows[0].vincular_acordo_ume_legado).toMatchObject({ confirmado:false, parcelas:2 });
  expect((await db.query('SELECT ume_renegotiation_id FROM acordos')).rows).toEqual([{ ume_renegotiation_id:null }]);
});
it('salva IDs exatos e preserva valores, vencimentos e baixa da primeira parcela',async () => {
  const antes=(await db.query('SELECT numero_parcela,valor_parcela,data_prevista,status,data_paga FROM pagamentos ORDER BY numero_parcela')).rows;
  await bind(true); await bind(true);
  expect((await db.query('SELECT numero_parcela,valor_parcela,data_prevista,status,data_paga FROM pagamentos ORDER BY numero_parcela')).rows).toEqual(antes);
  expect((await db.query('SELECT ume_payment_id FROM pagamentos ORDER BY numero_parcela')).rows).toEqual([{ume_payment_id:'2305221'},{ume_payment_id:'2305222'}]);
  expect((await db.query("SELECT id FROM ume_acordo_api_log WHERE acao='vincular'")).rows).toHaveLength(1);
});
it('recusa funcionário mesmo com acesso à tela',async () => { await db.exec("SELECT set_config('test.admin','no',false)"); await expect(bind(true)).rejects.toThrow('Apenas administradores'); });
it('recusa ID digitado sem comprovante oficial',async () => { await expect(bind(true,'999')).rejects.toThrow('Não há resposta oficial'); });
it('recusa evidência de outra conta',async () => { await db.exec("UPDATE ume_carteira_clientes SET carteira='201887125'"); await expect(bind(true)).rejects.toThrow('não comprova'); });
it('recusa vencimento divergente sem gravar o vínculo',async () => { await db.exec("UPDATE pagamentos SET data_prevista='2027-01-21' WHERE numero_parcela=2"); await expect(bind(true)).rejects.toThrow('diverge'); expect((await db.query('SELECT ume_renegotiation_id FROM acordos')).rows[0]).toEqual({ume_renegotiation_id:null}); });
it('recusa IDs genéricos sem associação explícita da parcela',async () => { const r=response(); delete (r.payments[0] as any).renegotiationId; await db.query("UPDATE ume_acordo_api_log SET resposta=$1::jsonb",[JSON.stringify(r)]); await expect(bind(true)).rejects.toThrow('sem vínculo oficial'); });
it('recusa IDs repetidos',async () => { const r=response(); r.payments[1].id=r.payments[0].id; await db.query("UPDATE ume_acordo_api_log SET resposta=$1::jsonb",[JSON.stringify(r)]); await expect(bind(true)).rejects.toThrow('repetidos'); });
it('recusa renegociação já associada a outro acordo',async () => { await db.exec(`INSERT INTO acordos(id,ume_renegotiation_id) VALUES(gen_random_uuid(),'360849')`); await expect(bind(true)).rejects.toThrow('outro acordo'); });
it('recusa total divergente',async () => { await db.exec('UPDATE acordos SET valor_total=300'); await expect(bind(true)).rejects.toThrow('total do acordo'); });
it('aceita o formato novo somente com paymentId',async () => { const r={renegotiationId:'360849',customerId:'cliente-1',payments:response().payments.map(p=>({paymentId:String(p.id),number:p.order,value:p.value,dueDate:p.dueDate}))}; await db.query("UPDATE ume_acordo_api_log SET resposta=$1::jsonb",[JSON.stringify(r)]); await bind(true); });