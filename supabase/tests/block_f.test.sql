begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_catalog;
select no_plan();

insert into auth.users (id, aud, role, email) values
  ('a1000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'fixture-admin@blockf.test'),
  ('a1000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'fixture-viewer@blockf.test');
insert into public.admin_users values ('a1000000-0000-4000-8000-000000000001');
insert into public.players (id, slug, name, position, is_active) values
  ('a2000000-0000-4000-8000-000000000001', 'fixture-a', 'Fixture A', 'forward', true),
  ('a2000000-0000-4000-8000-000000000002', 'fixture-b', 'Fixture B', 'forward', true),
  ('a2000000-0000-4000-8000-000000000003', 'fixture-c', 'Fixture C', 'defender', false),
  ('a2000000-0000-4000-8000-000000000004', 'fixture-d', 'Fixture D', null, false);

select set_config('block_f.match_1', '{
  "id":"a4000000-0000-4000-8000-000000000001",
  "played_on":"2038-01-07", "status":"published", "notes":"private fixture",
  "teams":[
    {"color":"red","score":4,"own_goals_received":1,"captain_id":"a2000000-0000-4000-8000-000000000001","players":[
      {"player_id":"a2000000-0000-4000-8000-000000000001","goals":3,"assists":0,"yellow_cards":1,"red_cards":0},
      {"player_id":"a2000000-0000-4000-8000-000000000003","goals":0,"assists":2,"yellow_cards":0,"red_cards":0}
    ]},
    {"color":"blue","score":1,"own_goals_received":0,"captain_id":"a2000000-0000-4000-8000-000000000002","players":[
      {"player_id":"a2000000-0000-4000-8000-000000000002","goals":1,"assists":0,"yellow_cards":0,"red_cards":1}
    ]}
  ]
}', true);

set local role anon;
select ok(not has_function_privilege('public.save_match(jsonb,integer)', 'execute'), 'anonymous cannot call save');
select ok(not has_function_privilege('public.delete_match(uuid,integer)', 'execute'), 'anonymous cannot call delete');
select ok(not has_function_privilege('public.replace_demo_dataset_with_roster(jsonb)', 'execute'), 'anonymous cannot replace the demo dataset');
select ok(not has_function_privilege('public.cleanup_replaced_demo_metadata()', 'execute'), 'anonymous cannot clean demo metadata');
select ok(not has_function_privilege('public.save_player(jsonb,integer)', 'execute'), 'anonymous cannot call player save');
select ok(not has_function_privilege('public.set_player_deleted(uuid,integer,boolean)', 'execute'), 'anonymous cannot delete or restore players');
select ok(not has_function_privilege('public.report_snapshot(date,date)', 'execute'), 'anonymous cannot export reports');
select ok(not has_table_privilege('public.match_notes', 'select'), 'anonymous cannot read match notes');
select ok(not has_table_privilege('public.matches', 'insert'), 'anonymous cannot write matches directly');
select ok(not has_table_privilege('public.admin_users', 'select'), 'anonymous cannot list administrators');
select ok(not has_schema_privilege('private', 'usage'), 'anonymous has no access to the private schema');
select ok(not has_column_privilege('public.players', 'version', 'select'), 'public player fields exclude edit metadata');
select ok(has_column_privilege('public.players', 'is_guest', 'select'), 'anonymous can read the safe guest marker');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-000000000002', true);
select is(public.is_admin(), false, 'ordinary authenticated user is not a club administrator');
select throws_ok($$select public.save_match(current_setting('block_f.match_1')::jsonb)$$,
  '42501', 'admin_required', 'authenticated non-admin cannot use match RPC');
select throws_ok($$select public.delete_match('a4000000-0000-4000-8000-000000000001', 1)$$,
  '42501', 'admin_required', 'authenticated non-admin cannot delete matches');
select throws_ok($$select public.replace_demo_dataset_with_roster('[]'::jsonb)$$,
  '42501', 'admin_required', 'authenticated non-admin cannot replace the demo dataset');
select throws_ok($$select public.cleanup_replaced_demo_metadata()$$,
  '42501', 'admin_required', 'authenticated non-admin cannot clean demo metadata');
select throws_ok($$select public.save_player('{}'::jsonb)$$,
  '42501', 'admin_required', 'authenticated non-admin cannot save players');
select throws_ok($$select public.set_player_deleted('a2000000-0000-4000-8000-000000000004', 1, true)$$,
  '42501', 'admin_required', 'authenticated non-admin cannot delete or restore players');
select throws_ok($$select public.report_snapshot('2038-01-01', '2038-12-31')$$,
  '42501', 'admin_required', 'authenticated non-admin cannot export reports');
select ok(not has_table_privilege('public.admin_users', 'insert'), 'authenticated accounts cannot grant admin membership');
select ok(not has_table_privilege('public.players', 'update'), 'authenticated accounts cannot bypass the player RPC');
select ok(not has_table_privilege('public.players', 'delete'), 'authenticated accounts cannot delete players directly');
select ok(not has_table_privilege('public.matches', 'update'), 'authenticated accounts cannot bypass the match RPC');
select ok(not has_table_privilege('public.match_teams', 'insert'), 'authenticated accounts cannot bypass score checks');
select ok(not has_table_privilege('public.match_players', 'delete'), 'authenticated accounts cannot bypass lineup checks');
select is((select count(*) from public.match_notes), 0::bigint, 'ordinary authenticated account sees no match notes');

select set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-000000000001', true);
select is(public.is_admin(), true, 'registered administrator is verified');
select throws_ok($$select * from public.replace_demo_dataset_with_roster('[]'::jsonb)$$,
  '22023', 'invalid_roster', 'dataset replacement rejects an incomplete roster before touching data');
select throws_ok($$select * from public.cleanup_replaced_demo_metadata()$$,
  'P0001', 'cleanup_state_mismatch', 'metadata cleanup refuses a database that still contains matches');
select is(public.save_match(current_setting('block_f.match_1')::jsonb),
  'a4000000-0000-4000-8000-000000000001'::uuid, 'admin creates match through the RPC');
select is(public.save_match(current_setting('block_f.match_1')::jsonb),
  'a4000000-0000-4000-8000-000000000001'::uuid, 'repeated create returns the existing match');
select is((select version from public.matches where id = 'a4000000-0000-4000-8000-000000000001'),
  1, 'repeated create leaves the version unchanged');
select is((select notes from public.match_notes where match_id = 'a4000000-0000-4000-8000-000000000001'),
  'private fixture', 'admin can read private note');
select throws_ok($$select public.save_match(jsonb_set(current_setting('block_f.match_1')::jsonb, '{venue}', '"Different"'))$$,
  'P0001', 'stale_match', 'different content cannot reuse a create token');

select throws_ok($$select public.save_match(jsonb_set(current_setting('block_f.match_1')::jsonb,
    '{teams,1,captain_id}', '"a2000000-0000-4000-8000-000000000001"'), 1)$$,
  '22023', 'invalid_captain', 'captain from the other side is rejected');
select throws_ok($$select public.save_match(jsonb_set(current_setting('block_f.match_1')::jsonb,
    '{teams,0,captain_id}', 'null'), 1)$$,
  '22023', 'invalid_captain', 'published match requires both captains');
select throws_ok($$select public.save_match(jsonb_insert(current_setting('block_f.match_1')::jsonb,
    '{teams,1,players,0}', current_setting('block_f.match_1')::jsonb #> '{teams,0,players,0}', true), 1)$$,
  '22023', 'duplicate_player', 'duplicate player across teams is rejected');
select throws_ok($$select public.save_match(jsonb_set(current_setting('block_f.match_1')::jsonb,
    '{teams,0,score}', '5'), 1)$$,
  '22023', 'invalid_score', 'own goals and credited goals must reconcile to score');
select throws_ok($$select public.save_match(jsonb_set(current_setting('block_f.match_1')::jsonb,
    '{teams,0,players,1,assists}', '4'), 1)$$,
  '22023', 'invalid_assists', 'assists cannot be credited to own goals received');
select throws_ok($$select public.save_match(jsonb_set(current_setting('block_f.match_1')::jsonb,
    '{teams,0,players,0,goals}', '1.5'), 1)$$,
  '22023', 'invalid_stats', 'fractional stats are rejected');
select throws_ok($$select public.save_match(jsonb_set(current_setting('block_f.match_1')::jsonb,
    '{teams,0,players,0,goals}', '-1'), 1)$$,
  '22023', 'invalid_stats', 'negative stats are rejected');
select throws_ok($$select public.save_match((current_setting('block_f.match_1')::jsonb
    || '{"id":"a4000000-0000-4000-8000-000000000099","played_on":"2039-01-01","notes":"rolled back"}') #- '{teams,1,captain_id}')$$,
  '22023', 'invalid_captain', 'invalid create fails after writing a new parent and first team');
reset role;
select is((select count(*) from public.seasons where year = 2039), 0::bigint, 'failed create rolls back its season');
set local role authenticated;
select is((select count(*) from public.matches where id = 'a4000000-0000-4000-8000-000000000099'), 0::bigint,
  'failed create rolls back parent');
select is((select count(*) from public.match_teams where match_id = 'a4000000-0000-4000-8000-000000000099'), 0::bigint,
  'failed create rolls back teams');
select is((select count(*) from public.match_notes where match_id = 'a4000000-0000-4000-8000-000000000099'), 0::bigint,
  'failed create rolls back private note');
select is((select version from public.matches where id = 'a4000000-0000-4000-8000-000000000001'),
  1, 'invalid edits roll back the version');
select is((select count(*) from public.match_players where match_id = 'a4000000-0000-4000-8000-000000000001'),
  3::bigint, 'invalid edits leave the original lineup untouched');

select public.save_match('{
  "id":"a4000000-0000-4000-8000-000000000002", "played_on":"2038-01-31", "status":"published",
  "teams":[
    {"color":"red","score":0,"own_goals_received":0,"captain_id":"a2000000-0000-4000-8000-000000000002","players":[
      {"player_id":"a2000000-0000-4000-8000-000000000001","goals":0,"assists":0,"yellow_cards":0,"red_cards":0},
      {"player_id":"a2000000-0000-4000-8000-000000000002","goals":0,"assists":0,"yellow_cards":0,"red_cards":0}
    ]},
    {"color":"blue","score":0,"own_goals_received":0,"captain_id":"a2000000-0000-4000-8000-000000000003","players":[
      {"player_id":"a2000000-0000-4000-8000-000000000003","goals":0,"assists":0,"yellow_cards":0,"red_cards":0}
    ]}
  ]
}'::jsonb);

select public.save_match('{
  "id":"a4000000-0000-4000-8000-000000000003", "played_on":"2038-02-01", "status":"published",
  "teams":[
    {"color":"red","score":0,"own_goals_received":0,"captain_id":"a2000000-0000-4000-8000-000000000001","players":[
      {"player_id":"a2000000-0000-4000-8000-000000000001","goals":0,"assists":0,"yellow_cards":0,"red_cards":0},
      {"player_id":"a2000000-0000-4000-8000-000000000003","goals":0,"assists":0,"yellow_cards":0,"red_cards":0}
    ]},
    {"color":"blue","score":2,"own_goals_received":0,"captain_id":"a2000000-0000-4000-8000-000000000002","players":[
      {"player_id":"a2000000-0000-4000-8000-000000000002","goals":2,"assists":0,"yellow_cards":0,"red_cards":0}
    ]}
  ]
}'::jsonb);

select public.save_match('{
  "id":"a4000000-0000-4000-8000-000000000004", "played_on":"2038-02-12", "status":"published",
  "teams":[
    {"color":"red","score":0,"own_goals_received":0,"captain_id":"a2000000-0000-4000-8000-000000000001","players":[
      {"player_id":"a2000000-0000-4000-8000-000000000001","goals":0,"assists":0,"yellow_cards":0,"red_cards":0}
    ]},
    {"color":"blue","score":0,"own_goals_received":0,"captain_id":"a2000000-0000-4000-8000-000000000003","players":[
      {"player_id":"a2000000-0000-4000-8000-000000000002","goals":0,"assists":0,"yellow_cards":0,"red_cards":0},
      {"player_id":"a2000000-0000-4000-8000-000000000003","goals":0,"assists":0,"yellow_cards":0,"red_cards":0}
    ]}
  ]
}'::jsonb);

select is(public.save_match('{
  "id":"a4000000-0000-4000-8000-000000000005", "played_on":"2038-01-20", "status":"draft", "notes":"private draft",
  "teams":[
    {"color":"red","score":18,"own_goals_received":0,"captain_id":null,"players":[
      {"player_id":"a2000000-0000-4000-8000-000000000001","goals":18,"assists":0,"yellow_cards":0,"red_cards":0}
    ]},
    {"color":"blue","score":0,"own_goals_received":0,"captain_id":null,"players":[]}
  ]
}'::jsonb), 'a4000000-0000-4000-8000-000000000005'::uuid, 'drafts may have empty lineups and no cap');

select is((select count(*) from public.matches where id = 'a4000000-0000-4000-8000-000000000005'), 1::bigint,
  'administrator can read draft');
select lives_ok($$select public.save_match('{
  "id":"a4000000-0000-4000-8000-000000000006", "played_on":"2040-01-20", "status":"draft",
  "teams":[
    {"color":"red","score":0,"own_goals_received":0,"players":[]},
    {"color":"blue","score":0,"own_goals_received":0,"players":[]}
  ]
}'::jsonb)$$, 'a draft can open a new calendar season');
select is((select count(*) from public.seasons where year = 2040), 0::bigint,
  'draft-only seasons stay out of public period selection even in an admin session');
select is((select count(*) from public.published_appearances where match_id = 'a4000000-0000-4000-8000-000000000005'),
  0::bigint, 'canonical appearance projection excludes draft even for administrators');
select is(jsonb_array_length(public.report_snapshot('2038-01-01','2038-12-31')->'matches'), 4,
  'report excludes drafts for administrators');
select is(jsonb_array_length(public.report_snapshot('2038-01-01','2038-12-31')->'appearances'), 12,
  'report includes all and only the published appearances');
select ok(not (public.report_snapshot('2038-01-01','2038-12-31')::text like '%private fixture%'),
  'report excludes notes');

reset role;
set local role anon;
select is((select count(*) from public.matches where id = 'a4000000-0000-4000-8000-000000000005'),
  0::bigint, 'anonymous cannot read draft');
select is((select count(*) from public.match_teams where match_id = 'a4000000-0000-4000-8000-000000000005'),
  0::bigint, 'anonymous cannot read draft team');
select is((select count(*) from public.match_players where match_id = 'a4000000-0000-4000-8000-000000000005'),
  0::bigint, 'anonymous cannot read draft lineup');
select is((select count(*) from public.matches where id = 'a4000000-0000-4000-8000-000000000001'),
  1::bigint, 'anonymous can read published match');
select is((select count(*) from public.match_teams where match_id = 'a4000000-0000-4000-8000-000000000001'),
  2::bigint, 'anonymous can read published teams');
select is((select count(*) from public.match_players where match_id = 'a4000000-0000-4000-8000-000000000001'),
  3::bigint, 'anonymous can read published lineup');

select results_eq($$select * from public.stats_club('2038-01-01','2038-12-31')$$,
  $$values (4::bigint, 7::bigint, 2::bigint, 3::bigint)$$, 'club totals include own goals once and exclude drafts');
select results_eq($$select * from public.stats_club('2038-01-01','2038-01-31')$$,
  $$values (2::bigint, 5::bigint, 2::bigint, 3::bigint)$$, 'January includes its final date and excludes February');
select results_eq($$select a.appearances, a.goals, a.assists, a.wins, a.draws, a.losses, a.win_rate,
    a.braces, a.hat_tricks, a.goal_contribution, a.contribution_rate, a.scoring_rate
    from public.stats_players('2038-01-01','2038-12-31') a where a.slug = 'fixture-a'$$,
  $$values (4::bigint, 3::bigint, 0::bigint, 1::bigint, 2::bigint, 1::bigint, 0.25::numeric,
    1::bigint, 1::bigint, 3::bigint, 0.75::numeric, 0.25::numeric)$$,
  'player stats use appearances, retain zero-goal games, and count hat-tricks');
select results_eq($$select a.captain_appearances, a.captain_wins, a.captain_draws, a.captain_losses,
    a.captain_points, round(a.captain_points_per_match, 3), a.captain_goals_for, a.captain_goals_against,
    a.captain_goal_difference, a.non_captain_appearances, a.non_captain_win_rate
    from public.stats_players('2038-01-01','2038-12-31') a where a.slug = 'fixture-a'$$,
  $$values (3::bigint, 1::bigint, 1::bigint, 1::bigint, 4::bigint, 1.333::numeric, 4::bigint,
    3::bigint, 1::bigint, 1::bigint, 0::numeric)$$, 'CAP points and role comparison use actual outcomes');
select results_eq($$select a.goals_rank, a.captain_rank, a.captain_highlight_rank
    from public.stats_players('2038-01-01','2038-12-31') a where a.slug in ('fixture-a', 'fixture-b') order by a.slug$$,
  $$values (1::bigint, 1::bigint, 1::bigint), (1::bigint, 1::bigint, 1::bigint)$$,
  'equal primary metrics share rank in both leaderboards');
select results_eq($$select a.captain_rank, a.captain_highlight_rank
    from public.stats_players('2038-01-01','2038-12-31') a where a.slug = 'fixture-c'$$,
  $$values (3::bigint, 3::bigint)$$, 'CAP dashboard includes captains with one appearance');
select results_eq($$select a.is_active, a.appearances, a.assists
    from public.stats_players('2038-01-01','2038-12-31') a where a.slug = 'fixture-c'$$,
  $$values (false, 4::bigint, 2::bigint)$$, 'inactive players retain published historical statistics');
select results_eq($$select a.appearances, a.win_rate, a.contribution_rate, a.captain_points_per_match, a.goals_rank
    from public.stats_players('2038-01-01','2038-12-31') a where a.slug = 'fixture-d'$$,
  $$values (0::bigint, null::numeric, null::numeric, null::numeric, null::bigint)$$,
  'inactive player with no appearances has undefined rates and rank');

reset role;
set local role authenticated;
select is(public.set_player_deleted('a2000000-0000-4000-8000-000000000001', 1, true), true,
  'an administrator can soft-delete a published match captain');
select throws_ok($$select public.save_match(current_setting('block_f.match_1')::jsonb
  || '{"id":"a4000000-0000-4000-8000-000000000098"}')$$,
  '22023', 'deleted_player_in_lineup', 'an archived player cannot be added to a new lineup');
select is((select captain_appearances from public.stats_players('2038-01-01','2038-12-31') where slug = 'fixture-a'),
  3::bigint, 'a soft-deleted captain retains published statistics');
select is(public.save_match(jsonb_set(jsonb_set(current_setting('block_f.match_1')::jsonb,
  '{teams,0,score}', '3'), '{teams,0,players,0,goals}', '2'), 1),
  'a4000000-0000-4000-8000-000000000001'::uuid, 'an existing lineup can retain an archived player when edited');
select is(public.set_player_deleted('a2000000-0000-4000-8000-000000000001', 2, false), true,
  'restoring a published match captain succeeds');
select throws_ok($$select public.save_match(current_setting('block_f.match_1')::jsonb, 1)$$,
  'P0001', 'stale_match', 'second edit from the same original version is stale');
select throws_ok($$select public.delete_match('a4000000-0000-4000-8000-000000000001', 1)$$,
  'P0001', 'stale_match', 'a stale delete is rejected');
select results_eq($$select a.goals, a.goals_rank from public.stats_players('2038-01-01','2038-12-31') a
    where a.slug = 'fixture-a'$$,
  $$values (2::bigint, 2::bigint)$$, 'editing changes stats and breaks the tie immediately');
select is(public.delete_match('a4000000-0000-4000-8000-000000000001', 2), true, 'current version can be deleted');
select is((select count(*) from public.match_notes where match_id = 'a4000000-0000-4000-8000-000000000001'),
  0::bigint, 'deleting match cascades its note');
select is((select count(*) from public.match_players where match_id = 'a4000000-0000-4000-8000-000000000001'),
  0::bigint, 'deleting match cascades participation');
select results_eq($$select * from public.stats_club('2038-01-01','2038-12-31')$$,
  $$values (3::bigint, 2::bigint, 0::bigint, 3::bigint)$$, 'deleting immediately updates totals');
select throws_ok($$select public.save_match(current_setting('block_f.match_1')::jsonb)$$,
  'P0001', 'stale_match', 'delayed repeat create cannot resurrect a deleted match');

select set_config('block_f.player', '{
  "id":"a2000000-0000-4000-8000-000000000005","slug":"fixture-new","name":"Fixture New",
  "jersey_number":100,"position":"goalkeeper","is_active":true,"is_guest":true
}', true);
select throws_ok($$select public.save_player(jsonb_set(current_setting('block_f.player')::jsonb, '{slug}', '"Fixture-New"'))$$,
  '22023', 'invalid_player', 'new slugs must be canonical lowercase');
select is(public.save_player(current_setting('block_f.player')::jsonb),
  'a2000000-0000-4000-8000-000000000005'::uuid, 'admin can create player');
select is(public.save_player(current_setting('block_f.player')::jsonb),
  'a2000000-0000-4000-8000-000000000005'::uuid, 'repeated player create is idempotent');
select is((select is_guest from public.players where slug = 'fixture-new'), true, 'admin can create a tagged guest player');
select is(public.save_player(jsonb_set(current_setting('block_f.player')::jsonb #- '{is_guest}', '{is_active}', 'false'), 1),
  'a2000000-0000-4000-8000-000000000005'::uuid, 'admin can deactivate player');
select is((select is_guest from public.players where slug = 'fixture-new'), true, 'legacy player updates preserve the guest tag');
select is(public.save_player(jsonb_set(jsonb_set(current_setting('block_f.player')::jsonb, '{is_guest}', 'false'), '{is_active}', 'false'), 2),
  'a2000000-0000-4000-8000-000000000005'::uuid, 'admin can clear the guest tag');
select throws_ok($$select public.save_player(jsonb_set(current_setting('block_f.player')::jsonb, '{is_guest}', '"true"'))$$,
  '22023', 'invalid_player', 'guest marker must be a boolean');
select throws_ok($$select public.save_player(current_setting('block_f.player')::jsonb, 1)$$,
  'P0001', 'stale_player', 'player compare and swap protects a newer edit');
select is((select is_active from public.players where slug = 'fixture-new'), false, 'deactivated player remains in directory data');
select is((select is_guest from public.players where slug = 'fixture-new'), false, 'admin edit removes guest marker');
select throws_ok($$select public.set_player_deleted('a2000000-0000-4000-8000-000000000005', 2, true)$$,
  'P0001', 'stale_player', 'a stale player delete is rejected');
select throws_ok($$select public.set_player_deleted('a2000000-0000-4000-8000-000000000005', null, true)$$,
  'P0001', 'stale_player', 'deletion requires a current player version');
select is(public.set_player_deleted('a2000000-0000-4000-8000-000000000005', 3, true), true,
  'admin can soft-delete an inactive player');
select throws_ok($$select public.set_player_deleted('a2000000-0000-4000-8000-000000000005', 3, false)$$,
  'P0001', 'stale_player', 'a stale player restore is rejected');
select throws_ok($$select public.save_player(current_setting('block_f.player')::jsonb, 4)$$,
  'P0001', 'stale_player', 'player edits require restoration');
select is(public.save_player(current_setting('block_f.player')::jsonb),
  'a2000000-0000-4000-8000-000000000005'::uuid, 'a delayed create retry still returns its original identifier');
select is((select is_deleted from public.players where slug = 'fixture-new'), true,
  'a delayed create retry does not restore the player');
select is(public.set_player_deleted('a2000000-0000-4000-8000-000000000005', 4, false), true,
  'admin can restore an inactive player');
select is((select is_active from public.players where slug = 'fixture-new'), false,
  'restoration preserves the previous inactive state');

select set_config('block_f.guest_player_rank', '{
  "id":"a2000000-0000-4000-8000-000000000006","slug":"fixture-guest-rank","name":"Fixture Guest Rank",
  "jersey_number":null,"position":"forward","avatar_path":null,"is_active":true,"is_guest":true
}', true);
select is(public.save_player(current_setting('block_f.guest_player_rank')::jsonb),
  'a2000000-0000-4000-8000-000000000006'::uuid, 'admin creates a guest for ranking assertions');
select public.save_match('{
  "id":"a4000000-0000-4000-8000-000000000007", "played_on":"2038-03-01", "status":"published",
  "teams":[
    {"color":"red","score":0,"own_goals_received":0,"captain_id":"a2000000-0000-4000-8000-000000000001","players":[
      {"player_id":"a2000000-0000-4000-8000-000000000001","goals":0,"assists":0,"yellow_cards":0,"red_cards":0}
    ]},
    {"color":"blue","score":1,"own_goals_received":0,"captain_id":"a2000000-0000-4000-8000-000000000006","players":[
      {"player_id":"a2000000-0000-4000-8000-000000000006","goals":1,"assists":0,"yellow_cards":0,"red_cards":0}
    ]}
  ]
}'::jsonb);
select results_eq($$select a.appearances, a.goals, a.goals_rank, a.assists_rank, a.appearances_rank,
    a.yellow_cards_rank, a.red_cards_rank, a.captain_rank, a.captain_highlight_rank
    from public.stats_players('2038-01-01','2038-12-31') a where a.slug = 'fixture-guest-rank'$$,
  $$values (1::bigint, 1::bigint, null::bigint, null::bigint, null::bigint, null::bigint, null::bigint, null::bigint, null::bigint)$$,
  'guest appearance and personal statistics remain while every ranking is blank');
select is((select a.goals_rank from public.stats_players('2038-01-01','2038-12-31') a where a.slug = 'fixture-b'),
  1::bigint, 'guest goals do not push club members down the leaderboard');

select public.save_player(jsonb_build_object('id', id, 'slug', slug, 'name', slug, 'is_active', true, 'position', 'goalkeeper'))
from (values
  ('a2000000-0000-4000-8000-000000000007', 'fixture-keeper-a'),
  ('a2000000-0000-4000-8000-000000000008', 'fixture-keeper-b')
) as keepers(id, slug);
select set_config('block_f.keeper_match', '{
  "id":"a4000000-0000-4000-8000-000000000008", "played_on":"2038-04-01", "status":"published",
  "teams":[
    {"color":"red","score":0,"own_goals_received":0,"captain_id":"a2000000-0000-4000-8000-000000000007","players":[
      {"player_id":"a2000000-0000-4000-8000-000000000007","goals":0,"assists":0,"yellow_cards":0,"red_cards":0,"minutes_played":45}
    ]},
    {"color":"blue","score":1,"own_goals_received":0,"captain_id":"a2000000-0000-4000-8000-000000000008","players":[
      {"player_id":"a2000000-0000-4000-8000-000000000008","goals":1,"assists":0,"yellow_cards":0,"red_cards":0}
    ]}
  ]
}', true);
select is(public.save_match(current_setting('block_f.keeper_match')::jsonb),
  'a4000000-0000-4000-8000-000000000008'::uuid, 'a match can record optional individual minutes');
select throws_ok($$select public.save_match(jsonb_set(current_setting('block_f.keeper_match')::jsonb,
    '{teams,0,players,0,goals_conceded}', '2'), 1)$$,
  '22023', 'invalid_goals_conceded', 'individual goals conceded cannot exceed opponent score');
select throws_ok($$select public.save_match(jsonb_set(current_setting('block_f.keeper_match')::jsonb,
    '{teams,0,players,0,minutes_played}', '0.5'), 1)$$,
  '22023', 'invalid_stats', 'minutes must be a nonnegative whole number');
select is(public.save_match(current_setting('block_f.keeper_match')::jsonb #- '{teams,0,players,0,minutes_played}', 1),
  'a4000000-0000-4000-8000-000000000008'::uuid, 'older match writes preserve recorded minutes');
select is(public.save_match(current_setting('block_f.keeper_match')::jsonb
    || '{"id":"a4000000-0000-4000-8000-000000000009","status":"draft"}'),
  'a4000000-0000-4000-8000-000000000009'::uuid, 'keeper statistics can be saved to a draft');
reset role;
set local role anon;
select results_eq($$select minutes_played, goals_conceded, matches_recorded, clean_sheets, goals_conceded_per_match
    from public.stats_goalkeepers('2038-04-01','2038-04-30') order by player_id$$,
  $$values (45::bigint, 1::bigint, 1::bigint, 0::bigint, 1::numeric),
           (null::bigint, 0::bigint, 1::bigint, 1::bigint, 0::numeric)$$,
  'goalkeeper totals infer single-keeper scores, preserve unknown minutes and exclude drafts');

reset role;
select * from finish();
rollback;
