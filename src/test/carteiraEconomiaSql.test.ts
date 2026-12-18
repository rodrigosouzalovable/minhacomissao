import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
const dono = 'ee649720-b8ce-47a2-859e-100a3a9ae6bb';
const parceiro = '00000000-0000-0000-0000-000000000002';
describe('seleção econômica SQL da carteira', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE FUNCTION cpf_normalize(text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT $1 $$;
      CREATE FUNCTION phone_suffix8(text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT right($1,8) $$;
      CREATE TABLE envio_meta_job(id uuid PRIMARY KEY,user_id uuid,created_at timestamptz);
      CREATE TABLE envio_meta_job_item(job_id uuid,telefone text,status text,processado_em timestamptz);
      CREATE TABLE meta_whatsapp_mensagens(telefone text,direcao text,timestamp_msg timestamptz);
      CREATE TABLE acordos(cliente_cpf text,status text);
      CREATE TABLE ume_carteira_parcelas(cpf text,valor numeric,vencimento date);
      CREATE TABLE ume_carteira_clientes(cpf text,nome text,telefone text,carteira text,primeiro_lote date);
      CREATE TABLE ume_score_propensao(cpf text,score numeric);
      CREATE TABLE meta_destinatario_supressao(telefone_sufixo text);`);
    await db.exec(`CREATE TABLE economia_cortes(suf text PRIMARY KEY);
      CREATE FUNCTION economia_meta_filtrar(text[]) RETURNS jsonb LANGUAGE sql AS $$
        SELECT jsonb_build_object('respiro','[]'::jsonb,'inativos',coalesce(jsonb_agg(suf),'[]'::jsonb))
        FROM economia_cortes WHERE suf = ANY($1) $$;`);
    await db.exec(readFileSync('scripts/carteira-economia.sql','utf8'));
  });
  afterAll(async()=>{await db.close()});
  beforeEach(async()=>{await db.exec(`RESET ROLE; TRUNCATE economia_cortes,envio_meta_job,envio_meta_job_item,meta_whatsapp_mensagens,acordos,ume_carteira_parcelas,ume_carteira_clientes,ume_score_propensao,meta_destinatario_supressao;
    INSERT INTO ume_carteira_clientes VALUES ('1','Alta','5562999991111','201845262',current_date-60),('2','Baixa','5562999992222','201845262',current_date-60),('3','Odres','5562999993333','217490215',current_date-60);
    INSERT INTO ume_carteira_parcelas SELECT cpf,500,date_trunc('month',now())::date-1 FROM ume_carteira_clientes;
    INSERT INTO ume_score_propensao VALUES ('1',7),('2',1);`)});
  const cpfs=async()=> (await db.query<{r:Array<{cpf:string}>}>('SELECT carteira_sftp_candidatos_json(1,1,1500,6000) r')).rows[0].r.map(x=>x.cpf);
  const envios=async(owner:string,qtd:number,tel='5562999991111')=>{
    await db.query(`INSERT INTO envio_meta_job VALUES ($1,$2,now()-interval '10 days')`,[owner,owner]);
    await db.query(`INSERT INTO envio_meta_job_item SELECT $1,$2,'enviado',now()-interval '10 days' FROM generate_series(1,$3::int)`,[owner,tel,qtd]);
  };
  it('seleciona alta propensão UME e preserva Odres com atraso antigo',async()=>{expect((await cpfs()).sort()).toEqual(['1','3'])});
  it('inclui baixa propensão se houver vencimento atrasado do mês',async()=>{
    await db.exec(`INSERT INTO ume_carteira_parcelas VALUES ('2',100,date_trunc('month',now())::date)`);
    expect(await cpfs()).toContain('2');
  });
  it('não inclui baixa propensão apenas porque vence hoje ou no futuro',async()=>{
    await db.exec(`INSERT INTO ume_carteira_parcelas VALUES ('2',100,current_date)`);
    expect(await cpfs()).not.toContain('2');
  });
  it('3 envios próprios sem resposta excluem UME',async()=>{await envios(dono,3);expect(await cpfs()).not.toContain('1')});
  it('2 envios não excluem UME',async()=>{await envios(dono,2);expect(await cpfs()).toContain('1')});
  it('resposta do cliente preserva elegibilidade',async()=>{
    await envios(dono,3);await db.exec(`INSERT INTO meta_whatsapp_mensagens VALUES ('5562999991111','entrada',now()-interval '2 days')`);
    expect(await cpfs()).toContain('1');
  });
  it('3 envios de parceiro não ativam o novo corte próprio da UME',async()=>{await envios(parceiro,3);expect(await cpfs()).toContain('1')});
  it('Odres mantém corte em 4, não 3',async()=>{
    await envios(dono,3,'5562999993333');expect(await cpfs()).toContain('3');
    await db.exec(`INSERT INTO envio_meta_job_item SELECT id,'5562999993333','enviado',now()-interval '10 days' FROM envio_meta_job`);
    expect(await cpfs()).not.toContain('3');
  });
  it('acordo ativo e supressão continuam excluídos',async()=>{
    await db.exec(`INSERT INTO acordos VALUES ('1','ativo');INSERT INTO meta_destinatario_supressao VALUES ('99993333')`);
    expect(await cpfs()).toEqual([]);
  });
  it('repõe Odres cortados pela economia antes de fechar 2.000 vagas', async()=>{
    await db.exec(`INSERT INTO ume_carteira_clientes
      SELECT 'o'||n,'Cliente','55629'||lpad(n::text,8,'0'),'217490215',current_date-60
      FROM generate_series(1,3675) n;
      INSERT INTO ume_carteira_parcelas SELECT cpf,600,date_trunc('month',now())::date-1
      FROM ume_carteira_clientes WHERE cpf LIKE 'o%';
      INSERT INTO economia_cortes SELECT right(telefone,8) FROM ume_carteira_clientes
      WHERE cpf LIKE 'o%' AND substring(cpf from 2)::int <= 1675;`);
    const r=(await db.query<{r:Array<{cpf:string,credor:string,telefone:string}>}>(
      'SELECT carteira_sftp_candidatos_json(7,5,0,2000) r')).rows[0].r;
    expect(r).toHaveLength(2000);
    expect(r.every(x=>x.credor==='odres_cred')).toBe(true);
    expect(r.filter(x=>x.cpf.startsWith('o')).every(x=>Number(x.cpf.slice(1))>1675)).toBe(true);
    const complemento=(await db.query<{r:unknown[]}>('SELECT carteira_sftp_candidatos_json(7,5,0,1675) r')).rows[0].r;
    expect(complemento).toHaveLength(1675);
  });
  it('não altera seleção UME quando a economia exclui seu telefone', async()=>{
    await db.exec(`INSERT INTO economia_cortes VALUES ('99991111')`);
    expect(await cpfs()).toContain('1');
  });
  it('usuário comum não pode executar seleção privada',async()=>{
    await db.exec('SET ROLE authenticated');await expect(cpfs()).rejects.toThrow(/permission denied/);
  });
});
