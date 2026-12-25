import Link from "next/link";
import { ClubHeader } from "@/components/layout/club-header";
import { Avatar } from "@/components/shared/avatar";
import { EmptyState, MetricStrip, SectionHeading } from "@/components/shared/page-elements";
import { SeasonFilter } from "@/components/shared/season-filter";
import { LeaderboardPodium } from "@/features/leaderboards/leaderboard-podium";
import { orderByRank, playerMetrics } from "@/features/leaderboards/ranking";
import { MatchScoreCard } from "@/features/matches/match-score-card";
import { GroupedRoster } from "@/features/players/player-card";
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

  return (
    <>
      <ClubHeader members={members} homeHref={queryHref("/", params)}>
        <div className="season-hero">
          <div className="row between">
            <div><p className="eyebrow gold">Tổng quan mùa giải</p><h1>Mùa giải {period.year}</h1></div>
            <div className="season-year"><SeasonFilter period={period} path="/" only="year" /></div>
          </div>
          <MetricStrip metrics={[[summary.matches, "Trận đấu"], [summary.goals, "Bàn thắng"], [summary.assists, "Kiến tạo"]]} />
        </div>
      </ClubHeader>
      <main id="main-content" className="public-main" tabIndex={-1}>
        <div className="row between">
          <small>Thống kê mùa giải</small>
          <div className="season-month"><SeasonFilter period={period} path="/" only="month" /></div>
        </div>
        <SectionHeading title="Kết quả gần nhất" href={queryHref("/matches", params)} />
        {latest ? <MatchScoreCard match={latest} href={queryHref(`/matches/${latest.id}`, params)} /> :
          <EmptyState message="Chưa có trận đấu trong kỳ." />}

        <div className="dashboard-columns">
          {([["goals", "Vua phá lưới"], ["assists", "Vua kiến tạo"]] as const).map(([metric, title]) => {
            const { rank: field, label } = playerMetrics[metric];
            const podium = orderByRank(players, field).filter(({ player }) => player[metric] > 0).slice(0, 5);
            return (
              <div key={metric}>
                <SectionHeading title={title} href={queryHref("/leaderboards", { ...params, tab: "players", metric })} />
                <LeaderboardPodium unit={label} href={playerHref} players={podium.map(({ player, rank }) => ({
                  slug: player.slug, name: player.name, value: player[metric], rank, avatar: avatarUrl(client, player.avatar_path), is_guest: player.is_guest,
                }))} />
              </div>
            );
          })}
        </div>

        <SectionHeading title="CAP xuất sắc" href={queryHref("/leaderboards", { ...params, tab: "captains" })} />
        <div className="card dark">
          {highlights.length ? highlights.map(({ player, rank }) => (
            <Link className="line rank-line" key={player.slug} href={queryHref(`/players/${player.slug}`, { ...params, tab: "captain" })}>
              <b className="gold">{String(rank).padStart(2, "0")}</b>
              <Avatar name={player.name} src={avatarUrl(client, player.avatar_path)} />
              <div className="grow">
                <b>{player.name}</b><br />
                <small>{player.captain_appearances} trận · {player.captain_wins} thắng · {player.captain_draws} hòa · {player.captain_losses} thua</small>
              </div>
              <strong className="gold">{showPercent(player.captain_win_rate)}</strong>
            </Link>
          )) : <small>Chưa có thống kê CAP trong kỳ.</small>}
        </div>

        <section aria-label="GK xuất sắc">
          <SectionHeading title="GK xuất sắc" />
          <div className="card dark">
            {topKeepers.length ? topKeepers.map(({ player, stats }, index) => (
              <Link className="line rank-line" key={player.slug} href={playerHref(player.slug)}>
                <b className="gold">{String(index + 1).padStart(2, "0")}</b>
                <Avatar name={player.name} src={avatarUrl(client, player.avatar_path)} />
                <div className="grow">
                  <b>{player.name}</b><br />
                  <small>{stats.clean_sheets} trận giữ sạch lưới · {stats.matches_recorded} trận có dữ liệu</small>
                </div>
                <strong className="gold">{showAverage(stats.goals_conceded_per_match)} bàn/trận</strong>
              </Link>
            )) : <small>Chưa có thống kê thủ môn trong kỳ.</small>}
          </div>
        </section>

        <SectionHeading title="Đội hình Block F" href={queryHref("/players", params)} />
        <GroupedRoster href={playerHref} showAllGuests players={players.filter((player) => !player.is_deleted && (player.is_active || player.is_guest))
          .map((player) => ({ ...player, avatar: avatarUrl(client, player.avatar_path) }))} />
      </main>
    </>
  );
}
