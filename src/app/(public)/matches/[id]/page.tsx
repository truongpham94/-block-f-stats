import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClubHeader } from "@/components/layout/club-header";
import { PageHeading } from "@/components/shared/page-elements";
import { MatchScoreCard } from "@/features/matches/match-score-card";
import { queryHref, teamNames } from "@/features/statistics/presentation";
import { activeMembers, oneMatch } from "@/features/statistics/public-data";
import { getPeriod, periodParams, type SearchParams } from "@/lib/period";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = { title: "Chi tiết trận đấu" };

export default async function MatchDetails({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { id } = await params;
  const client = createPublicClient();
  const match = await oneMatch(client, id);
  if (!match) notFound();

  const requestedPeriod = await searchParams;
  const [members, period] = await Promise.all([
    activeMembers(client),
    getPeriod(client, { year: match.played_on.slice(0, 4), ...requestedPeriod }),
  ]);
  const query = periodParams(period);

  return (
    <>
      <ClubHeader members={members} homeHref={queryHref("/", query)} />
      <main id="main-content" className="public-main" tabIndex={-1}>
        <PageHeading title="Chi tiết trận đấu" back={queryHref("/matches", query)} />
        <MatchScoreCard match={match} variant="detail" />
        <div className="match-lineups">
          {(["red", "blue"] as const).map((color) => {
            const team = match.teams.find((entry) => entry.color === color);
            if (!team) return null;

            return (
              <section key={color} aria-label={teamNames[color]}>
                <div className="section"><h2 className={`lineup-title ${color}`}>{teamNames[color]}</h2></div>
                <div className="card table-wrap">
                  <table className="stat-table">
                    <caption className={team.own_goals_received > 0 ? undefined : "sr-only"}>
                      Đội hình {teamNames[color].toLocaleLowerCase("vi")}
                      {team.own_goals_received > 0 && ` · ${team.own_goals_received} bàn do đối thủ phản lưới`}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Cầu thủ</th>
                        <th scope="col">Bàn</th>
                        <th scope="col"><abbr title="Kiến tạo">KT</abbr></th>
                        <th scope="col"><span className="discipline-mark yellow" aria-hidden="true" /><span className="sr-only">Thẻ vàng</span></th>
                        <th scope="col"><span className="discipline-mark red" aria-hidden="true" /><span className="sr-only">Thẻ đỏ</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {team.lineup.toSorted((a, b) => (a.player?.jersey_number ?? Infinity) - (b.player?.jersey_number ?? Infinity) ||
                        (a.player?.name ?? "").localeCompare(b.player?.name ?? "", "vi") || a.player_id.localeCompare(b.player_id)).map((row) => (
                        <tr key={row.player_id}>
                          <td>
                            {row.player && (
                              <Link href={queryHref(`/players/${row.player.slug}`, query)} prefetch={false}>
                                <span>{row.player.name} {row.player.is_guest && <span className="guest-badge">Khách mời</span>} {row.player.slug === team.captain?.slug && <abbr className="captain-badge" title="Đội trưởng">CAP</abbr>}</span>
                              </Link>
                            )}
                          </td>
                          <td>{row.goals}</td><td>{row.assists}</td><td>{row.yellow_cards}</td><td>{row.red_cards}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </>
  );
}
