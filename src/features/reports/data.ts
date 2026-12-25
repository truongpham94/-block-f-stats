import "server-only";

import { z } from "zod";
import type { Period } from "@/lib/period";
import type { createClient } from "@/lib/supabase/server";

const number = z.number();
const optionalNumber = number.nullable();
const playerRow = z.object({
  player_id: z.uuid(),
  name: z.string(),
  jersey_number: optionalNumber,
  position: z.enum(["goalkeeper", "defender", "midfielder", "forward"]).nullable(),
  is_active: z.boolean(),
  appearances: number,
  goals: number,
  assists: number,
  yellow_cards: number,
  red_cards: number,
  goal_contribution: number,
  contribution_rate: optionalNumber,
  goals_per_match: optionalNumber,
  assists_per_match: optionalNumber,
  wins: number,
  draws: number,
  losses: number,
  win_rate: optionalNumber,
  scoring_matches: number,
  scoring_rate: optionalNumber,
  braces: number,
  hat_tricks: number,
  captain_appearances: number,
  captain_wins: number,
  captain_draws: number,
  captain_losses: number,
  captain_win_rate: optionalNumber,
  captain_points: number,
  captain_points_per_match: optionalNumber,
  captain_goals_for: number,
  captain_goals_against: number,
  captain_goal_difference: number,
  captain_goals: number,
  captain_assists: number,
  captain_rank: optionalNumber,
});

const matchRow = z.object({
  id: z.uuid(),
  played_on: z.iso.date(),
  venue: z.string().nullable(),
  red_score: number,
  blue_score: number,
  red_captain_id: z.uuid(),
  blue_captain_id: z.uuid(),
  red_own_goals_received: number,
  blue_own_goals_received: number,
});

const appearanceRow = z.object({
  match_id: z.uuid(),
  played_on: z.iso.date(),
  player_id: z.uuid(),
  team_color: z.enum(["red", "blue"]),
  team_score: number,
  opponent_score: number,
  is_captain: z.boolean(),
  outcome: z.enum(["win", "draw", "loss"]),
  goals: number,
  assists: number,
  yellow_cards: number,
  red_cards: number,
});

const snapshotSchema = z.object({
  players: z.array(playerRow),
  matches: z.array(matchRow),
  appearances: z.array(appearanceRow),
});

type ReportSnapshot = z.infer<typeof snapshotSchema>;
export type ReportData = Omit<ReportSnapshot, "players"> & {
  players: (ReportSnapshot["players"][number] & { is_guest: boolean; is_deleted: boolean })[];
};

export async function getReportData(client: Awaited<ReturnType<typeof createClient>>, period: Period): Promise<ReportData> {
  const { data, error } = await client.rpc("report_snapshot", { from_date: period.from, to_date: period.to });
  if (error) throw new Error("Report snapshot could not be loaded");
  const snapshot = snapshotSchema.parse(data);
  const { data: tags, error: tagError } = await client.from("players")
    .select("id,is_guest,is_deleted").in("id", snapshot.players.map(({ player_id }) => player_id));
  if (tagError) throw new Error("Player tags could not be loaded for the report");
  const tagsById = new Map(tags.map((tag) => [tag.id, tag]));
  return {
    ...snapshot,
    players: snapshot.players.map((player) => {
      const tag = tagsById.get(player.player_id);
      return { ...player, is_guest: tag?.is_guest ?? false, is_deleted: tag?.is_deleted ?? false };
    }),
  };
}
