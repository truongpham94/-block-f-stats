import "server-only";

import type { Period } from "@/lib/period";
import type { createPublicClient } from "@/lib/supabase/public";
import type { Database } from "@/types/database.types";
import type { Outcome, TeamColor } from "./presentation";

type Client = ReturnType<typeof createPublicClient>;
type Range = Pick<Period, "from" | "to">;
type PlayerStatsResult = Database["public"]["Functions"]["stats_players"]["Returns"][number];
type NullablePlayerStatsField =
  | "jersey_number" | "position" | "avatar_path"
  | "contribution_rate" | "goals_per_match" | "assists_per_match" | "contributions_per_match" | "cards_per_match"
  | "win_rate" | "scoring_rate" | "captain_win_rate" | "captain_points_per_match" | "captain_contributions_per_match"
  | "captain_team_goals_per_match" | "non_captain_win_rate"
  | "goals_rank" | "assists_rank" | "appearances_rank" | "yellow_cards_rank" | "red_cards_rank"
  | "captain_rank" | "captain_highlight_rank";
type PlayerStats = {
  [Field in keyof PlayerStatsResult]: Field extends NullablePlayerStatsField ? PlayerStatsResult[Field] | null : PlayerStatsResult[Field];
} & { is_guest: boolean; is_deleted: boolean };
type MatchStatus = Database["public"]["Enums"]["match_status"];

export type { PlayerStats };

const teamFields = "id,color,score,own_goals_received,captain:players!match_teams_captain_id_fkey(slug,name,is_guest)" as const;
const lineupFields = "player_id,goals,assists,yellow_cards,red_cards,player:players!match_players_player_id_fkey(name,slug,jersey_number,is_guest)" as const;
const publicMatchFields = `id,played_on,venue,teams:match_teams(${teamFields})` as const;
const publicMatchDetailFields =
  `id,played_on,venue,teams:match_teams(${teamFields},lineup:match_players!match_players_match_team_id_match_id_fkey(${lineupFields}))` as const;

export type MatchSummary = {
  id: string;
  played_on: string;
  venue: string | null;
  teams: {
    id: string;
    color: TeamColor;
    score: number;
    own_goals_received: number;
    captain: { slug: string; name: string; is_guest: boolean } | null;
  }[];
};

type LineupPlayer = {
  player_id: string;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  player: { name: string; slug: string; jersey_number: number | null; is_guest: boolean } | null;
};

export type MatchDetail = Omit<MatchSummary, "teams"> & {
  teams: (MatchSummary["teams"][number] & { lineup: LineupPlayer[] })[];
};

const published: MatchStatus = "published";
export const publicPageSize = 20;

export function avatarUrl(client: Client, path: string | null) {
  return path ? client.storage.from("avatars").getPublicUrl(path).data.publicUrl : null;
}

export async function activeMembers(client: Client) {
  const { count, error } = await client.from("players").select("id", { count: "exact", head: true })
    .eq("is_active", true).eq("is_guest", false).eq("is_deleted", false);
  if (error) throw error;
  return count ?? 0;
}

export async function playerStats(client: Client, period: Range): Promise<PlayerStats[]> {
  const { data, error } = await client.rpc("stats_players", { from_date: period.from, to_date: period.to });
  if (error) throw error;
  const { data: tags, error: tagError } = await client.from("players").select("id,is_guest,is_deleted").in("id", data.map(({ player_id }) => player_id));
  if (tagError) throw tagError;
  const tagsById = new Map(tags.map((tag) => [tag.id, tag]));
  return data.map((player) => {
    const tag = tagsById.get(player.player_id);
    return { ...player, is_guest: tag?.is_guest ?? false, is_deleted: tag?.is_deleted ?? false };
  });
}

export async function clubStats(client: Client, period: Range) {
  const { data, error } = await client.rpc("stats_club", { from_date: period.from, to_date: period.to });
  if (error) throw error;
  if (!data[0]) throw new Error("Club statistics RPC returned no row");
  return data[0];
}

export async function goalkeeperStats(client: Client, period: Range) {
  const { data, error } = await client.rpc("stats_goalkeepers", { from_date: period.from, to_date: period.to });
  if (error) throw error;
  return data;
}

export async function matchList(client: Client, period: Range, page: number, pageSize = publicPageSize) {
  const offset = (page - 1) * pageSize;
  const { data, error } = await client.from("matches").select(publicMatchFields)
    .eq("status", published).gte("played_on", period.from).lte("played_on", period.to)
    .order("played_on", { ascending: false }).order("id", { ascending: false })
    .range(offset, offset + pageSize);
  if (error) throw error;
  return { matches: data.slice(0, pageSize), hasNext: data.length > pageSize };
}

export async function oneMatch(client: Client, id: string): Promise<MatchDetail | null> {
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return null;
  const { data, error } = await client.from("matches").select(publicMatchDetailFields).eq("status", published).eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function matchDetailsFor(client: Client, ids: string[]): Promise<MatchDetail[]> {
  if (!ids.length) return [];
  const { data, error } = await client.from("matches").select(publicMatchDetailFields).eq("status", published).in("id", ids);
  if (error) throw error;
  return data;
}

export type Appearance = {
  match_id: string;
  played_on: string;
  player_id: string;
  team_color: TeamColor;
  team_score: number;
  opponent_score: number;
  is_captain: boolean;
  outcome: Outcome;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  contribution_rate: number | null;
};

type AppearanceFilter = {
  outcome?: Outcome;
  captain?: boolean;
  page?: number;
  size?: number;
};

type AppearanceRow = Pick<Database["public"]["Views"]["published_appearances"]["Row"], keyof Appearance>;

function isCompleteAppearance(row: AppearanceRow): row is Appearance {
  return row.match_id !== null && row.played_on !== null && row.player_id !== null && row.team_color !== null &&
    row.team_score !== null && row.opponent_score !== null && row.is_captain !== null && row.outcome !== null &&
    row.goals !== null && row.assists !== null && row.yellow_cards !== null && row.red_cards !== null;
}

export async function playerAppearances(client: Client, period: Range, playerId: string, filter: AppearanceFilter = {}) {
  const size = filter.size ?? publicPageSize;
  const offset = ((filter.page ?? 1) - 1) * size;
  let request = client.from("published_appearances")
    .select("match_id,played_on,player_id,team_color,team_score,opponent_score,is_captain,outcome,goals,assists,yellow_cards,red_cards,contribution_rate")
    .eq("player_id", playerId).gte("played_on", period.from).lte("played_on", period.to);
  if (filter.outcome) request = request.eq("outcome", filter.outcome);
  if (filter.captain !== undefined) request = request.eq("is_captain", filter.captain);
  const { data, error } = await request.order("played_on", { ascending: false }).order("match_id", { ascending: false })
    .range(offset, offset + size);
  if (error) throw error;

  const rows = data.slice(0, size);
  if (!rows.every(isCompleteAppearance)) throw new Error("Published appearance is incomplete");
  return { rows, hasNext: data.length > size };
}
