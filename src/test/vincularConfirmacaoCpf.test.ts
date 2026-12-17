import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

describe('confirmação vinculada ao CPF verificado', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`CREATE TABLE public.meta_whatsapp_contatos(
      id uuid, cpf text, cpf_confirmado_em timestamptz, cpf_confirmado_origem text
    )`);
  });
  afterAll(async () => { await db.close(); });
  it('preserva a evidência antiga sem transferi-la quando o CPF da conversa muda', async () => {
    await db.exec(`INSERT INTO public.meta_whatsapp_contatos VALUES
      (gen_random_uuid(), '10552595381', '2026-12-16T19:32:00Z', 'carteira_sftp'),
      (gen_random_uuid(), '82508445304', NULL, NULL)`);
    await db.exec(readFileSync('drizzle/migrations/0330_vincular_confirmacao_ao_cpf_verificado.sql', 'utf8'));
    await db.exec("UPDATE public.meta_whatsapp_contatos SET cpf='82508445304' WHERE cpf_confirmado_em IS NOT NULL");
    const r = await db.query<{ cpf: string; cpf_confirmado_cpf: string | null; cpf_confirmado_origem: string | null }>(
      'SELECT * FROM public.meta_whatsapp_contatos ORDER BY cpf_confirmado_em NULLS LAST',
    );
    expect(r.rows[0]).toMatchObject({ cpf: '82508445304', cpf_confirmado_cpf: '10552595381', cpf_confirmado_origem: 'carteira_sftp' });
    expect(r.rows[1].cpf_confirmado_cpf).toBeNull();
  });
});
