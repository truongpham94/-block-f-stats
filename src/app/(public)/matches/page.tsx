import type { Metadata } from "next";
import { ClubHeader } from "@/components/layout/club-header";
import { EmptyState, PageHeading, SectionHeading } from "@/components/shared/page-elements";
import { Pagination } from "@/components/shared/pagination";
import { SeasonFilter } from "@/components/shared/season-filter";
import { MatchScoreCard } from "@/features/matches/match-score-card";
import { publicPage, queryHref } from "@/features/statistics/presentation";
import { activeMembers, matchList, type MatchSummary } from "@/features/statistics/public-data";
import { getPeriod, periodParams, type SearchParams } from "@/lib/period";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = { title: "Lịch sử trận đấu" };

export default async function Matches({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const page = publicPage(query);
  const client = createPublicClient();
  const period = await getPeriod(client, query);
  const params = periodParams(period);
  const [{ matches, hasNext }, members] = await Promise.all([matchList(client, period, page), activeMembers(client)]);
  const featured = page === 1 ? matches[0] : undefined;
  const monthly = new Map<string, MatchSummary[]>();
  for (const match of featured ? matches.slice(1) : matches) {
    const month = match.played_on.slice(0, 7);
    const group = monthly.get(month);
    if (group) group.push(match);
    else monthly.set(month, [match]);
  }
  const matchHref = (id: string) => queryHref(`/matches/${id}`, params);

  return (
    <>
      <ClubHeader members={members} homeHref={queryHref("/", params)} />
      <main id="main-content" className="public-main" tabIndex={-1}>
        <PageHeading title="Lịch sử trận đấu" />
        <SeasonFilter period={period} path="/matches" />
        {featured && (
          <section aria-label="Kết quả gần nhất">
            <SectionHeading title="Kết quả gần nhất" />
            <MatchScoreCard match={featured} href={matchHref(featured.id)} />
          </section>
        )}
        {[...monthly].map(([month, entries]) => {
          const [year, number] = month.split("-");
          return (
            <section key={month} aria-labelledby={`match-month-${month}`} className="match-month">
              <div className="section"><h2 id={`match-month-${month}`}>Tháng {Number(number)} · {year}</h2></div>
              {entries.map((match) => <MatchScoreCard key={match.id} match={match} href={matchHref(match.id)} variant="compact" />)}
            </section>
          );
        })}
        {!matches.length && <EmptyState message="Chưa có trận đấu trong kỳ." />}
        <Pagination path="/matches" query={params} page={page} hasNext={hasNext} />
      </main>
    </>
  );
}
