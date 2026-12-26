import type { Metadata } from "next";
import { ClubHeader } from "@/components/layout/club-header";
import { PageHeading, Tabs } from "@/components/shared/page-elements";
import { GroupedRoster } from "@/features/players/player-card";
import { normalizeName, positionCodes, positions, queryHref } from "@/features/statistics/presentation";
import { activeMembers, avatarUrl, playerStats } from "@/features/statistics/public-data";
import { firstParam, getPeriod, periodParams, type SearchParams } from "@/lib/period";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = { title: "Cầu thủ" };

export default async function Players({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const q = (firstParam(query.q) ?? "").trim().slice(0, 100);
  const filter = firstParam(query.position);
  const position = Object.keys(positions).find((key) => key === filter);
  const client = createPublicClient();
  const period = await getPeriod(client, query);
  const params = periodParams(period);
  const [roster, members] = await Promise.all([playerStats(client, period), activeMembers(client)]);
  const keyword = normalizeName(q.replace(/^#/, ""));
  const matches = roster.filter((player) => (
    !player.is_deleted && (!position || player.is_guest || player.position === position) &&
    (!keyword || normalizeName(player.name).includes(keyword) || (player.jersey_number !== null && String(player.jersey_number).includes(keyword)))
  ));

  return (
    <>
      <ClubHeader members={members} homeHref={queryHref("/", params)} />
      <main id="main-content" className="public-main" tabIndex={-1}>
        <PageHeading title="Đội hình Block F" />
        <div className="roster-controls">
          <form action="/players" className="search-form" role="search">
            {Object.entries(params).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
            {position && <input type="hidden" name="position" value={position} />}
            <input key={q} type="search" name="q" aria-label="Tìm tên hoặc số áo" placeholder="Tìm tên hoặc số áo" defaultValue={q} maxLength={100} />
            <button className="button primary" type="submit">Tìm</button>
          </form>
          <Tabs label="Lọc theo vị trí" links={[
            { href: queryHref("/players", { ...params, q }), label: "Tất cả", active: !position },
            ...(Object.keys(positions) as (keyof typeof positions)[]).map((key) => ({
              label: positionCodes[key], title: positions[key], href: queryHref("/players", { ...params, q, position: key }), active: position === key,
            })),
          ]} />
        </div>
        <GroupedRoster players={matches.map((player) => ({ ...player, avatar: avatarUrl(client, player.avatar_path) }))}
          href={(slug) => queryHref(`/players/${slug}`, params)} />
      </main>
    </>
  );
}
