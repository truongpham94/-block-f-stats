create function public.replace_demo_dataset_with_roster(roster jsonb)
returns table (deleted_matches integer, deleted_players integer, inserted_players integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  match_count integer;
  player_count integer;
  demo_match_count integer;
  demo_player_count integer;
  roster_count integer;
begin
  if not private.is_admin() then
    raise exception 'admin_required' using errcode = '42501';
  end if;

  if jsonb_typeof(roster) is distinct from 'array' or jsonb_array_length(roster) <> 25 then
    raise exception 'invalid_roster' using errcode = '22023';
  end if;

  select count(*)::integer into match_count from public.matches;
  select count(*)::integer into player_count from public.players;
  select count(*)::integer into demo_match_count
  from public.matches
  where id between 'd1000000-0000-4000-8000-000000000001'::uuid
    and 'd1000000-0000-4000-8000-000000000052'::uuid;
  select count(*)::integer into demo_player_count
  from public.players
  where id between 'd0000000-0000-4000-8000-000000000001'::uuid
    and 'd0000000-0000-4000-8000-000000000030'::uuid;

  select count(*)::integer into roster_count
  from jsonb_to_recordset(roster) as candidate(
    id uuid, slug text, name text, jersey_number integer,
    position public.player_position, avatar_path text
  );

  if match_count <> 52 or demo_match_count <> 52 or player_count <> 30
    or demo_player_count <> 30 or roster_count <> 25
    or exists (
      select 1 from jsonb_to_recordset(roster) as candidate(
        id uuid, slug text, name text, jersey_number integer,
        position public.player_position, avatar_path text
      )
      where id is null or slug is null or name is null or position is null or avatar_path is null
        or not exists (select 1 from storage.objects where bucket_id = 'avatars' and name = candidate.avatar_path)
    )
    or (select count(distinct id) from jsonb_to_recordset(roster) as candidate(
      id uuid, slug text, name text, jersey_number integer,
      position public.player_position, avatar_path text
    )) <> 25
    or (select count(distinct slug) from jsonb_to_recordset(roster) as candidate(
      id uuid, slug text, name text, jersey_number integer,
      position public.player_position, avatar_path text
    )) <> 25
  then
    raise exception 'demo_dataset_mismatch' using errcode = 'P0001';
  end if;

  delete from public.matches
  where id between 'd1000000-0000-4000-8000-000000000001'::uuid
    and 'd1000000-0000-4000-8000-000000000052'::uuid;

  delete from private.creation_receipts
  where (entity = 'match' and id between 'd1000000-0000-4000-8000-000000000001'::uuid
    and 'd1000000-0000-4000-8000-000000000052'::uuid)
    or (entity = 'player' and id between 'd0000000-0000-4000-8000-000000000001'::uuid
    and 'd0000000-0000-4000-8000-000000000030'::uuid);

  delete from public.players
  where id between 'd0000000-0000-4000-8000-000000000001'::uuid
    and 'd0000000-0000-4000-8000-000000000030'::uuid;

  insert into public.players (id, slug, name, jersey_number, position, avatar_path, is_active)
  select candidate.id, candidate.slug, candidate.name, candidate.jersey_number,
    candidate.position, candidate.avatar_path, true
  from jsonb_to_recordset(roster) as candidate(
    id uuid, slug text, name text, jersey_number integer,
    position public.player_position, avatar_path text
  );

  return query select match_count, player_count, roster_count;
end
$$;
revoke all on function public.replace_demo_dataset_with_roster(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.replace_demo_dataset_with_roster(jsonb) to authenticated;
