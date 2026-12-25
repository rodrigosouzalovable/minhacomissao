import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const uid = '00000000-0000-0000-0000-000000000001';
const outro = '00000000-0000-0000-0000-000000000002';
const payload = () => ({
  cpf: '12345678900', nome: 'CLIENTE TESTE', telefone: '62999999999', total: 1100, parcelas: 2,
  primeiroVencimento: '2026-01-31', diasAtraso: 500, empresa: 'odres_cred', operadorId: uid,
  renegotiationId: 'reneg-1', payments: [{ number: 1, paymentId: 'pay-1' }, { number: 2, paymentId: 'pay-2' }] as Array<{ number: number; paymentId: string; value?: number; dueDate?: string }>,
  conversaId: null, origem: 'calculadora', solicitanteId: uid,
});

describe('registro local do acordo oficial da calculadora', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth;
      CREATE TYPE public.app_role AS ENUM ('admin','funcionario');
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '${uid}'::uuid $$;
      CREATE FUNCTION public.has_role(uuid, public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.admin', true) = 'yes' $$;
      CREATE FUNCTION public.is_staff_member(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
      CREATE FUNCTION public.percentual_comissao_por_atraso(integer) RETURNS numeric LANGUAGE sql AS $$ SELECT 36::numeric $$;
      CREATE FUNCTION public.cpf_normalize(text) RETURNS text LANGUAGE sql AS $$ SELECT regexp_replace(coalesce($1,''),'\D','','g') $$;
      CREATE TABLE public.profiles(id uuid PRIMARY KEY, ativo boolean DEFAULT true);
      CREATE TABLE public.acordos(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, cliente_nome text, cliente_cpf text, cliente_telefone text,
        valor_total numeric, parcelas integer, valor_parcela numeric, data_primeiro_pagamento date, dias_atraso integer,
        percentual_comissao numeric, comissao_total numeric, observacoes text, empresa text, ume_renegotiation_id text,
        telefone_confirmado_em timestamptz, telefone_confirmado_por uuid, termo_formalizacao_status text, termo_meta_contato_id uuid
      );
      CREATE TABLE public.pagamentos(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), acordo_id uuid, numero_parcela integer, data_prevista date,
        valor_parcela numeric, comissao_parcela numeric, status text, ume_payment_id text, UNIQUE(acordo_id,numero_parcela)
      );
      INSERT INTO public.profiles(id) VALUES ('${uid}'),('${outro}');
    `);
    await db.exec(readFileSync('scripts/ume-acordo-calculadora.sql', 'utf8'));
  });
  afterAll(async () => { await db.close(); });
  beforeEach(async () => {
    await db.exec(`SELECT set_config('test.admin','no',false); DELETE FROM public.pagamentos; DELETE FROM public.acordos;
      DROP TRIGGER IF EXISTS falhar_segunda_parcela ON public.pagamentos; DROP FUNCTION IF EXISTS public.falhar_segunda_parcela();`);
  });
  const registrar = (dados = payload()) => db.query<{ registrar_acordo_ume_api: { acordoId: string; jaExistia: boolean } }>(
    'SELECT public.registrar_acordo_ume_api($1::jsonb)', [JSON.stringify(dados)],
  );

  it('grava acordo, parcelas, comissão e IDs oficiais com fim de mês correto', async () => {
    const r = await registrar();
    expect(r.rows[0].registrar_acordo_ume_api.jaExistia).toBe(false);
    const p = await db.query<{ data_prevista: string; valor_parcela: string; ume_payment_id: string }>("SELECT to_char(data_prevista,'YYYY-MM-DD') AS data_prevista,round(valor_parcela,2)::text AS valor_parcela,ume_payment_id FROM public.pagamentos ORDER BY numero_parcela");
    expect(p.rows).toEqual([
      { data_prevista: '2026-01-31', valor_parcela: '550.00', ume_payment_id: 'pay-1' },
      { data_prevista: '2026-02-28', valor_parcela: '550.00', ume_payment_id: 'pay-2' },
    ]);
    expect((await db.query<{ comissao_total: string }>('SELECT round(comissao_total,2)::text AS comissao_total FROM public.acordos')).rows[0].comissao_total).toBe('396.00');
  });
  it('não inventa confirmação de telefone e preserva confirmação antiga ao retomar', async () => {
    await registrar();
    expect((await db.query('SELECT telefone_confirmado_em,telefone_confirmado_por FROM public.acordos')).rows[0]).toEqual({ telefone_confirmado_em: null, telefone_confirmado_por: null });
    await db.exec(`UPDATE public.acordos SET telefone_confirmado_em='2026-01-01',telefone_confirmado_por='${uid}'`);
    await registrar();
    expect((await db.query<{ telefone_confirmado_por: string }>('SELECT telefone_confirmado_por FROM public.acordos')).rows[0].telefone_confirmado_por).toBe(uid);
  });
  it('administrador pode registrar para outro responsável', async () => {
    await db.exec("SELECT set_config('test.admin','yes',false)");
    await registrar({ ...payload(), operadorId: outro });
    expect((await db.query<{ user_id: string }>('SELECT user_id FROM public.acordos')).rows[0].user_id).toBe(outro);
  });
  it('preserva valores e datas exatos devolvidos pela UME', async () => {
    await registrar({
      ...payload(),
      payments: [
        { number: 1, paymentId: 'pay-1', value: 500, dueDate: '2026-01-30' },
        { number: 2, paymentId: 'pay-2', value: 600, dueDate: '2026-03-01' },
      ],
    });
    const p = await db.query<{ data_prevista: string; valor_parcela: string }>("SELECT to_char(data_prevista,'YYYY-MM-DD') AS data_prevista,round(valor_parcela,2)::text AS valor_parcela FROM public.pagamentos ORDER BY numero_parcela");
    expect(p.rows).toEqual([
      { data_prevista: '2026-01-30', valor_parcela: '500.00' },
      { data_prevista: '2026-03-01', valor_parcela: '600.00' },
    ]);
  });
  it('repetição do identificador oficial reabre o mesmo acordo sem duplicar', async () => {
    const primeiro = await registrar();
    const segundo = await registrar();
    expect(segundo.rows[0].registrar_acordo_ume_api).toEqual({ acordoId: primeiro.rows[0].registrar_acordo_ume_api.acordoId, jaExistia: true });
    expect((await db.query('SELECT id FROM public.acordos')).rows).toHaveLength(1);
    expect((await db.query('SELECT id FROM public.pagamentos')).rows).toHaveLength(2);
  });
  it('não registra quando falta o identificador oficial de uma parcela', async () => {
    const dados = { ...payload(), payments: [{ number: 1, paymentId: 'pay-1' }] };
    await expect(registrar(dados)).rejects.toThrow('identificadores de todas as parcelas');
    expect((await db.query('SELECT id FROM public.acordos')).rows).toHaveLength(0);
  });
  it('funcionário não pode lançar para outro operador', async () => {
    await expect(registrar({ ...payload(), operadorId: outro })).rejects.toThrow('Somente o administrador');
  });
  it('uma falha na segunda parcela desfaz também o acordo', async () => {
    await db.exec(`CREATE FUNCTION public.falhar_segunda_parcela() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.numero_parcela=2 THEN RAISE EXCEPTION 'falha simulada'; END IF; RETURN NEW; END $$;
      CREATE TRIGGER falhar_segunda_parcela BEFORE INSERT ON public.pagamentos FOR EACH ROW EXECUTE FUNCTION public.falhar_segunda_parcela();`);
    await expect(registrar()).rejects.toThrow('falha simulada');
    expect((await db.query('SELECT id FROM public.acordos')).rows).toHaveLength(0);
    expect((await db.query('SELECT id FROM public.pagamentos')).rows).toHaveLength(0);
  });
});
