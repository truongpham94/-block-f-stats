import Link from "next/link";
import { ClubHeader } from "@/components/layout/club-header";
import { Avatar } from "@/components/shared/avatar";
import { EmptyState, MetricStrip, SectionHeading } from "@/components/shared/page-elements";
import { SeasonFilter } from "@/components/shared/season-filter";
import { LeaderboardPodium } from "@/features/leaderboards/leaderboard-podium";
import { orderByRank, playerMetrics } from "@/features/leaderboards/ranking";
import { MatchScoreCard } from "@/features/matches/match-score-card";
import { rosterGroups } from "@/features/players/roster-groups";
import { queryHref, showAverage, showPercent } from "@/features/statistics/presentation";
import { activeMembers, avatarUrl, clubStats, goalkeeperStats, matchList, playerStats } from "@/features/statistics/public-data";
import { getPeriod, periodParams, type SearchParams } from "@/lib/period";
import { createPublicClient } from "@/lib/supabase/public";

export default async function Dashboard({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const client = createPublicClient();
  const period = await getPeriod(client, await searchParams);
  const params = periodParams(period);
  const [summary, players, { matches }, members, keepers] = await Promise.all([
    clubStats(client, period), playerStats(client, period), matchList(client, period, 1, 1), activeMembers(client), goalkeeperStats(client, period),
  ]);

  const latest = matches[0];
  const highlights = orderByRank(players, "captain_highlight_rank").slice(0, 3);
  const playerHref = (slug: string) => queryHref(`/players/${slug}`, params);
  const keeperStats = new Map(keepers.map((keeper) => [keeper.player_id, keeper]));
  const topKeepers = players.flatMap((player) => {
    const stats = keeperStats.get(player.player_id);
    return !player.is_guest && stats && stats.matches_recorded > 0 ? [{ player, stats }] : [];
  }).sort((a, b) => b.stats.clean_sheets - a.stats.clean_sheets
    || a.stats.goals_conceded_per_match - b.stats.goals_conceded_per_match
    || a.player.name.localeCompare(b.player.name, "vi")
    || a.player.player_id.localeCompare(b.player.player_id)).slice(0, 3);

  const groups = rosterGroups(players.filter((player) => !player.is_deleted && (player.is_active || player.is_guest))
    .map((player) => ({ ...player, avatar: avatarUrl(client, player.avatar_path) })), true);
  const guests = groups.find(({ key }) => key === "guests");
  const memberGroups = groups.filter(({ key }) => key !== "guests");

  function scoringLeaders(metric: "goals" | "assists", title: string) {
    const { rank: field, label } = playerMetrics[metric];
    const leaders = orderByRank(players, field).filter(({ player }) => player[metric] > 0).slice(0, 5);
    return (
      <section aria-label={title}>
        <SectionHeading title={title} href={queryHref("/leaderboards", { ...params, tab: "players", metric })} />
        <LeaderboardPodium featured unit={label} href={playerHref} players={leaders.map(({ player, rank }) => ({
          slug: player.slug, name: player.name, value: player[metric], rank, avatar: avatarUrl(client, player.avatar_path),
          is_guest: player.is_guest, jerseyNumber: player.jersey_number,
        }))} />
      </section>
    );
  }

  return (
    <>
      <ClubHeader members={members} homeHref={queryHref("/", params)} />
      <main id="main-content" className="public-main dashboard" tabIndex={-1}>
        <section className="season-hero" aria-labelledby="season-title">
          <div className="row between season-heading">
            <h1 id="season-title">Mùa giải {period.year}</h1>
            <div className="season-year"><SeasonFilter period={period} path="/" only="year" /></div>
          </div>
          <MetricStrip metrics={[[summary.matches, "Trận đấu"], [summary.goals, "Bàn thắng"], [summary.assists, "Kiến tạo"]]} />
        </section>
        <div className="row between dashboard-period">
          <p>{period.month ? `Thống kê tháng ${period.month}` : "Thống kê toàn mùa"}</p>
          <div className="season-month"><SeasonFilter period={period} path="/" only="month" /></div>
        </div>

        <div className="dashboard-featured">
          <section className="dashboard-latest" aria-label="Kết quả gần nhất">
            <SectionHeading title="Kết quả gần nhất" href={queryHref("/matches", params)} />
            {latest ? <MatchScoreCard match={latest} href={queryHref(`/matches/${latest.id}`, params)} /> :
              <EmptyState message="Chưa có trận đấu trong kỳ." />}
          </section>
          {scoringLeaders("goals", "Vua phá lưới")}
        </div>

        <div className="dashboard-modules">
          {scoringLeaders("assists", "Vua kiến tạo")}

          <section aria-label="CAP xuất sắc">
            <SectionHeading title="CAP xuất sắc" href={queryHref("/leaderboards", { ...params, tab: "captains" })} />
            {highlights.length ? (
              <div className="card highlight-list">
                {highlights.map(({ player, rank }) => (
                  <Link className="line rank-line highlight-row" key={player.slug} href={queryHref(`/players/${player.slug}`, { ...params, tab: "captain" })} prefetch={false}>
                    <span className="rank-badge" data-rank={rank}><span className="sr-only">Hạng </span>{rank}</span>
                    <Avatar name={player.name} src={avatarUrl(client, player.avatar_path)} />
                    <div className="grow">
                      <b>{player.name}</b>
                      <small>{player.captain_appearances} trận · {player.captain_wins} thắng · {player.captain_draws} hòa · {player.captain_losses} thua</small>
                    </div>
                    <div className="highlight-value"><strong>{showPercent(player.captain_win_rate)}</strong><small>Tỷ lệ thắng</small></div>
                  </Link>
                ))}
              </div>
            ) : <EmptyState message="Chưa có thống kê CAP trong kỳ." />}
          </section>

          <section aria-label="GK xuất sắc">
            <SectionHeading title="GK xuất sắc" />
            {topKeepers.length ? (
              <div className="card highlight-list">
                {topKeepers.map(({ player, stats }, index) => (
                  <Link className="line rank-line highlight-row" key={player.slug} href={playerHref(player.slug)} prefetch={false}>
                    <span className="rank-badge" data-rank={index + 1}><span className="sr-only">Hạng </span>{index + 1}</span>
                    <Avatar name={player.name} src={avatarUrl(client, player.avatar_path)} />
                    <div className="grow">
                      <b>{player.name}</b>
                      <small>{stats.clean_sheets} trận giữ sạch lưới · {stats.matches_recorded} trận có dữ liệu</small>
                    </div>
                    <div className="highlight-value"><strong>{showAverage(stats.goals_conceded_per_match)}</strong>{" "}<small>bàn/trận</small></div>
                  </Link>
                ))}
              </div>
            ) : <EmptyState message="Chưa có thống kê thủ môn trong kỳ." />}
          </section>
        </div>

        <section aria-label="Đội hình Block F">
          <SectionHeading title="Đội hình Block F" href={queryHref("/players", params)} />
          {(memberGroups.length > 0 || guests) ? (
            <div className="card squad-summary">
              {memberGroups.length > 0 && (
                <ul className="squad-positions">
                  {memberGroups.map(({ key, label, players: members }) => (
                    <li key={key}>
                      <Link href={queryHref("/players", { ...params, position: key === "unassigned" ? null : key })}>
                        <strong>{members.length}</strong><span>{label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {guests && (
                <details className="squad-guests">
                  <summary>Khách mời <span className="guest-badge">{guests.players.length} cầu thủ</span></summary>
                  <ul>{guests.players.map((player) => <li key={player.slug}><Link href={playerHref(player.slug)} prefetch={false}>{player.name}</Link></li>)}</ul>
                </details>
              )}
            </div>
          ) : <EmptyState message="Không tìm thấy cầu thủ." />}
        </section>
      </main>
    </>
  );
}
