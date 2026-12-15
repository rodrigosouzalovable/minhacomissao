import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resumoCpcaAmaral } from '../../supabase/functions/relatorio-acionamentos-sync/amaral-cpca';

describe('CPC-A Amaral', () => {
  let db: PGlite;
  const operador = '00000000-0000-0000-0000-000000000001';
  const contato = '00000000-0000-0000-0000-000000000002';
  const instancia = '00000000-0000-0000-0000-000000000003';
  const thiago = 'a3e72fe9-5522-42ce-a0ce-fc1113a45f20';
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
      CREATE TABLE public.user_permissions(user_id uuid PRIMARY KEY, equipe_ume text, parceiro_meta boolean);
      CREATE TABLE public.meta_whatsapp_instances(id uuid PRIMARY KEY, user_id uuid);
      CREATE TABLE public.meta_whatsapp_contatos(id uuid PRIMARY KEY, instancia_id uuid, folder_id uuid);
      CREATE TABLE public.meta_instance_parceiros(instancia_id uuid,user_id uuid);
      CREATE TABLE public.meta_contato_qualificacao(contato_id uuid,qualificacao_id uuid,user_id uuid,created_at timestamptz DEFAULT now(),UNIQUE(contato_id,qualificacao_id));
      CREATE FUNCTION public.can_view_meta_contato_folder(uuid,uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.visible',true),'no')='yes' $$;`);
    await db.exec(readFileSync('drizzle/migrations/0305_amaral_marcar_acordo_inbox.sql', 'utf8'));
    await db.exec(readFileSync('drizzle/migrations/0306_amaral_acordo_instancias_vinculadas.sql', 'utf8'));
  });
  afterAll(async () => { await db.close(); });
  beforeEach(async () => {
    await db.exec(`DELETE FROM meta_contato_qualificacao; DELETE FROM meta_instance_parceiros; DELETE FROM meta_whatsapp_contatos; DELETE FROM meta_whatsapp_instances; DELETE FROM user_permissions;
      INSERT INTO user_permissions VALUES ('${operador}','amaral',false);
      INSERT INTO meta_whatsapp_instances VALUES ('${instancia}','${thiago}');
      INSERT INTO meta_whatsapp_contatos VALUES ('${contato}','${instancia}',null);
      SELECT set_config('test.uid','${operador}',false),set_config('test.visible','yes',false);`);
  });
  const marcar = (valor = true) => db.query('SELECT amaral_marcar_acordo($1,$2)', [contato, valor]);
  it('registra o operador e não duplica ou muda a data ao marcar novamente', async () => {
    await marcar();
    const primeira = (await db.query<{ user_id: string }>('SELECT * FROM meta_contato_qualificacao')).rows;
    await marcar();
    expect((await db.query('SELECT * FROM meta_contato_qualificacao')).rows).toEqual(primeira);
    expect(primeira[0].user_id).toBe(operador);
  });
  it('permite desfazer sem afetar outras qualificações', async () => {
    await marcar();
    await db.exec(`INSERT INTO meta_contato_qualificacao VALUES ('${contato}','${instancia}','${operador}',now())`);
    await marcar(false);
    expect((await db.query('SELECT qualificacao_id FROM meta_contato_qualificacao')).rows).toEqual([{ qualificacao_id: instancia }]);
  });
  it('nega outro funcionário mesmo se for parceiro Meta de outra equipe', async () => {
    await db.exec("UPDATE user_permissions SET equipe_ume='padrao',parceiro_meta=true");
    await expect(marcar()).rejects.toThrow('Somente a equipe');
  });
  it('nega anônimo', async () => {
    await db.exec("SELECT set_config('test.uid','',false)");
    await expect(marcar()).rejects.toThrow('Somente a equipe');
  });
  it('nega conversa de outra operação', async () => {
    await db.exec(`UPDATE meta_whatsapp_instances SET user_id='${operador}'`);
    await expect(marcar()).rejects.toThrow('Conversa não autorizada');
  });
  it('inclui instância vinculada ao Thiago', async () => {
    await db.exec(`UPDATE meta_whatsapp_instances SET user_id='${operador}'; INSERT INTO meta_instance_parceiros VALUES ('${instancia}','${thiago}')`);
    await marcar();
    expect((await db.query('SELECT * FROM meta_contato_qualificacao')).rows).toHaveLength(1);
  });
  it('nega conversa sem permissão da caixa', async () => {
    await db.exec("SELECT set_config('test.visible','no',false)");
    await expect(marcar()).rejects.toThrow('Conversa não autorizada');
  });
  it('dono Thiago também pode marcar', async () => {
    await db.exec(`INSERT INTO user_permissions VALUES ('${thiago}','padrao',true); SELECT set_config('test.uid','${thiago}',false)`);
    await marcar();
    expect((await db.query('SELECT user_id FROM meta_contato_qualificacao')).rows).toEqual([{ user_id: thiago }]);
  });
  it('conta acordos por conversa e por hora de Brasília', () => {
    expect(resumoCpcaAmaral([
      { contato_id: 'a', created_at: '2026-12-15T11:59:00Z' },
      { contato_id: 'a', created_at: '2026-12-15T12:01:00Z' },
      { contato_id: 'b', created_at: '2026-12-15T12:00:00Z' },
      { contato_id: 'c', created_at: '2026-12-15T22:00:00Z' },
    ])).toEqual({ total: 3, porHora: { '8h-9h': 1, '9h-10h': 1, '19h-20h': 1 } });
  });
  it('sem marcações, CPC-A é zero', () => {
    expect(resumoCpcaAmaral([])).toEqual({ total: 0, porHora: {} });
  });
});