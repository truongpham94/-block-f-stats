import { describe, expect, it } from "vitest";
import { orderByRank } from "@/features/leaderboards/ranking";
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
