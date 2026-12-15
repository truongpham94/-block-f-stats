import type { Metadata } from "next";
import { ClubHeader } from "@/components/layout/club-header";
import { EmptyState, PageHeading } from "@/components/shared/page-elements";
import { Pagination } from "@/components/shared/pagination";
import { SeasonFilter } from "@/components/shared/season-filter";
import { MatchScoreCard } from "@/features/matches/match-score-card";
import { publicPage, queryHref } from "@/features/statistics/presentation";
import { activeMembers, matchList } from "@/features/statistics/public-data";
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

  return (
    <>
      <ClubHeader members={members} homeHref={queryHref("/", params)} />
      <main id="main-content" className="public-main" tabIndex={-1}>
        <PageHeading title="Lịch sử trận đấu" />
        <SeasonFilter period={period} path="/matches" />
        {matches.map((match) => <MatchScoreCard key={match.id} match={match} href={queryHref(`/matches/${match.id}`, params)} />)}
        {!matches.length && <EmptyState message="Chưa có trận đấu trong kỳ." />}
        <Pagination path="/matches" query={params} page={page} hasNext={hasNext} />
      </main>
    </>
  );
}
