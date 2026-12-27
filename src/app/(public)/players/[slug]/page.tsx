import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClubHeader } from "@/components/layout/club-header";
import { EmptyState, MetricTiles, PageHeading, SectionHeading, Tabs } from "@/components/shared/page-elements";
import { Pagination } from "@/components/shared/pagination";
import { QuerySelect } from "@/components/shared/query-select";
import { SeasonFilter } from "@/components/shared/season-filter";
import { CaptainPerformanceCard } from "@/features/captains/captain-performance-card";
import { orderByRank } from "@/features/leaderboards/ranking";
import { PlayerMatchCard } from "@/features/matches/player-match-card";
import { PlayerHero } from "@/features/players/player-hero";
import { PerformanceChart } from "@/features/statistics/performance-chart";
import { outcomes, publicPage, queryHref, showAverage, showDate, showPercent } from "@/features/statistics/presentation";
import {
  activeMembers, avatarUrl, matchDetailsFor, playerAppearances, playerStats,
} from "@/features/statistics/public-data";
import { StatisticsBentoGrid } from "@/features/statistics/statistics-bento-grid";
import { firstParam, getPeriod, periodParams, type SearchParams } from "@/lib/period";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = { title: "Hồ sơ cầu thủ" };

const profileTabs = {
  overview: "Tổng quan",
  personal: "Cá nhân",
  matches: "Trận đấu",
  captain: "CAP",
};
type ProfileTab = keyof typeof profileTabs;
const formLabels = { win: "T", draw: "H", loss: "B" };

export default async function PlayerProfile({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const currentTab = firstParam(query.tab);
  const tab = (Object.keys(profileTabs) as ProfileTab[]).find((key) => key === currentTab) ?? "overview";
  const chosenOutcome = firstParam(query.outcome);
  const outcome = chosenOutcome === "win" || chosenOutcome === "draw" || chosenOutcome === "loss" ? chosenOutcome : undefined;
  const chosenCaptain = firstParam(query.captain);
  const captain = chosenCaptain === "yes" ? true : chosenCaptain === "no" ? false : undefined;
  const client = createPublicClient();
  const period = await getPeriod(client, query);
  const periodQuery = periodParams(period);
  const matchQuery = { ...periodQuery, tab, ...(outcome ? { outcome } : {}), ...(captain !== undefined ? { captain: captain ? "yes" : "no" } : {}) };
  const path = `/players/${slug}`;
  const page = publicPage(query);
  const [stats, members] = await Promise.all([playerStats(client, period), activeMembers(client)]);
  const player = stats.find((entry) => entry.slug === slug);
  if (!player) notFound();
  const goalsRank = player.goals > 0 && player.goals_rank !== null
    ? orderByRank(stats, "goals_rank").find((entry) => entry.player.player_id === player.player_id)?.rank
    : undefined;
  if (player.is_deleted) {
    const { data: history, error } = await client.from("published_appearances")
      .select("match_id").eq("player_id", player.player_id).limit(1);
    if (error) throw error;
    if (!history.length) notFound();
  }

  const { rows, hasNext } = await playerAppearances(client, period, player.player_id, {
    page: tab === "matches" || tab === "captain" ? page : 1,
    size: tab === "overview" || tab === "personal" ? 6 : undefined,
    outcome: tab === "matches" ? outcome : undefined,
    captain: tab === "captain" ? true : tab === "matches" ? captain : undefined,
  });
  const detailRows = tab === "overview" ? rows.slice(0, 1) : tab === "personal" ? [] : rows;
  const details = detailRows.map((row) => row.match_id);
  const matches = await matchDetailsFor(client, details);
  const open = firstParam(query.open);
  const matchCard = (appearance: (typeof rows)[number]) => (
    <PlayerMatchCard key={appearance.match_id} appearance={appearance} open={appearance.match_id === open}
      match={matches.find((match) => match.id === appearance.match_id)}
      href={queryHref(`/matches/${appearance.match_id}`, periodQuery)} />
  );
  const trend = (tab === "overview" || tab === "personal") && (
    <PerformanceChart data={rows.toReversed().map((row) => ({
      id: row.match_id, label: showDate(row.played_on).slice(0, 5), goals: row.goals, assists: row.assists,
    }))} />
  );

  return (
    <>
      <ClubHeader members={members} homeHref={queryHref("/", periodQuery)} />
      <main id="main-content" className="public-main" tabIndex={-1}>
        <PageHeading title="Hồ sơ cầu thủ" back={queryHref("/players", periodQuery)} />
        <PlayerHero player={player} avatar={avatarUrl(client, player.avatar_path)} goalsRank={goalsRank} />
        <SeasonFilter period={period} path={path} params={tab === "matches" ? matchQuery : { tab }} />
        <Tabs label="Thống kê cầu thủ" links={(Object.entries(profileTabs) as [ProfileTab, string][]).map(([key, label]) => ({
          href: queryHref(path, { ...periodQuery, tab: key }), label, active: key === tab,
        }))} />

        {tab === "overview" && (
          <div className="profile-overview">
            <div>
              <StatisticsBentoGrid player={player} />
              <SectionHeading title="Phong độ gần đây" />
              {rows.length ? (
                <div className="card row between">
                  {rows.slice(0, 5).reverse().map((row) => (
                    <Link className="form-pill" key={row.match_id}
                      href={`${queryHref(path, { ...periodQuery, tab: "matches", open: row.match_id })}#appearance-${row.match_id}`}>
                      <span className={`pill ${row.outcome}`}>{formLabels[row.outcome]}</span>
                      <span className="sr-only">{outcomes[row.outcome]} ngày {showDate(row.played_on)}, xem trận</span>
                    </Link>
                  ))}
                </div>
              ) : <EmptyState message="Chưa có trận đấu." />}
              {trend}
            </div>
            <div>
              <SectionHeading title="Hiệu suất đội trưởng" />
              <CaptainPerformanceCard {...player} />
              <Link className="button wide" href={queryHref(path, { ...periodQuery, tab: "captain" })} scroll={false}>Xem chi tiết CAP</Link>
              <SectionHeading title="Trận gần nhất" />
              {rows[0] ? matchCard(rows[0]) : <EmptyState message="Chưa có trận đấu." />}
            </div>
          </div>
        )}

        {tab === "personal" && (
          <>
            <SectionHeading title="Hiệu suất tấn công" />
            <MetricTiles metrics={[
              [player.goals, "Bàn thắng"], [player.assists, "Kiến tạo"], [player.goal_contribution, "G+A"],
              [showAverage(player.goals_per_match), "Bàn/trận"], [showAverage(player.assists_per_match), "Kiến tạo/trận"],
              [showAverage(player.contributions_per_match), "G+A/trận"],
            ]} />
            {trend}
            <SectionHeading title="Thống kê nâng cao" />
            <dl className="card">
              {([
                ["Trận có ghi bàn", player.scoring_matches], ["Tỷ lệ trận ghi bàn", showPercent(player.scoring_rate)],
                ["Trận có kiến tạo", player.assisting_matches], ["Cú đúp trở lên", player.braces],
                ["Hat-trick trở lên", player.hat_tricks], ["Đóng góp bàn thắng đội", showPercent(player.contribution_rate)],
              ] as const).map(([label, value]) => <div key={label} className="line"><dt className="grow">{label}</dt><dd><b>{value}</b></dd></div>)}
            </dl>
            <SectionHeading title="Kỷ luật" />
            <MetricTiles metrics={[[player.yellow_cards, "Thẻ vàng"], [player.red_cards, "Thẻ đỏ"], [showAverage(player.cards_per_match), "Thẻ/trận"]]} />
            <SectionHeading title="Kết quả thi đấu" />
            <MetricTiles metrics={[[player.wins, "Thắng"], [player.draws, "Hòa"], [player.losses, "Thua"], [showPercent(player.win_rate), "Tỷ lệ thắng"]]} />
          </>
        )}

        {tab === "matches" && (
          <>
            <div className="filters">
              <QuerySelect label="Kết quả" name="outcome" value={outcome ?? ""} path={path} params={matchQuery} options={[
                { value: "", label: "Mọi kết quả" },
                ...Object.entries(outcomes).map(([value, label]) => ({ value, label })),
              ]} />
              <QuerySelect label="Vai trò" name="captain" value={chosenCaptain === "yes" || chosenCaptain === "no" ? chosenCaptain : ""} path={path} params={matchQuery} options={[
                { value: "", label: "Mọi vai trò" }, { value: "yes", label: "Làm CAP" }, { value: "no", label: "Không làm CAP" },
              ]} />
            </div>
            {rows.length ? rows.map(matchCard) : <EmptyState message="Không có trận phù hợp." />}
            <Pagination path={path} page={page} hasNext={hasNext} query={matchQuery} />
          </>
        )}

        {tab === "captain" && (
          <>
            <CaptainPerformanceCard {...player} />
            <MetricTiles metrics={[
              [player.captain_points, "Điểm CAP"], [showAverage(player.captain_points_per_match), "Điểm/trận"],
              [player.captain_goal_difference, "Hiệu số"], [player.captain_goals_for, "Bàn đội ghi"],
              [player.captain_goals_against, "Bàn đội thủng"], [showAverage(player.captain_team_goals_per_match), "Bàn đội/trận"],
            ]} />
            <SectionHeading title="So sánh vai trò" />
            <div className="card">
              {[
                { title: "Khi làm CAP", rate: player.captain_win_rate, wins: player.captain_wins, count: player.captain_appearances },
                { title: "Khi không làm CAP", rate: player.non_captain_win_rate, wins: player.non_captain_wins, count: player.non_captain_appearances },
              ].map(({ title, rate, wins, count }) => (
                <div className="line" key={title}>
                  <div className="grow">
                    <div className="row between"><b>{title}</b><b>{showPercent(rate)}</b></div>
                    <div className="bar" aria-hidden="true"><span className="bar-compare" style={{ width: `${100 * (rate ?? 0)}%` }} /></div>
                    <small>{wins} thắng / {count} trận</small>
                  </div>
                </div>
              ))}
            </div>
            <SectionHeading title="Đóng góp cá nhân khi làm CAP" />
            <MetricTiles metrics={[
              [player.captain_goals, "Bàn"], [player.captain_assists, "Kiến tạo"],
              [showAverage(player.captain_contributions_per_match), "G+A/trận"],
            ]} />
            <SectionHeading title="Lịch sử làm đội trưởng" />
            {rows.length ? rows.map(matchCard) : <EmptyState message="Chưa có trận làm CAP." />}
            <Pagination path={path} page={page} hasNext={hasNext} query={{ ...periodQuery, tab }} />
          </>
        )}
      </main>
    </>
  );
}
