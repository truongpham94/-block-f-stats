alter table public.players
  add column if not exists is_deleted boolean not null default false;

grant select (is_deleted) on public.players to anon;

create or replace function public.set_player_deleted(player_id uuid, expected_version integer, deleted boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'admin_required' using errcode = '42501';
  end if;
  if deleted is null then
    raise exception 'invalid_player' using errcode = '22023';
  end if;

  update public.players
  set is_deleted = deleted, version = version + 1, updated_at = now()
  where id = player_id and version = expected_version and is_deleted <> deleted;
  if not found then
    raise exception 'stale_player' using errcode = 'P0001';
  end if;
  return true;
end
$$;

revoke all on function public.set_player_deleted(uuid, integer, boolean) from public, anon, authenticated, service_role;
grant execute on function public.set_player_deleted(uuid, integer, boolean) to authenticated;

create or replace function public.save_player(payload jsonb, expected_version integer default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  player_id uuid;
  current_version integer;
  current_guest boolean;
  player_name text;
  player_slug text;
  player_number integer;
  player_position public.player_position;
  player_avatar text;
  player_active boolean;
  player_guest boolean;
begin
  if not private.is_admin() then
    raise exception 'admin_required' using errcode = '42501';
  end if;

  if jsonb_typeof(payload) is distinct from 'object'
    or jsonb_typeof(payload->'id') is distinct from 'string'
    or jsonb_typeof(payload->'name') is distinct from 'string'
    or jsonb_typeof(payload->'is_active') is distinct from 'boolean'
    or (payload ? 'is_guest' and jsonb_typeof(payload->'is_guest') is distinct from 'boolean')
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
    player_guest := coalesce((payload->>'is_guest')::boolean, false);
    if not private.reserve_creation('player', player_id, payload) then
      return player_id;
    end if;
  else
    select version, is_guest into current_version, current_guest
    from public.players where id = player_id and not is_deleted for update;
    if current_version is distinct from expected_version then
      raise exception 'stale_player' using errcode = 'P0001';
    end if;
    player_guest := case when payload ? 'is_guest' then (payload->>'is_guest')::boolean else current_guest end;
  end if;

  if player_avatar is not null and not exists (
    select 1 from storage.objects where bucket_id = 'avatars' and name = player_avatar
  ) then
    raise exception 'invalid_player' using errcode = '22023';
  end if;

  if expected_version is null then
    insert into public.players (id, slug, name, jersey_number, position, avatar_path, is_active, is_guest)
    values (player_id, player_slug, player_name, player_number, player_position, player_avatar, player_active, player_guest);
  else
    update public.players
    set name = player_name, jersey_number = player_number, position = player_position,
        avatar_path = player_avatar, is_active = player_active, is_guest = player_guest,
        version = version + 1, updated_at = now()
    where id = player_id;
  end if;
  return player_id;
exception
  when invalid_text_representation or check_violation or unique_violation then
    raise exception 'invalid_player' using errcode = '22023';
end
$$;
