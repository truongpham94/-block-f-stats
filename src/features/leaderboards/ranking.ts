import type { PlayerStats } from "@/features/statistics/public-data";

export const playerMetrics = {
  goals: { label: "Bàn thắng", value: "goals", rank: "goals_rank" },
  assists: { label: "Kiến tạo", value: "assists", rank: "assists_rank" },
  appearances: { label: "Số trận", value: "appearances", rank: "appearances_rank" },
  "yellow-cards": { label: "Thẻ vàng", value: "yellow_cards", rank: "yellow_cards_rank" },
  "red-cards": { label: "Thẻ đỏ", value: "red_cards", rank: "red_cards_rank" },
} as const;

type RankField = (typeof playerMetrics)[keyof typeof playerMetrics]["rank"] | "captain_rank" | "captain_highlight_rank";

export function orderByRank(players: PlayerStats[], field: RankField) {
  const comparable = players
    .filter((player) => !player.is_guest)
    .map((player) => ({ player, rank: player[field] }))
    .filter((entry): entry is { player: PlayerStats; rank: number } => entry.rank !== null);
  return comparable.sort((a, b) =>
    a.rank - b.rank ||
    b.player.captain_appearances - a.player.captain_appearances ||
    a.player.name.localeCompare(b.player.name, "vi") ||
    a.player.player_id.localeCompare(b.player.player_id),
  );
}

export function captainStandings(players: PlayerStats[]) {
  const ranked = orderByRank(players, "captain_rank");
  const unranked = players
    .filter((player) => !player.is_guest && !player.is_deleted && player.captain_rank === null)
    .sort((a, b) => a.name.localeCompare(b.name, "vi") || a.player_id.localeCompare(b.player_id));
  return [...ranked, ...unranked.map((player) => ({ player, rank: null }))];
}
