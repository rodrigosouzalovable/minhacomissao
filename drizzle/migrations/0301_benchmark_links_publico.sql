create table public.benchmark_links (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default encode(gen_random_bytes(18),'hex'),
  titulo text not null default 'Benchmark UME e ODRES CRED',
  ativo boolean not null default true,
  criado_por uuid default auth.uid(),
  criado_em timestamptz not null default now(),
  ultimo_acesso timestamptz,
  acessos integer not null default 0
);
alter table public.benchmark_links enable row level security;
create policy "admin gerencia benchmark" on public.benchmark_links for all to authenticated
  using ((select public.has_role((select auth.uid()),'admin')))
  with check ((select public.has_role((select auth.uid()),'admin')));

create or replace function public.benchmark_publico(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if p_token is null or not exists (select 1 from benchmark_links where token=p_token and ativo) then
    raise exception 'link_invalido';
  end if;
  update benchmark_links set ultimo_acesso=now(), acessos=acessos+1 where token=p_token;
  with a as (
    select id, case empresa when 'mundo_da_moda' then 'UME' else 'ODRES' end credor,
      date_trunc('month', criado_em at time zone 'America/Sao_Paulo')::date mes,
      coalesce(valor_total,0) valor, coalesce(parcelas,1) parcelas
    from acordos where empresa in ('mundo_da_moda','odres_cred')
  ), p as (
    select a.credor, date_trunc('month', pg.data_paga)::date mes, pg.acordo_id, coalesce(pg.valor_parcela,0) v
    from pagamentos pg join a on a.id=pg.acordo_id
    where pg.data_paga is not null and pg.status ilike 'pag%'
  ), j as (
    select case when coalesce(credor,'')||nome_campanha ~* '(ume|mundo_da_moda|enriquec)' and nome_campanha !~* 'odres' then 'UME'
                when coalesce(credor,'')||nome_campanha ~* 'odres' then 'ODRES' end credor,
      date_trunc('month', coalesce(iniciado_em, created_at) at time zone 'America/Sao_Paulo')::date mes,
      coalesce(total,0) total, coalesce(enviados,0) enviados
    from envio_meta_job where coalesce(iniciado_em, created_at) >= '2026-05-01'
  ), resp as (
    select date_trunc('month', timestamp_msg at time zone 'America/Sao_Paulo')::date mes, count(distinct contato_id) n
    from meta_whatsapp_mensagens where direcao='entrada' and timestamp_msg >= '2026-05-01' group by 1
  )
  select jsonb_build_object(
    'atualizado_em', now(),
    'por_credor', (select jsonb_agg(x) from (
       select c.credor,
        (select min(mes) from a where a.credor=c.credor) inicio,
        (select count(*) from a where a.credor=c.credor) acordos,
        (select sum(valor) from a where a.credor=c.credor) negociado,
        (select count(*) from a where a.credor=c.credor and parcelas<=1) a_vista,
        (select count(distinct acordo_id) from p where p.credor=c.credor) acordos_com_pagamento,
        (select count(*) from p where p.credor=c.credor) parcelas_pagas,
        (select coalesce(sum(v),0) from p where p.credor=c.credor) recebido,
        (select coalesce(sum(total),0) from j where j.credor=c.credor) acionamentos,
        (select coalesce(sum(enviados),0) from j where j.credor=c.credor) entregues
       from (values ('UME'),('ODRES')) c(credor)) x),
    'mensal', (select jsonb_agg(m order by m.mes, m.credor) from (
       select coalesce(x.mes,y.mes) mes, coalesce(x.credor,y.credor) credor,
         coalesce(x.acordos,0) acordos, coalesce(x.negociado,0) negociado, coalesce(y.recebido,0) recebido
       from (select mes, credor, count(*) acordos, sum(valor) negociado from a group by 1,2) x
       full join (select mes, credor, sum(v) recebido from p group by 1,2) y on x.mes=y.mes and x.credor=y.credor) m),
    'envios_mensal', (select jsonb_agg(e order by e.mes) from (
       select j.mes, sum(j.total) acionamentos, sum(j.enviados) entregues,
         coalesce(max(resp.n),0) responderam
       from j left join resp on resp.mes=j.mes where j.credor is not null group by j.mes) e)
  ) into r;
  return r;
end $$;
revoke all on function public.benchmark_publico(text) from public;
grant execute on function public.benchmark_publico(text) to anon, authenticated;