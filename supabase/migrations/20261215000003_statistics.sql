create view public.published_appearances with (security_invoker = true) as
select
  appearance.match_id,
  match.played_on,
  appearance.player_id,
  team.color as team_color,
  team.score as team_score,
  opponent.score as opponent_score,
  team.captain_id as team_captain_id,
  opponent.captain_id as opponent_captain_id,
  coalesce(team.captain_id = appearance.player_id, false) as is_captain,
  (case when team.score > opponent.score then 'win'
        when team.score < opponent.score then 'loss'
        else 'draw' end)::public.match_outcome as outcome,
  appearance.goals,
  appearance.assists,
  appearance.yellow_cards,
  appearance.red_cards,
  (appearance.goals::numeric + appearance.assists) / nullif(team.score, 0) as contribution_rate
from public.matches match
join public.match_players appearance on appearance.match_id = match.id
join public.match_teams team on team.id = appearance.match_team_id and team.match_id = match.id
join public.match_teams opponent on opponent.match_id = match.id and opponent.color <> team.color
where match.status = 'published';

revoke all on public.published_appearances from public, anon, authenticated;
grant select on public.published_appearances to anon, authenticated;

create function public.stats_club(from_date date, to_date date)
returns table (matches bigint, goals bigint, assists bigint, players bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  with period_matches as (
    select id from public.matches where status = 'published' and played_on between from_date and to_date
  ), appearances as (
    select player_id, assists from public.published_appearances where played_on between from_date and to_date
  )
  select
    (select count(*) from period_matches),
    (select coalesce(sum(team.score), 0) from public.match_teams team join period_matches match on team.match_id = match.id),
    coalesce(sum(assists), 0),
    count(distinct player_id)
  from appearances;
$$;

create function public.stats_players(from_date date, to_date date)
returns table (
  player_id uuid, slug text, name text, jersey_number integer, "position" public.player_position,
  avatar_path text, is_active boolean, appearances bigint, goals bigint, assists bigint,
  yellow_cards bigint, red_cards bigint, goal_contribution bigint, contribution_rate numeric,
  goals_per_match numeric, assists_per_match numeric, contributions_per_match numeric, cards_per_match numeric,
  wins bigint, draws bigint, losses bigint, win_rate numeric, scoring_matches bigint,
  scoring_rate numeric, assisting_matches bigint, braces bigint, hat_tricks bigint,
  captain_appearances bigint, captain_wins bigint, captain_draws bigint, captain_losses bigint,
  captain_win_rate numeric, captain_points bigint, captain_points_per_match numeric,
  captain_goals_for bigint, captain_goals_against bigint, captain_goal_difference bigint,
  captain_goals bigint, captain_assists bigint, captain_contributions_per_match numeric,
  captain_team_goals_per_match numeric, non_captain_appearances bigint, non_captain_wins bigint,
  non_captain_win_rate numeric, goals_rank bigint, assists_rank bigint, appearances_rank bigint,
  yellow_cards_rank bigint, red_cards_rank bigint, captain_rank bigint, captain_highlight_rank bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with period_stats as (
    select
      a.player_id, count(*) as appearances, sum(a.goals) as goals, sum(a.assists) as assists,
      sum(a.yellow_cards) as yellow_cards, sum(a.red_cards) as red_cards, sum(a.team_score) as team_goals,
      count(*) filter (where a.outcome = 'win') as wins,
      count(*) filter (where a.outcome = 'draw') as draws,
      count(*) filter (where a.outcome = 'loss') as losses,
      count(*) filter (where a.goals > 0) as scoring_matches,
      count(*) filter (where a.assists > 0) as assisting_matches,
      count(*) filter (where a.goals >= 2) as braces,
      count(*) filter (where a.goals >= 3) as hat_tricks,
      count(*) filter (where a.is_captain) as captain_appearances,
      count(*) filter (where a.is_captain and a.outcome = 'win') as captain_wins,
      count(*) filter (where a.is_captain and a.outcome = 'draw') as captain_draws,
      count(*) filter (where a.is_captain and a.outcome = 'loss') as captain_losses,
      coalesce(sum(a.team_score) filter (where a.is_captain), 0) as captain_goals_for,
      coalesce(sum(a.opponent_score) filter (where a.is_captain), 0) as captain_goals_against,
      coalesce(sum(a.goals) filter (where a.is_captain), 0) as captain_goals,
      coalesce(sum(a.assists) filter (where a.is_captain), 0) as captain_assists,
      count(*) filter (where not a.is_captain) as non_captain_appearances,
      count(*) filter (where not a.is_captain and a.outcome = 'win') as non_captain_wins
    from public.published_appearances a
    where a.played_on between from_date and to_date
    group by a.player_id
  ), metrics as (
    select
      p.id as player_id, p.slug, p.name, p.jersey_number, p.position, p.avatar_path, p.is_active,
      coalesce(s.appearances, 0) as appearances, coalesce(s.goals, 0) as goals, coalesce(s.assists, 0) as assists,
      coalesce(s.yellow_cards, 0) as yellow_cards, coalesce(s.red_cards, 0) as red_cards,
      coalesce(s.goals + s.assists, 0) as goal_contribution,
      (s.goals + s.assists)::numeric / nullif(s.team_goals, 0) as contribution_rate,
      s.goals::numeric / nullif(s.appearances, 0) as goals_per_match,
      s.assists::numeric / nullif(s.appearances, 0) as assists_per_match,
      (s.goals + s.assists)::numeric / nullif(s.appearances, 0) as contributions_per_match,
      (s.yellow_cards + s.red_cards)::numeric / nullif(s.appearances, 0) as cards_per_match,
      coalesce(s.wins, 0) as wins, coalesce(s.draws, 0) as draws, coalesce(s.losses, 0) as losses,
      s.wins::numeric / nullif(s.appearances, 0) as win_rate,
      coalesce(s.scoring_matches, 0) as scoring_matches,
      s.scoring_matches::numeric / nullif(s.appearances, 0) as scoring_rate,
      coalesce(s.assisting_matches, 0) as assisting_matches,
      coalesce(s.braces, 0) as braces, coalesce(s.hat_tricks, 0) as hat_tricks,
      coalesce(s.captain_appearances, 0) as captain_appearances,
      coalesce(s.captain_wins, 0) as captain_wins, coalesce(s.captain_draws, 0) as captain_draws,
      coalesce(s.captain_losses, 0) as captain_losses,
      s.captain_wins::numeric / nullif(s.captain_appearances, 0) as captain_win_rate,
      coalesce(3 * s.captain_wins + s.captain_draws, 0) as captain_points,
      (3 * s.captain_wins + s.captain_draws)::numeric / nullif(s.captain_appearances, 0) as captain_points_per_match,
      coalesce(s.captain_goals_for, 0) as captain_goals_for,
      coalesce(s.captain_goals_against, 0) as captain_goals_against,
      coalesce(s.captain_goals_for - s.captain_goals_against, 0) as captain_goal_difference,
      coalesce(s.captain_goals, 0) as captain_goals,
      coalesce(s.captain_assists, 0) as captain_assists,
      (s.captain_goals + s.captain_assists)::numeric / nullif(s.captain_appearances, 0) as captain_contributions_per_match,
      s.captain_goals_for::numeric / nullif(s.captain_appearances, 0) as captain_team_goals_per_match,
      coalesce(s.non_captain_appearances, 0) as non_captain_appearances,
      coalesce(s.non_captain_wins, 0) as non_captain_wins,
      s.non_captain_wins::numeric / nullif(s.non_captain_appearances, 0) as non_captain_win_rate
    from public.players p
    left join period_stats s on s.player_id = p.id
  )
  select m.*,
    case when m.appearances > 0 then rank() over (order by (m.appearances > 0) desc, m.goals desc) end,
    case when m.appearances > 0 then rank() over (order by (m.appearances > 0) desc, m.assists desc) end,
    case when m.appearances > 0 then rank() over (order by m.appearances desc) end,
    case when m.appearances > 0 then rank() over (order by (m.appearances > 0) desc, m.yellow_cards desc) end,
    case when m.appearances > 0 then rank() over (order by (m.appearances > 0) desc, m.red_cards desc) end,
    case when m.captain_appearances > 0 then rank() over (order by m.captain_win_rate desc nulls last) end,
    case when m.captain_appearances >= 3 then
      rank() over (order by (m.captain_appearances >= 3) desc, m.captain_win_rate desc nulls last)
    end
  from metrics m
  order by m.name, m.player_id;
$$;

revoke all on function public.stats_club(date, date), public.stats_players(date, date) from public, anon, authenticated, service_role;
grant execute on function public.stats_club(date, date), public.stats_players(date, date) to anon, authenticated;

create function public.report_snapshot(from_date date, to_date date)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'admin_required' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object(
      'players', (
        select coalesce(jsonb_agg(to_jsonb(p) order by p.name, p.player_id), '[]')
        from public.stats_players(from_date, to_date) p
      ),
      'appearances', (
        select coalesce(jsonb_agg(to_jsonb(a) order by a.played_on desc, a.match_id, a.team_color, a.player_id), '[]')
        from public.published_appearances a where a.played_on between from_date and to_date
      ),
      'matches', (
        select coalesce(jsonb_agg(to_jsonb(m) order by m.played_on desc, m.id), '[]')
        from (
          select match.id, match.played_on, match.venue,
            red.score as red_score, blue.score as blue_score,
            red.captain_id as red_captain_id, blue.captain_id as blue_captain_id,
            red.own_goals_received as red_own_goals_received, blue.own_goals_received as blue_own_goals_received
          from public.matches match
          join public.match_teams red on red.match_id = match.id and red.color = 'red'
          join public.match_teams blue on blue.match_id = match.id and blue.color = 'blue'
          where match.status = 'published' and match.played_on between from_date and to_date
        ) m
      )
    )
  );
end
$$;
revoke all on function public.report_snapshot(date, date) from public, anon, authenticated, service_role;
grant execute on function public.report_snapshot(date, date) to authenticated;
