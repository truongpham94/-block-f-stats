-- Synthetic fixtures loaded by a local CLI reset. Deployment migrations do not run this file.
begin;

create extension if not exists pgcrypto with schema extensions;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token,
  recovery_token, email_change_token_new, email_change_token_current, email_change, reauthentication_token
)
select
  '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
  extensions.crypt(password, extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '', '', ''
from (values
  ('10000000-0000-4000-8000-000000000001'::uuid, 'admin@blockf.test', 'BlockF-local-2027!'),
  ('10000000-0000-4000-8000-000000000002'::uuid, 'viewer@blockf.test', 'BlockF-review-2027!')
) as users(id, email, password);

insert into auth.identities (id, user_id, identity_data, provider, provider_id, created_at, updated_at)
select id, id, jsonb_build_object('sub', id, 'email', email, 'email_verified', true),
  'email', id::text, now(), now()
from auth.users where id in (
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002'
);

insert into public.admin_users (user_id) values ('10000000-0000-4000-8000-000000000001');

insert into public.players (id, slug, name, jersey_number, position)
select
  ('20000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid,
  slug, name, jersey_number, position::public.player_position
from (values
  (1, 'minh-hai', 'Minh Hải', 16, 'midfielder'),
  (2, 'manh-messi', 'Mạnh Messi', 10, 'forward'),
  (3, 'phan-cuong', 'Phan Cường', 7, 'forward'),
  (4, 'huu-thang', 'Hữu Thắng', 15, 'defender'),
  (5, 'van-long', 'Văn Long', 9, 'midfielder'),
  (6, 'quoc-anh', 'Quốc Anh', 8, 'goalkeeper'),
  (7, 'tuan-anh', 'Tuấn Anh', 1, 'goalkeeper'),
  (8, 'duc-huy', 'Đức Huy', 4, 'defender'),
  (9, 'hoang-nam', 'Hoàng Nam', 5, 'defender'),
  (10, 'anh-tuan', 'Anh Tuấn', 6, 'midfielder'),
  (11, 'quang-minh', 'Quang Minh', 11, 'midfielder'),
  (12, 'dinh-phuc', 'Đình Phúc', 12, 'midfielder'),
  (13, 'bao-long', 'Bảo Long', 19, 'forward'),
  (14, 'thanh-tung', 'Thanh Tùng', 20, 'defender')
) as roster(n, slug, name, jersey_number, position);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

-- The published 2027 matches mirror the reference's dates and synthetic totals.
with player_fixtures as (
  select
    fixture.index, lineup.slot, (lineup.slot + fixture.index % 5) % 14 + 1 as roster_index,
    case when lineup.slot < 7 then 'red' else 'blue' end as color
  from generate_series(0, 10) as fixture(index)
  cross join generate_series(0, 13) as lineup(slot)
), stats as (
  select *,
    case when (roster_index + index * 2) % 5 = 0 then 2
         when (roster_index + index) % 3 = 0 then 1 else 0 end as goals,
    (roster_index + index) % 4 = 0 as assist_candidate,
    ((roster_index + index) % 11 = 0)::integer as yellow_cards,
    ('20000000-0000-4000-8000-0000000000' || lpad(roster_index::text, 2, '0'))::uuid as player_id
  from player_fixtures
), assists as (
  select *,
    sum(goals) over (partition by index, color) as team_goals,
    count(*) filter (where assist_candidate) over (partition by index, color order by slot) as candidate_number
  from stats
), teams as (
  select index, color, jsonb_build_object(
    'color', color,
    'score', max(team_goals),
    'own_goals_received', 0,
    'captain_id', (array_agg(player_id) filter (where slot % 7 = index % 3))[1],
    'players', jsonb_agg(jsonb_build_object(
      'player_id', player_id, 'goals', goals,
      'assists', (assist_candidate and candidate_number <= team_goals)::integer,
      'yellow_cards', yellow_cards, 'red_cards', 0
    ) order by slot)
  ) as payload
  from assists group by index, color
)
select public.save_match(jsonb_build_object(
  'id', ('40000000-0000-4000-8000-0000000000' || lpad((index + 1)::text, 2, '0'))::uuid,
  'played_on', case when index = 10 then date '2026-12-12'
    else make_date(2027, case when index < 5 then 1 else 2 end, 6 + 5 * (index % 5)) end,
  'status', 'published',
  'venue', 'Sân Block F',
  'teams', jsonb_agg(payload order by color desc)
)) from teams group by index order by index;

select public.save_match('{
  "id": "40000000-0000-4000-8000-000000000012",
  "played_on": "2027-03-06",
  "status": "draft",
  "venue": "Sân Block F",
  "notes": "Ghi chú quản trị thử nghiệm",
  "teams": [
    {"color":"red", "score":0, "own_goals_received":0, "captain_id":null, "players":[]},
    {"color":"blue", "score":0, "own_goals_received":0, "captain_id":null, "players":[]}
  ]
}'::jsonb);

commit;
