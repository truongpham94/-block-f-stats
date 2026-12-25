import { describe, expect, it } from "vitest";
import { rosterGroups, type RosterPlayer } from "@/features/players/roster-groups";

const player = (slug: string, options: Partial<RosterPlayer> = {}): RosterPlayer => ({
  slug,
  name: slug,
  jersey_number: null,
  position: null,
  is_active: true,
  is_guest: false,
  avatar: null,
  appearances: 0,
  ...options,
});

describe("rosterGroups", () => {
  it("groups guests separately and shows only the five with the most appearances", () => {
    const players = [
      player("member-forward", { position: "forward" }),
      player("member-unassigned"),
      ...Array.from({ length: 7 }, (_, index) => player(`guest-${index + 1}`, {
        is_guest: true,
        position: index === 0 ? "goalkeeper" : null,
        appearances: index + 1,
      })),
    ];

    const groups = rosterGroups(players);
    const guestGroup = groups.find(({ key }) => key === "guests");

    expect(guestGroup?.label).toBe("Khách mời");
    expect(guestGroup?.players.map(({ slug }) => slug)).toEqual([
      "guest-7", "guest-6", "guest-5", "guest-4", "guest-3",
    ]);
    expect(rosterGroups(players, true).find(({ key }) => key === "guests")?.players.map(({ slug }) => slug)).toEqual([
      "guest-7", "guest-6", "guest-5", "guest-4", "guest-3", "guest-2", "guest-1",
    ]);
    expect(groups.filter(({ key }) => key !== "guests").flatMap(({ players: entries }) => entries.map(({ slug }) => slug)))
      .not.toContain("guest-1");
    expect(groups.find(({ key }) => key === "unassigned")?.players.map(({ slug }) => slug)).toEqual(["member-unassigned"]);
  });

  it("uses a deterministic name order when guests have equal appearances", () => {
    const groups = rosterGroups([
      player("zeta", { name: "Zeta", is_guest: true, appearances: 3 }),
      player("alpha", { name: "Alpha", is_guest: true, appearances: 3 }),
    ]);

    expect(groups.find(({ key }) => key === "guests")?.players.map(({ name }) => name)).toEqual(["Alpha", "Zeta"]);
  });
});
