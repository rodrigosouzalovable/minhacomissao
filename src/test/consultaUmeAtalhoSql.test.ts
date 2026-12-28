import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

let db: PGlite;
beforeEach(async () => {
  db = new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true),'')::uuid $$;
    CREATE FUNCTION public.cpf_normalize(text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT regexp_replace($1,'[^0-9]','','g') $$;
    CREATE TABLE acordos(id uuid PRIMARY KEY,user_id uuid,cliente_cpf text,empresa text,status text,criado_em timestamptz,valor_total numeric);
    GRANT USAGE ON SCHEMA public,auth TO authenticated;
    GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
    GRANT SELECT ON acordos TO authenticated;
    ALTER TABLE acordos ENABLE ROW LEVEL SECURITY;
    CREATE POLICY propria ON acordos FOR SELECT TO authenticated USING(user_id=auth.uid());
    INSERT INTO acordos SELECT ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,
      '10000000-0000-0000-0000-000000000001',CASE WHEN n%2=0 THEN '381.438.873-91' ELSE '38143887391' END,
      'odres_cred',CASE WHEN n=1 THEN 'ativo' ELSE 'quebrado' END,'2026-12-01'::timestamptz + n*interval '1 day',500 FROM generate_series(1,23) n;
    INSERT INTO acordos VALUES ('00000000-0000-0000-0000-000000000099','10000000-0000-0000-0000-000000000002','38143887391','mundo_da_moda','ativo',now(),900);`);
  await db.exec(readFileSync('scripts/consulta-ume-acordos.sql', 'utf8'));
  await db.exec(`SET ROLE authenticated; SET test.uid='10000000-0000-0000-0000-000000000001';`);
});
afterEach(async () => { await db.close(); });
async function consultar(offset = 0, cpf = '38143887391') {
  const result = await db.query<{ pagina: { itens: { id: string; status: string }[]; mais: boolean } }>('SELECT consulta_ume_acordos($1,$2) AS pagina', [cpf, offset]);
  return result.rows[0].pagina;
}
describe('consulta de acordos somente leitura e autorizada', () => {
  it('normaliza CPF, prioriza ativo e pagina todos os acordos próprios', async () => {
    const primeira = await consultar(0, '381.438.873-91');
    expect(primeira.itens).toHaveLength(20); expect(primeira.mais).toBe(true);
    expect(primeira.itens[0].status).toBe('ativo');
    const segunda = await consultar(20);
    expect(segunda.itens).toHaveLength(3); expect(segunda.mais).toBe(false);
    expect(new Set([...primeira.itens, ...segunda.itens].map(a => a.id)).size).toBe(23);
  });
  it('preserva RLS e não inclui o acordo de outro operador', async () => {
    const p = await consultar();
    expect(p.itens.some(a => a.id.endsWith('000000000099'))).toBe(false);
  });
  it('CPF incompleto e sessão ausente não retornam acordos', async () => {
    expect((await consultar(0, '381')).itens).toEqual([]);
    await db.exec(`SET test.uid='';`);
    expect((await consultar()).itens).toEqual([]);
  });
  it('anônimos não executam a consulta', async () => {
    await db.exec('RESET ROLE; SET ROLE anon;');
    await expect(consultar()).rejects.toThrow(/permission denied/);
  });
});