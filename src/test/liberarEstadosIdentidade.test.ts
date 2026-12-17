import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const sql = readFileSync('drizzle/migrations/0329_liberar_estados_identidade_cpf_telefone.sql', 'utf8');
const contato = '00000000-0000-0000-0000-000000000101';
const tag = '00000000-0000-0000-0000-000000000201';

describe('liberação das esperas antigas de CPF+telefone', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE TABLE public.iago_conversa_estado(id uuid, contato_id uuid, etapa text, aguardando_humano boolean, contexto jsonb);
      CREATE TABLE public.meta_whatsapp_etiquetas(id uuid, nome text);
      CREATE TABLE public.meta_whatsapp_contato_etiquetas(contato_id uuid, etiqueta_id uuid);
      INSERT INTO public.meta_whatsapp_etiquetas VALUES ('${tag}', 'Aguardando Humano');
    `);
  });
  afterAll(async () => { await db.close(); });
  beforeEach(async () => {
    await db.exec('DELETE FROM public.meta_whatsapp_contato_etiquetas; DELETE FROM public.iago_conversa_estado;');
  });
  const inserir = async (etapa: string, motivo: string) => {
    await db.query(`INSERT INTO public.iago_conversa_estado VALUES (
      gen_random_uuid(), $1, $2, true,
      jsonb_build_object('ultimo_motivo', $3::text, 'conferencia_humana_pendente', true, 'transferencia_humana_definitiva', true)
    )`, [contato, etapa, motivo]);
    await db.query('INSERT INTO public.meta_whatsapp_contato_etiquetas VALUES ($1, $2)', [contato, tag]);
    await db.exec(sql);
  };
  it('libera a espera causada somente pela divergência de identidade', async () => {
    await inserir('identidade_nao_confirmada', 'cadastro precisa de conferência: identidade_nao_confirmada');
    const r = await db.query<{ etapa: string; aguardando_humano: boolean; contexto: Record<string, unknown> }>('SELECT * FROM public.iago_conversa_estado');
    expect(r.rows[0].etapa).toBe('conversando');
    expect(r.rows[0].aguardando_humano).toBe(false);
    expect(r.rows[0].contexto.conferencia_humana_pendente).toBe(false);
    expect(r.rows[0].contexto.transferencia_humana_definitiva).toBe(false);
    expect((await db.query('SELECT * FROM public.meta_whatsapp_contato_etiquetas')).rows).toHaveLength(0);
  });
  it('preserva uma espera humana com outro motivo', async () => {
    await inserir('aguardando_humano', 'Cliente pediu atendimento humano');
    const r = await db.query<{ etapa: string; aguardando_humano: boolean }>('SELECT * FROM public.iago_conversa_estado');
    expect(r.rows[0]).toMatchObject({ etapa: 'aguardando_humano', aguardando_humano: true });
    expect((await db.query('SELECT * FROM public.meta_whatsapp_contato_etiquetas')).rows).toHaveLength(1);
  });
  it('não libera etapa de identidade com motivo diferente ou ausente', async () => {
    await inserir('identidade_nao_confirmada', 'conferência manual solicitada pelo operador');
    const r = await db.query<{ etapa: string; aguardando_humano: boolean }>('SELECT * FROM public.iago_conversa_estado');
    expect(r.rows[0]).toMatchObject({ etapa: 'identidade_nao_confirmada', aguardando_humano: true });
    expect((await db.query('SELECT * FROM public.meta_whatsapp_contato_etiquetas')).rows).toHaveLength(1);
  });
});
