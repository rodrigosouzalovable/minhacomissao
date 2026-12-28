import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { describe, it, expect } from 'vitest';

describe('Palpites permanentes por solicitação', () => {
  it('preserva o palpite diário, permite vários cliques e não duplica a mesma solicitação', async () => {
    const db = new PGlite();
    try {
      await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
        CREATE TABLE loterias_resultados(modalidade text, concurso integer, dezenas jsonb);
        CREATE TABLE loterias_palpites(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), modalidade text, concurso integer, estrategia text, conferido_em timestamptz, premio numeric,
          CONSTRAINT loterias_palpites_modalidade_concurso_estrategia_key UNIQUE(modalidade,concurso,estrategia));
        INSERT INTO loterias_palpites(modalidade,concurso,estrategia) VALUES('megasena',3100,'principal');`);
      await db.exec(readFileSync('scripts/loterias-palpites-solicitados.sql', 'utf8'));
      await db.exec(`INSERT INTO loterias_palpites(modalidade,concurso,estrategia)
        VALUES('megasena',3100,'principal') ON CONFLICT(modalidade,concurso,estrategia,solicitacao_id) DO NOTHING;
        INSERT INTO loterias_palpites(modalidade,concurso,estrategia,solicitacao_id) VALUES
        ('megasena',3100,'solicitado','11111111-1111-4111-8111-111111111111'),
        ('megasena',3100,'solicitado','22222222-2222-4222-8222-222222222222');`);
      expect((await db.query<{n:number}>('SELECT count(*)::int AS n FROM loterias_palpites')).rows[0].n).toBe(3);
      await expect(db.exec(`INSERT INTO loterias_palpites(modalidade,concurso,estrategia,solicitacao_id)
        VALUES('megasena',3100,'solicitado','11111111-1111-4111-8111-111111111111');`)).rejects.toThrow();
      await expect(db.exec(`INSERT INTO loterias_palpites(modalidade,concurso,estrategia,solicitacao_id)
        VALUES('quina',7197,'solicitado','11111111-1111-4111-8111-111111111111');`)).rejects.toThrow();
      expect((await db.query<{n:number}>('SELECT count(*)::int AS n FROM loterias_palpites')).rows[0].n).toBe(3);
    } finally { await db.close(); }
  });
});