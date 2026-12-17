import { describe, expect, it } from "vitest";
import {
  emptyAppearance, emptyTeam, matchFormSchema, type MatchFormValues,
} from "../../src/features/admin-matches/validation";
import { isValidAvatar, playerFormSchema, playerSlug } from "../../src/features/admin-players/validation";

const redId = "20000000-0000-4000-8000-000000000001";
const blueId = "20000000-0000-4000-8000-000000000002";
const matchId = "40000000-0000-4000-8000-000000000001";

function published(): MatchFormValues {
  return {
    id: matchId,
    version: null,
    status: "published",
    played_on: "2028-02-29",
    venue: "Sân Block F",
    notes: "",
    teams: [
      {
        ...emptyTeam("red"),
        captain_id: redId,
        score: 2,
        own_goals_received: 1,
        players: [{ ...emptyAppearance(redId), goals: 1, assists: 1 }],
      },
      { ...emptyTeam("blue"), captain_id: blueId, players: [emptyAppearance(blueId)] },
    ],
  };
}

describe("match form validation", () => {
  it("accepts a reconciled own goal and a blank 0–0 draft", () => {
    const match = published();
    expect(matchFormSchema.safeParse(match).success).toBe(true);
    const draft = { ...match, status: "draft", teams: [emptyTeam("red"), emptyTeam("blue")] };
    expect(matchFormSchema.safeParse(draft).success).toBe(true);
  });

  it("rejects a missing CAP or a CAP on the opposing team", () => {
    for (const captain_id of ["", blueId]) {
      const match = published();
      match.teams[0].captain_id = captain_id;
      expect(matchFormSchema.safeParse(match).error?.issues[0]?.path).toEqual(["teams", 0, "captain_id"]);
    }
  });

  it("rejects duplicates, mismatching score and assists counted against own goals", () => {
    const match = published();
    match.teams[1].players.push(emptyAppearance(redId));
    match.teams[0].score = 1;
    match.teams[0].players[0].assists = 2;
    expect(matchFormSchema.safeParse(match).error?.issues.map(({ path }) => path)).toEqual([
      ["teams"], ["teams", 0, "score"], ["teams", 0, "players"],
    ]);
  });

  it("rejects calendar rollovers, fractional stats and negative cards", () => {
    const match = published();
    match.played_on = "2027-02-29";
    match.teams[0].players[0].assists = 0.5;
    match.teams[0].players[0].red_cards = -1;
    expect(matchFormSchema.safeParse(match).error?.issues.map(({ path }) => path)).toEqual([
      ["played_on"], ["teams", 0, "players", 0, "assists"], ["teams", 0, "players", 0, "red_cards"],
    ]);
  });
});

describe("player form validation", () => {
  it("forms a URL slug for Vietnamese names and permits a missing jersey number", () => {
    expect(playerSlug("Đình Việt", redId)).toBe("dinh-viet-20000000");
    const player = {
      id: redId, version: null, name: "Hải", jerseyNumber: "", position: "", active: true, guest: false, removeAvatar: false,
    };
    expect(playerFormSchema.safeParse(player).success).toBe(true);
    expect(playerFormSchema.safeParse({ ...player, guest: true }).success).toBe(true);
    expect(playerFormSchema.safeParse({ ...player, jerseyNumber: "-3" }).success).toBe(false);
    expect(playerFormSchema.safeParse({ ...player, jerseyNumber: "2147483648" }).success).toBe(false);
  });

  it("checks avatar bytes, declared type and size together", async () => {
    const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPgtNX9DwACOQFzyy/UsAAAAABJRU5ErkJggg==", "base64"));
    expect(await isValidAvatar(new File([png], "avatar.png", { type: "image/png" }))).toBe(true);
    expect(await isValidAvatar(new File([png], "avatar.jpg", { type: "image/jpeg" }))).toBe(false);
    expect(await isValidAvatar(new File([new Uint8Array(2 * 1024 * 1024 + 1)], "avatar.webp", { type: "image/webp" }))).toBe(false);
  });
});
