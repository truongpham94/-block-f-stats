create or replace function public.stats_players(from_date date, to_date date)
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
    case when m.appearances > 0 and not p.is_guest then
      rank() over (partition by p.is_guest order by (m.appearances > 0) desc, m.goals desc)
    end,
    case when m.appearances > 0 and not p.is_guest then
      rank() over (partition by p.is_guest order by (m.appearances > 0) desc, m.assists desc)
    end,
    case when m.appearances > 0 and not p.is_guest then rank() over (partition by p.is_guest order by m.appearances desc) end,
    case when m.appearances > 0 and not p.is_guest then
      rank() over (partition by p.is_guest order by (m.appearances > 0) desc, m.yellow_cards desc)
    end,
    case when m.appearances > 0 and not p.is_guest then
      rank() over (partition by p.is_guest order by (m.appearances > 0) desc, m.red_cards desc)
    end,
    case when m.captain_appearances > 0 and not p.is_guest then
      rank() over (partition by p.is_guest order by m.captain_win_rate desc nulls last)
    end,
    case when m.captain_appearances > 0 and not p.is_guest then
      rank() over (partition by p.is_guest order by (m.captain_appearances > 0) desc, m.captain_win_rate desc nulls last)
    end
  from metrics m
  join public.players p on p.id = m.player_id
  order by m.name, m.player_id;
$$;

revoke all on function public.stats_players(date, date) from public, anon, authenticated, service_role;
grant execute on function public.stats_players(date, date) to anon, authenticated;
