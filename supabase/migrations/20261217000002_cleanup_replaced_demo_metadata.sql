create function public.cleanup_replaced_demo_metadata()
returns table (deleted_seasons integer, deleted_creation_receipts integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  season_count integer;
  receipt_count integer;
  player_count integer;
begin
  if not private.is_admin() then
    raise exception 'admin_required' using errcode = '42501';
  end if;

  select count(*)::integer into player_count from public.players;
  if exists (select 1 from public.matches)
    or player_count <> 25
    or exists (
      select 1 from public.players
      where id not between 'b0000000-0000-4000-8000-000000000001'::uuid
        and 'b0000000-0000-4000-8000-000000000025'::uuid
    )
  then
    raise exception 'cleanup_state_mismatch' using errcode = 'P0001';
  end if;

  delete from private.creation_receipts
  where entity = 'match' and id = 'f92ecdef-ec86-476a-8565-46fe77b7f535'::uuid;
  get diagnostics receipt_count = row_count;

  delete from public.seasons s
  where s.year in (2025, 2026)
    and s.name = 'Mùa giải ' || s.year::text
    and not exists (select 1 from public.matches m where m.season_id = s.id);
  get diagnostics season_count = row_count;

  return query select season_count, receipt_count;
end
$$;
revoke all on function public.cleanup_replaced_demo_metadata() from public, anon, authenticated, service_role;
grant execute on function public.cleanup_replaced_demo_metadata() to authenticated;
