create or replace function public.cobmais_blacklist_status(p_sufixos text[])
returns table(telefone_sufixo text, categoria text, motivo text)
language sql stable security definer set search_path = public as $$
  select s.telefone_sufixo, s.categoria, s.motivo from meta_destinatario_supressao s
  where public.cobmais_pode_acessar() and s.telefone_sufixo = any(p_sufixos);
$$;

create or replace function public.cobmais_blacklist_telefone(p_telefone text, p_cpf text, p_credor text, p_nome text, p_bloquear boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_suf text := right(regexp_replace(coalesce(p_telefone,''), '\D', '', 'g'), 8);
begin
  if not public.cobmais_pode_acessar() then raise exception 'sem permissão'; end if;
  if length(v_suf) <> 8 then raise exception 'telefone inválido'; end if;
  if p_bloquear then
    insert into meta_destinatario_supressao(telefone_sufixo, telefone, motivo, categoria, origem_user_id, contato_nome, credor, origem_texto)
    values (v_suf, regexp_replace(p_telefone, '\D', '', 'g'), 'Marcado manualmente no COBMAIS', 'blacklist', auth.uid(), p_nome, p_credor, 'CPF ' || coalesce(p_cpf,''))
    on conflict (telefone_sufixo) do update set categoria = 'blacklist', motivo = excluded.motivo, origem_user_id = excluded.origem_user_id,
      origem_texto = excluded.origem_texto, atualizado_em = now();
  else
    delete from meta_destinatario_supressao where telefone_sufixo = v_suf and motivo = 'Marcado manualmente no COBMAIS';
  end if;
end $$;

revoke execute on function public.cobmais_blacklist_status(text[]) from public, anon;
revoke execute on function public.cobmais_blacklist_telefone(text,text,text,text,boolean) from public, anon;
grant execute on function public.cobmais_blacklist_status(text[]) to authenticated;
grant execute on function public.cobmais_blacklist_telefone(text,text,text,text,boolean) to authenticated;