import { describe, expect, it } from "vitest";
import { captainStandings, orderByRank } from "@/features/leaderboards/ranking";
import type { PlayerStats } from "@/features/statistics/public-data";

const row = (slug: string, is_guest: boolean, goals_rank: number): PlayerStats => ({
  player_id: slug,
  slug,
  name: slug,
  is_guest,
  goals_rank,
  captain_appearances: 0,
} as unknown as PlayerStats);

describe("orderByRank", () => {
  it("never returns guests in a leaderboard, even if a rank is accidentally present", () => {
    const leaders = orderByRank([
      row("guest", true, 1),
      row("member", false, 2),
    ], "goals_rank");

    expect(leaders.map(({ player }) => player.slug)).toEqual(["member"]);
  });
});

describe("captainStandings", () => {
  it("shows unranked members after captains and excludes unranked archived players and guests", () => {
    const players = [
      { ...row("zeta", false, 1), captain_rank: null },
      { ...row("archived", false, 2), is_deleted: true, captain_rank: null },
      { ...row("guest", true, 3), captain_rank: null },
      { ...row("captain", false, 4), captain_rank: 1, captain_appearances: 2 },
      { ...row("alpha", false, 5), captain_rank: null },
    ];
    expect(captainStandings(players).map(({ player, rank }) => [player.slug, rank])).toEqual([
      ["captain", 1], ["alpha", null], ["zeta", null],
    ]);
  });
});
