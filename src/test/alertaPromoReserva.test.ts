import { beforeAll, beforeEach, afterAll, it, expect } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT NULL::uuid$$;
    CREATE FUNCTION public.has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$SELECT false$$;`);
  await db.exec(readFileSync('drizzle/migrations/0272_alerta_promo.sql', 'utf8'));
  await db.exec(readFileSync('drizzle/migrations/0346_alerta_promo_automacao_segura.sql', 'utf8'));
}, 30000);
beforeEach(async () => {
  await db.exec(`DELETE FROM alerta_promo_execucoes; DELETE FROM alerta_promo_produtos; UPDATE alerta_promo_config SET ativo=true,max_posts_dia=12,apify_teto_mensal=5 WHERE id=1;`);
});
afterAll(async () => { await db.close(); });
const reserve = async (tipo: string, chave: string, custo = 0) => (await db.query<{ r: any }>('SELECT alerta_promo_reservar($1,$2,$3) r', [tipo, chave, custo])).rows[0].r;
it('não permite ultrapassar cinco dólares nem repetir uma busca reservada', async () => {
  expect((await reserve('buscar','a',4.9)).execucao).toBeTruthy();
  expect(await reserve('buscar','a',0.1)).toEqual({ skipped: 'ja_reservado' });
  expect((await reserve('buscar','b',0.1)).execucao).toBeTruthy();
  expect(await reserve('buscar','c',0.1)).toEqual({ skipped: 'teto_mensal' });
});
it('desligar automação impede reservar busca e postagem', async () => {
  await db.exec('UPDATE alerta_promo_config SET ativo=false WHERE id=1');
  expect(await reserve('buscar','a',0.1)).toEqual({ skipped: 'inativo' });
  expect(await reserve('postar','a')).toEqual({ skipped: 'inativo' });
});
it('reservas limitam a doze postagens e mantêm incertos fora da fila', async () => {
  for (let i=0;i<13;i++) await db.query(`INSERT INTO alerta_promo_produtos(ml_id,titulo,preco,permalink,status) VALUES($1,'Produto',80,'https://www.mercadolivre.com.br/p','aprovado')`, [String(i)]);
  const ids = new Set();
  for (let i=0;i<12;i++) { const r = await reserve('postar',String(i)); ids.add(r.produto.id); }
  expect(ids.size).toBe(12);
  expect(await reserve('postar','0')).toEqual({ skipped: 'ja_reservado' });
  expect(await reserve('postar','13')).toEqual({ skipped: 'limite_diario' });
  expect((await db.query<{ n: number }>(`SELECT count(*)::int n FROM alerta_promo_produtos WHERE status='enviando'`)).rows[0].n).toBe(12);
});
it('somente o serviço autorizado executa reservas', async () => {
  await db.exec('SET ROLE authenticated');
  try { await expect(reserve('buscar','a',0.1)).rejects.toThrow('permission denied'); }
  finally { await db.exec('RESET ROLE'); }
});