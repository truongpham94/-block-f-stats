-- Synthetic fixtures loaded by a local CLI reset only. Never run against production.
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
  (14, 'thanh-tung', 'Thanh Tùng', 20, 'defender'),
  (15, 'gia-bao', 'Gia Bảo', 2, 'goalkeeper'),
  (16, 'tien-dat', 'Tiến Đạt', 3, 'defender'),
  (17, 'duc-thinh', 'Đức Thịnh', 13, 'defender'),
  (18, 'nhat-minh', 'Nhật Minh', 14, 'midfielder'),
  (19, 'hoang-phuc', 'Hoàng Phúc', 17, 'midfielder'),
  (20, 'thanh-nhan', 'Thanh Nhàn', 18, 'forward'),
  (21, 'quang-huy', 'Quang Huy', 21, 'forward'),
  (22, 'tuan-kiet', 'Tuấn Kiệt', 22, 'midfielder'),
  (23, 'bao-khanh', 'Bảo Khanh', 23, 'defender'),
  (24, 'minh-khoi', 'Minh Khôi', 24, 'forward'),
  (25, 'duc-trong', 'Đức Trọng', 25, 'midfielder'),
  (26, 'hoai-nam', 'Hoài Nam', 26, 'forward'),
  (27, 'thien-an', 'Thiên Ân', 27, 'defender'),
  (28, 'phuoc-loc', 'Phước Lộc', 28, 'midfielder'),
  (29, 'khanh-duy', 'Khánh Duy', 29, 'forward'),
  (30, 'thanh-phat', 'Thành Phát', 30, 'midfielder')
) as roster(n, slug, name, jersey_number, position);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

-- 52 Saturday fixtures, one per week from 2025-12-20 through 2026-12-12.
-- Rotating 14-player lineups give every player 24 or 25 appearances.
with player_fixtures as (
  select
    fixture.index,
    lineup.slot,
    lineup.slot % 7 as team_slot,
    ((fixture.index * 14 + lineup.slot) % 30) + 1 as roster_index,
    case when lineup.slot < 7 then 'red' else 'blue' end as color
  from generate_series(0, 51) as fixture(index)
  cross join generate_series(0, 13) as lineup(slot)
), stats as (
  select *,
    case
      when team_slot = index % 7 then 1 + ((index + roster_index) % 9 = 0)::integer
      when (roster_index * 7 + index * 3) % 5 = 0 then 1
      else 0
    end as goals,
    (roster_index * 11 + index * 5 + slot) % 4 = 0 as assist_candidate,
    ((roster_index + index * 3) % 13 = 0)::integer as yellow_cards,
    ((roster_index * 2 + index) % 47 = 0)::integer as red_cards,
    ('20000000-0000-4000-8000-0000000000' || lpad(roster_index::text, 2, '0'))::uuid as player_id
  from player_fixtures
), assists as (
  select *,
    sum(goals) over (partition by index, color) as team_goals,
    count(*) filter (where assist_candidate)
      over (partition by index, color order by slot) as candidate_number
  from stats
), teams as (
  select index, color, jsonb_build_object(
    'color', color,
    'score', max(team_goals),
    'own_goals_received', 0,
    'captain_id', (array_agg(player_id) filter (where team_slot = (index + 2) % 7))[1],
    'players', jsonb_agg(jsonb_build_object(
      'player_id', player_id,
      'goals', goals,
      'assists', (assist_candidate and candidate_number <= team_goals)::integer,
      'yellow_cards', yellow_cards,
      'red_cards', red_cards
    ) order by slot)
  ) as payload
  from assists group by index, color
)
select public.save_match(jsonb_build_object(
  'id', ('40000000-0000-4000-8000-0000000000' || lpad((index + 1)::text, 2, '0'))::uuid,
  'played_on', date '2025-12-20' + index * 7,
  'status', 'published',
  'venue', 'Sân Block F',
  'teams', jsonb_agg(payload order by color desc)
)) from teams group by index order by index;

commit;
