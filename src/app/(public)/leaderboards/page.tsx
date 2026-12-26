import type { Metadata } from "next";
import Link from "next/link";
import { ClubHeader } from "@/components/layout/club-header";
import { EmptyState, PageHeading, Tabs } from "@/components/shared/page-elements";
import { QuerySelect } from "@/components/shared/query-select";
import { SeasonFilter } from "@/components/shared/season-filter";
import { LeaderboardPodium } from "@/features/leaderboards/leaderboard-podium";
import { captainStandings, orderByRank, playerMetrics } from "@/features/leaderboards/ranking";
import { queryHref, showPercent } from "@/features/statistics/presentation";
import { activeMembers, avatarUrl, playerStats } from "@/features/statistics/public-data";
import { firstParam, getPeriod, periodParams, type SearchParams } from "@/lib/period";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = { title: "Bảng xếp hạng" };

export default async function Leaderboards({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const path = "/leaderboards";
  const query = await searchParams;
  const tab = firstParam(query.tab) === "captains" ? "captains" : "players";
  const selected = firstParam(query.metric);
  const metric = (Object.keys(playerMetrics) as (keyof typeof playerMetrics)[]).find((key) => key === selected) ?? "goals";
  const client = createPublicClient();
  const period = await getPeriod(client, query);
  const params = periodParams(period);
  const filters = { ...params, tab, ...(tab === "players" ? { metric } : {}) };
  const [stats, members] = await Promise.all([playerStats(client, period), activeMembers(client)]);
  const sort = playerMetrics[metric];
  const rankedPlayers = tab === "players" ? orderByRank(stats, sort.rank) : [];
  const leaders = tab === "players" ? rankedPlayers : captainStandings(stats);
  const href = (slug: string) => queryHref(`/players/${slug}`, { ...params, tab: tab === "captains" ? "captain" : "overview" });
  const podium = rankedPlayers.filter(({ player }) => player[sort.value] > 0).slice(0, 5);

  return (
    <>
      <ClubHeader members={members} homeHref={queryHref("/", params)} />
      <main id="main-content" className="public-main" tabIndex={-1}>
        <PageHeading title="Bảng xếp hạng" />
        <SeasonFilter period={period} path={path} params={filters} />
        <Tabs label="Loại bảng xếp hạng" links={[
          { href: queryHref(path, { ...params, tab: "players", metric }), label: "Cầu thủ", active: tab === "players" },
          { href: queryHref(path, { ...params, tab: "captains" }), label: "Đội trưởng", active: tab === "captains" },
        ]} />
        {tab === "players" ? (
          <>
            <QuerySelect label="Sắp xếp theo" name="metric" value={metric} path={path} params={filters}
              options={Object.entries(playerMetrics).map(([value, detail]) => ({ value, label: detail.label }))} />
            {(metric === "goals" || metric === "assists") && leaders.length > 0 && (
              <LeaderboardPodium unit={sort.label} href={href} players={podium.map(({ player, rank }) => ({
                slug: player.slug, name: player.name, value: player[sort.value], rank,
                avatar: avatarUrl(client, player.avatar_path), is_guest: player.is_guest,
              }))} />
            )}
          </>
        ) : <p className="muted">Xếp theo tỷ lệ thắng khi làm CAP. Cầu thủ chưa làm CAP trong kỳ nằm cuối bảng.</p>}
        {leaders.length ? (
          <div className="card table-wrap">
            <table className="stat-table standings-table">
              <caption className="sr-only">{tab === "players" ? "Xếp hạng cầu thủ" : "Xếp hạng đội trưởng"}</caption>
              <thead>
                {tab === "players" ? (
                  <tr>
                    <th scope="col">Hạng</th>
                    <th scope="col">Cầu thủ</th>
                    <th scope="col">Trận</th>
                    <th scope="col">Bàn</th>
                    <th scope="col"><abbr title="Kiến tạo">KT</abbr></th>
                    <th scope="col"><span className="discipline-mark yellow" aria-hidden="true" /><span className="sr-only">Thẻ vàng</span></th>
                    <th scope="col"><span className="discipline-mark red" aria-hidden="true" /><span className="sr-only">Thẻ đỏ</span></th>
                  </tr>
                ) : (
                  <tr>
                    <th scope="col">Hạng</th>
                    <th scope="col">Cầu thủ</th>
                    <th scope="col">CAP</th>
                    <th scope="col"><abbr title="Thắng">T</abbr></th>
                    <th scope="col"><abbr title="Hòa">H</abbr></th>
                    <th scope="col"><abbr title="Thua">B</abbr></th>
                    <th scope="col"><abbr title="Tỷ lệ thắng">%</abbr></th>
                  </tr>
                )}
              </thead>
              <tbody>
                {leaders.map(({ player }, index) => (
                  <tr key={player.player_id}>
                    <td>{index + 1}</td>
                    <td><Link href={href(player.slug)}>{player.name}</Link></td>
                    {tab === "players" ? (
                      <>
                        <td>{player.appearances}</td><td>{player.goals}</td><td>{player.assists}</td>
                        <td>{player.yellow_cards}</td><td>{player.red_cards}</td>
                      </>
                    ) : (
                      <>
                        <td>{player.captain_appearances}</td><td>{player.captain_wins}</td><td>{player.captain_draws}</td>
                        <td>{player.captain_losses}</td><td>{showPercent(player.captain_win_rate)}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState message="Chưa có dữ liệu xếp hạng trong kỳ." />}
      </main>
    </>
  );
}
