import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

describe('dias de atraso: somente administrador', () => {
  let db: PGlite;
  const id = '00000000-0000-0000-0000-000000000001';
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated;
      CREATE SCHEMA auth;
      CREATE TYPE public.app_role AS ENUM ('admin', 'funcionario');
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '${id}'::uuid $$;
      CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.role', true), 'authenticated') $$;
      CREATE FUNCTION public.has_role(uuid, public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.admin', true) = 'yes' $$;
      CREATE FUNCTION public.novo_acordo_dados_sftp(text) RETURNS jsonb LANGUAGE sql AS $$ SELECT CASE WHEN $1 = '11111111111' THEN '{"encontrado":true,"dias_atraso":470}'::jsonb ELSE '{"encontrado":false}'::jsonb END $$;
      CREATE FUNCTION public.percentual_comissao_por_atraso(integer) RETURNS numeric LANGUAGE sql AS $$ SELECT 36::numeric $$;
      CREATE TABLE public.acordos(id uuid PRIMARY KEY, user_id uuid, cliente_cpf text, dias_atraso integer, percentual_comissao numeric, comissao_total numeric, empresa text DEFAULT 'mundo_da_moda');
      CREATE TABLE public.pagamentos(acordo_id uuid, valor_parcela numeric, comissao_parcela numeric);
    `);
    await db.exec(readFileSync('drizzle/migrations/0303_dias_atraso_somente_admin.sql', 'utf8'));
    await db.exec(readFileSync('drizzle/migrations/0304_novo_mundo_lancamento_sem_trava_atraso.sql', 'utf8'));
  });
  afterAll(async () => { await db.close(); });
  beforeEach(async () => {
    await db.exec(`SELECT set_config('test.admin','yes',false), set_config('test.role','authenticated',false); DELETE FROM public.pagamentos; DELETE FROM public.acordos;
      INSERT INTO public.acordos(id,user_id,cliente_cpf,dias_atraso,percentual_comissao,comissao_total) VALUES ('${id}','${id}','11111111111',470,36,36);
      INSERT INTO public.pagamentos VALUES ('${id}',100,36);
      SELECT set_config('test.admin','no',false);`);
  });
  it('funcionário não pode trocar o atraso detectado no lançamento', async () => {
    await expect(db.exec("INSERT INTO public.acordos(cliente_cpf,dias_atraso) VALUES ('11111111111',999)" )).rejects.toThrow('detectado na carteira');
  });
  it('funcionário pode lançar com o atraso detectado', async () => {
    await db.exec("INSERT INTO public.acordos(id,cliente_cpf,dias_atraso) VALUES (gen_random_uuid(),'11111111111',470)");
    expect((await db.query('SELECT * FROM public.acordos')).rows).toHaveLength(2);
  });
  it('funcionário não pode alterar o atraso de acordo salvo por atualização direta', async () => {
    await expect(db.exec(`UPDATE public.acordos SET dias_atraso=999 WHERE id='${id}'`)).rejects.toThrow('Somente o administrador');
  });
  it('funcionário não pode alterar atraso pelo antigo comando de edição', async () => {
    await expect(db.query('SELECT public.editar_dias_atraso_acordo_proprio($1,999)', [id])).rejects.toThrow('Somente o administrador');
  });
  it('outros campos continuam editáveis sem mudar o atraso', async () => {
    await db.exec(`UPDATE public.acordos SET cliente_cpf='22222222222' WHERE id='${id}'`);
    expect((await db.query<{dias_atraso:number}>('SELECT dias_atraso FROM public.acordos')).rows[0].dias_atraso).toBe(470);
  });
  it('administrador pode corrigir o atraso e recalcular comissões', async () => {
    await db.exec("SELECT set_config('test.admin','yes',false)");
    await db.query('SELECT public.editar_dias_atraso_acordo_proprio($1,500)', [id]);
    expect((await db.query<{dias_atraso:number}>('SELECT dias_atraso FROM public.acordos')).rows[0].dias_atraso).toBe(500);
  });
  it('administrador pode lançar um atraso corrigido', async () => {
    await db.exec("SELECT set_config('test.admin','yes',false); INSERT INTO public.acordos(id,cliente_cpf,dias_atraso) VALUES (gen_random_uuid(),'11111111111',500)");
    expect((await db.query('SELECT * FROM public.acordos WHERE dias_atraso=500')).rows).toHaveLength(1);
  });
  it('funcionário lança Novo Mundo sem atraso localizado no SFTP', async () => {
    await db.exec("INSERT INTO public.acordos(id,cliente_cpf,dias_atraso,empresa) VALUES (gen_random_uuid(),'71315714159',1278,'ume_novo_mundo')");
    expect((await db.query('SELECT dias_atraso FROM public.acordos WHERE cliente_cpf=$1', ['71315714159'])).rows).toEqual([{dias_atraso:1278}]);
  });
  it('Novo Mundo não exige que o atraso informado coincida com o SFTP', async () => {
    await db.exec("INSERT INTO public.acordos(id,cliente_cpf,dias_atraso,empresa) VALUES (gen_random_uuid(),'11111111111',999,'ume_novo_mundo')");
    expect((await db.query("SELECT dias_atraso FROM public.acordos WHERE empresa='ume_novo_mundo'")).rows).toEqual([{dias_atraso:999}]);
  });
  it('Odres mantém o atraso detectado obrigatório', async () => {
    await expect(db.exec("INSERT INTO public.acordos(id,cliente_cpf,dias_atraso,empresa) VALUES (gen_random_uuid(),'11111111111',999,'odres_cred')")).rejects.toThrow('detectado na carteira');
  });
  it('a exceção de lançamento não permite alterar atraso de Novo Mundo já salvo', async () => {
    await db.exec("INSERT INTO public.acordos(id,cliente_cpf,dias_atraso,empresa) VALUES ('00000000-0000-0000-0000-000000000002','71315714159',1278,'ume_novo_mundo')");
    await expect(db.exec("UPDATE public.acordos SET dias_atraso=1 WHERE id='00000000-0000-0000-0000-000000000002'")).rejects.toThrow('Somente o administrador');
  });
  it('rotinas automáticas preservam o acesso de serviço', async () => {
    await db.exec(`SELECT set_config('test.role','service_role',false); UPDATE public.acordos SET dias_atraso=600 WHERE id='${id}'`);
    expect((await db.query<{dias_atraso:number}>('SELECT dias_atraso FROM public.acordos')).rows[0].dias_atraso).toBe(600);
  });
});
