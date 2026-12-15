create function private.is_stat(value jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(value) = 'number' and value::text ~ '^(0|[1-9][0-9]{0,9})$'
      then value::text::bigint <= 2147483647
    else false
  end
$$;
revoke all on function private.is_stat(jsonb) from public, anon, authenticated, service_role;

create function private.reserve_creation(entity_name text, entity_id uuid, payload jsonb)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  request_hash bytea := sha256(convert_to(payload::text, 'UTF8'));
begin
  insert into private.creation_receipts (entity, id, author_id, payload_hash)
  values (entity_name, entity_id, actor, request_hash)
  on conflict on constraint creation_receipts_pkey do nothing;

  if found then
    return true;
  end if;

  if exists (
    select 1 from private.creation_receipts
    where entity = entity_name and id = entity_id and author_id = actor and payload_hash = request_hash
  ) then
    return false;
  end if;

  raise exception 'stale_%', entity_name using errcode = 'P0001';
end
$$;
revoke all on function private.reserve_creation(text, uuid, jsonb) from public, anon, authenticated, service_role;

create function public.save_player(payload jsonb, expected_version integer default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  player_id uuid;
  current_version integer;
  player_name text;
  player_slug text;
  player_number integer;
  player_position public.player_position;
  player_avatar text;
  player_active boolean;
begin
  if not private.is_admin() then
    raise exception 'admin_required' using errcode = '42501';
  end if;

  if jsonb_typeof(payload) is distinct from 'object'
    or jsonb_typeof(payload->'id') is distinct from 'string'
    or jsonb_typeof(payload->'name') is distinct from 'string'
    or jsonb_typeof(payload->'is_active') is distinct from 'boolean'
    or (payload->>'position' is not null and jsonb_typeof(payload->'position') <> 'string')
    or (payload->>'avatar_path' is not null and jsonb_typeof(payload->'avatar_path') <> 'string')
    or (payload->>'jersey_number' is not null and not private.is_stat(payload->'jersey_number'))
    or (expected_version is null and jsonb_typeof(payload->'slug') is distinct from 'string')
  then
    raise exception 'invalid_player' using errcode = '22023';
  end if;

  player_id := (payload->>'id')::uuid;
  player_name := btrim(payload->>'name');
  player_slug := payload->>'slug';
  player_number := (payload->>'jersey_number')::integer;
  player_position := (payload->>'position')::public.player_position;
  player_avatar := payload->>'avatar_path';
  player_active := (payload->>'is_active')::boolean;

  if expected_version is null then
    if not private.reserve_creation('player', player_id, payload) then
      return player_id;
    end if;
  else
    select version into current_version from public.players where id = player_id for update;
    if current_version is distinct from expected_version then
      raise exception 'stale_player' using errcode = 'P0001';
    end if;
  end if;

  if player_avatar is not null and not exists (
    select 1 from storage.objects where bucket_id = 'avatars' and name = player_avatar
  ) then
    raise exception 'invalid_player' using errcode = '22023';
  end if;

  if expected_version is null then
    insert into public.players (id, slug, name, jersey_number, position, avatar_path, is_active)
    values (player_id, player_slug, player_name, player_number, player_position, player_avatar, player_active);
  else
    update public.players
    set name = player_name, jersey_number = player_number, position = player_position,
        avatar_path = player_avatar, is_active = player_active, version = version + 1, updated_at = now()
    where id = player_id;
  end if;
  return player_id;
exception
  when invalid_text_representation or check_violation or unique_violation then
    raise exception 'invalid_player' using errcode = '22023';
end
$$;
revoke all on function public.save_player(jsonb, integer) from public, anon, authenticated, service_role;
grant execute on function public.save_player(jsonb, integer) to authenticated;

create function public.save_match(payload jsonb, expected_version integer default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved_match_id uuid;
  current_version integer;
  match_day date;
  match_year integer;
  season_key uuid;
  match_status public.match_status;
  match_venue text;
  private_notes text;
  team jsonb;
  member jsonb;
  team_id uuid;
  captain uuid;
  per_team_goals bigint;
  per_team_assists bigint;
  participants uuid[] := '{}';
  member_id uuid;
begin
  if not private.is_admin() then
    raise exception 'admin_required' using errcode = '42501';
  end if;

  if jsonb_typeof(payload) is distinct from 'object'
    or jsonb_typeof(payload->'id') is distinct from 'string'
    or jsonb_typeof(payload->'played_on') is distinct from 'string'
    or (payload->>'played_on') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    or jsonb_typeof(payload->'status') is distinct from 'string'
    or (payload->>'venue' is not null and jsonb_typeof(payload->'venue') <> 'string')
    or (payload->>'notes' is not null and jsonb_typeof(payload->'notes') <> 'string')
  then
    raise exception 'invalid_match' using errcode = '22023';
  end if;

  saved_match_id := (payload->>'id')::uuid;
  match_day := (payload->>'played_on')::date;
  match_year := extract(year from match_day)::integer;
  match_status := (payload->>'status')::public.match_status;
  match_venue := nullif(btrim(payload->>'venue'), '');
  private_notes := nullif(btrim(payload->>'notes'), '');

  if match_year not between 1900 and 9999 then
    raise exception 'invalid_season' using errcode = '22023';
  end if;

  if jsonb_typeof(payload->'teams') is distinct from 'array' then
    raise exception 'invalid_teams' using errcode = '22023';
  end if;

  if jsonb_array_length(payload->'teams') <> 2
    or not (payload->'teams' @> '[{"color":"red"}]'::jsonb and payload->'teams' @> '[{"color":"blue"}]'::jsonb)
  then
    raise exception 'invalid_teams' using errcode = '22023';
  end if;

  if expected_version is null then
    if not private.reserve_creation('match', saved_match_id, payload) then
      if exists (select 1 from public.matches where id = saved_match_id) then
        return saved_match_id;
      end if;
      raise exception 'stale_match' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.matches where id = saved_match_id) then
      raise exception 'stale_match' using errcode = 'P0001';
    end if;
  else
    select version into current_version from public.matches where id = saved_match_id for update;
    if not found then
      raise exception 'match_not_found' using errcode = 'P0001';
    end if;
    if current_version is distinct from expected_version then
      raise exception 'stale_match' using errcode = 'P0001';
    end if;
  end if;

  -- Insert the parent before its lineups. Any validation failure below rolls back the parent,
  -- season, private notes, creation receipt and every previously replaced row together.
  select id into season_key from public.seasons where year = match_year;
  if not found then
    insert into public.seasons (year, name, starts_on, ends_on)
    values (match_year, 'Mùa giải ' || match_year, make_date(match_year, 1, 1), make_date(match_year, 12, 31))
    on conflict (year) do nothing
    returning id into season_key;
    if season_key is null then
      select id into strict season_key from public.seasons where year = match_year;
    end if;
  end if;

  if expected_version is null then
    insert into public.matches (id, season_id, played_on, status, venue)
    values (saved_match_id, season_key, match_day, match_status, match_venue);
  else
    update public.matches
    set season_id = season_key, played_on = match_day, status = match_status,
        venue = match_venue, version = version + 1, updated_at = now()
    where id = saved_match_id;
    delete from public.match_teams where match_id = saved_match_id;
  end if;

  if private_notes is null then
    delete from public.match_notes where match_id = saved_match_id;
  else
    insert into public.match_notes (match_id, notes)
    values (saved_match_id, private_notes)
    on conflict (match_id) do update set notes = excluded.notes;
  end if;

  for team in select value from jsonb_array_elements(payload->'teams') loop
    if not private.is_stat(team->'score') or not private.is_stat(team->'own_goals_received') then
      raise exception 'invalid_score' using errcode = '22023';
    end if;
    if (team->>'own_goals_received')::integer > (team->>'score')::integer then
      raise exception 'invalid_score' using errcode = '22023';
    end if;
    if jsonb_typeof(team->'players') is distinct from 'array' then
      raise exception 'invalid_teams' using errcode = '22023';
    end if;

    if team->>'captain_id' is not null and (
      jsonb_typeof(team->'captain_id') <> 'string'
      or (team->>'captain_id') !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
    ) then
      raise exception 'invalid_captain' using errcode = '22023';
    end if;
    captain := (team->>'captain_id')::uuid;
    if captain is null and match_status = 'published' then
      raise exception 'invalid_captain' using errcode = '22023';
    end if;
    if captain is not null and not exists (
      select 1 from jsonb_array_elements(team->'players') as candidate
      where lower(candidate->>'player_id') = captain::text
    ) then
      raise exception 'invalid_captain' using errcode = '22023';
    end if;

    insert into public.match_teams (match_id, color, score, own_goals_received, captain_id)
    values (saved_match_id, (team->>'color')::public.team_color, (team->>'score')::integer,
            (team->>'own_goals_received')::integer, captain)
    returning id into team_id;

    per_team_goals := 0;
    per_team_assists := 0;
    for member in select value from jsonb_array_elements(team->'players') loop
      if jsonb_typeof(member) is distinct from 'object'
        or jsonb_typeof(member->'player_id') is distinct from 'string'
        or (member->>'player_id') !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
        or not private.is_stat(member->'goals') or not private.is_stat(member->'assists')
        or not private.is_stat(member->'yellow_cards') or not private.is_stat(member->'red_cards')
      then
        raise exception 'invalid_stats' using errcode = '22023';
      end if;

      member_id := (member->>'player_id')::uuid;
      if member_id = any(participants) then
        raise exception 'duplicate_player' using errcode = '22023';
      end if;
      participants := array_append(participants, member_id);
      if not exists (select 1 from public.players where id = member_id) then
        raise exception 'invalid_stats' using errcode = '22023';
      end if;

      insert into public.match_players (match_id, match_team_id, player_id, goals, assists, yellow_cards, red_cards)
      values (saved_match_id, team_id, member_id, (member->>'goals')::integer, (member->>'assists')::integer,
              (member->>'yellow_cards')::integer, (member->>'red_cards')::integer);
      per_team_goals := per_team_goals + (member->>'goals')::integer;
      per_team_assists := per_team_assists + (member->>'assists')::integer;
    end loop;

    if (team->>'score')::integer <> per_team_goals + (team->>'own_goals_received')::integer then
      raise exception 'invalid_score' using errcode = '22023';
    end if;
    if per_team_assists > per_team_goals then
      raise exception 'invalid_assists' using errcode = '22023';
    end if;
  end loop;

  return saved_match_id;
exception
  when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or check_violation then
    raise exception 'invalid_match' using errcode = '22023';
end
$$;
revoke all on function public.save_match(jsonb, integer) from public, anon, authenticated, service_role;
grant execute on function public.save_match(jsonb, integer) to authenticated;

create function public.delete_match(match_id uuid, expected_version integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_version integer;
begin
  if not private.is_admin() then
    raise exception 'admin_required' using errcode = '42501';
  end if;
  select version into current_version from public.matches where id = match_id for update;
  if not found then
    raise exception 'match_not_found' using errcode = 'P0001';
  end if;
  if current_version is distinct from expected_version then
    raise exception 'stale_match' using errcode = 'P0001';
  end if;
  delete from public.matches where id = match_id;
  return true;
end
$$;
revoke all on function public.delete_match(uuid, integer) from public, anon, authenticated, service_role;
grant execute on function public.delete_match(uuid, integer) to authenticated;
