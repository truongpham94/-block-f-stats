create schema private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create type public.player_position as enum ('goalkeeper', 'defender', 'midfielder', 'forward');
create type public.match_status as enum ('draft', 'published');
create type public.team_color as enum ('red', 'blue');
create type public.match_outcome as enum ('win', 'draw', 'loss');

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (length(slug) <= 120 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (name = btrim(name) and length(name) between 1 and 100),
  jersey_number integer check (jersey_number >= 0),
  position public.player_position,
  avatar_path text check (
    split_part(avatar_path, '/', 1) = id::text
    and avatar_path ~ '^[a-f0-9-]{36}/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|jpeg|png|webp)$'
  ),
  is_active boolean not null default true,
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  year integer not null unique check (year between 1900 and 9999),
  name text not null check (length(name) between 1 and 100),
  starts_on date not null,
  ends_on date not null,
  check (starts_on = make_date(year, 1, 1) and ends_on = make_date(year, 12, 31))
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete restrict,
  played_on date not null,
  status public.match_status not null default 'draft',
  venue text check (length(venue) <= 200),
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.match_notes (
  match_id uuid primary key references public.matches (id) on delete cascade,
  notes text not null check (length(notes) between 1 and 2000)
);

create table public.match_teams (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  color public.team_color not null,
  score integer not null check (score >= 0),
  own_goals_received integer not null check (own_goals_received between 0 and score),
  captain_id uuid references public.players (id) on delete restrict,
  unique (match_id, color),
  unique (id, match_id)
);

create table public.match_players (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  match_team_id uuid not null,
  player_id uuid not null references public.players (id) on delete restrict,
  goals integer not null default 0 check (goals >= 0),
  assists integer not null default 0 check (assists >= 0),
  yellow_cards integer not null default 0 check (yellow_cards >= 0),
  red_cards integer not null default 0 check (red_cards >= 0),
  unique (match_id, player_id),
  foreign key (match_team_id, match_id) references public.match_teams (id, match_id) on delete cascade
);

create index matches_season_date_status on public.matches (season_id, played_on desc, status);
create index matches_status_date on public.matches (status, played_on desc, id);
create index match_players_player_id on public.match_players (player_id);
create index match_players_team_id_match_id on public.match_players (match_team_id, match_id);
create index match_teams_captain_id on public.match_teams (captain_id);

create table private.creation_receipts (
  entity text not null check (entity in ('player', 'match')),
  id uuid not null,
  author_id uuid not null,
  payload_hash bytea not null,
  primary key (entity, id)
);
revoke all on private.creation_receipts from public, anon, authenticated;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()))
$$;
revoke all on function private.is_admin() from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;

create function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.is_admin()
$$;
revoke all on function public.is_admin() from public, anon, authenticated, service_role;
grant execute on function public.is_admin() to authenticated;

alter table public.admin_users enable row level security;
alter table public.players enable row level security;
alter table public.seasons enable row level security;
alter table public.matches enable row level security;
alter table public.match_notes enable row level security;
alter table public.match_teams enable row level security;
alter table public.match_players enable row level security;

revoke all on public.admin_users, public.players, public.seasons, public.matches,
  public.match_notes, public.match_teams, public.match_players from public, anon, authenticated;
grant select on public.seasons, public.match_teams, public.match_players to anon, authenticated;
grant select (id, slug, name, jersey_number, position, avatar_path, is_active) on public.players to anon;
grant select (id, season_id, played_on, status, venue) on public.matches to anon;
grant select on public.players, public.matches, public.match_notes to authenticated;

create policy players_read on public.players for select to anon, authenticated using (true);
-- Only reveal season metadata to the public after its first published match.
create policy seasons_public_read on public.seasons for select to anon, authenticated using (
  exists (select 1 from public.matches where season_id = seasons.id and status = 'published')
);
create policy matches_public_read on public.matches for select to anon, authenticated using (status = 'published');
create policy match_teams_public_read on public.match_teams for select to anon, authenticated using (
  exists (select 1 from public.matches where id = match_teams.match_id and status = 'published')
);
create policy match_players_public_read on public.match_players for select to anon, authenticated using (
  exists (select 1 from public.matches where id = match_players.match_id and status = 'published')
);

create policy matches_admin_read on public.matches for select to authenticated using ((select private.is_admin()));
create policy match_teams_admin_read on public.match_teams for select to authenticated using ((select private.is_admin()));
create policy match_players_admin_read on public.match_players for select to authenticated using ((select private.is_admin()));
create policy match_notes_admin_read on public.match_notes for select to authenticated using ((select private.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

create policy avatars_admin_select on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (select private.is_admin()));

create policy avatars_admin_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and name ~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|jpeg|png|webp)$'
    and (select private.is_admin())
  );

create policy avatars_admin_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars' and (select private.is_admin())
    and not exists (select 1 from public.players where avatar_path = storage.objects.name)
  );
