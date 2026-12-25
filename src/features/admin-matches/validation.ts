import { z } from "zod";
import { colors } from "@/features/admin/labels";

const statistic = z.number({ error: "Nhập số nguyên không âm cho mọi ô thống kê." })
  .int("Thống kê phải là số nguyên.")
  .min(0, "Thống kê không được âm.")
  .max(2147483647, "Số thống kê vượt ngưỡng cho phép.");

const appearanceSchema = z.object({
  player_id: z.uuid("Cầu thủ không hợp lệ."),
  goals: statistic,
  assists: statistic,
  yellow_cards: statistic,
  red_cards: statistic,
  minutes_played: statistic.nullable().optional(),
  goals_conceded: statistic.nullable().optional(),
});

const teamSchema = z.object({
  color: z.enum(["red", "blue"], { error: "Chọn đúng đội thi đấu." }),
  score: statistic,
  own_goals_received: statistic,
  captain_id: z.union([z.literal(""), z.uuid("Đội trưởng không hợp lệ.")]),
  players: z.array(appearanceSchema),
});

export const matchFormSchema = z.object({
  id: z.uuid("Trận đấu không hợp lệ."),
  version: z.number().int().positive().nullable(),
  played_on: z.iso.date("Chọn ngày thi đấu hợp lệ.").refine((date) => date >= "1900-01-01", "Ngày thi đấu phải từ năm 1900."),
  status: z.enum(["draft", "published"], { error: "Chọn trạng thái hợp lệ." }),
  venue: z.string().trim().max(200, "Tên sân tối đa 200 ký tự."),
  notes: z.string().trim().max(2000, "Ghi chú tối đa 2.000 ký tự."),
  teams: z.tuple([teamSchema, teamSchema]),
}).superRefine((match, context) => {
  const [red, blue] = match.teams;
  if (red.color !== "red" || blue.color !== "blue") {
    context.addIssue({ code: "custom", path: ["teams"], message: "Trận đấu phải có một đội đỏ và một đội xanh." });
  }

  const ids = match.teams.flatMap((team) => team.players.map(({ player_id }) => player_id));
  if (new Set(ids).size !== ids.length) {
    context.addIssue({ code: "custom", path: ["teams"], message: "Mỗi cầu thủ chỉ được xuất hiện một lần trong trận." });
  }

  match.teams.forEach((team, index) => {
    const color = colors[team.color];
    if ((match.status === "published" || team.captain_id) && !team.players.some(({ player_id }) => player_id === team.captain_id)) {
      context.addIssue({ code: "custom", path: ["teams", index, "captain_id"], message: `Chọn đội trưởng thuộc đội ${color}.` });
    }

    const goals = team.players.reduce((total, player) => total + player.goals, 0);
    const assists = team.players.reduce((total, player) => total + player.assists, 0);
    if (team.score !== goals + team.own_goals_received) {
      context.addIssue({ code: "custom", path: ["teams", index, "score"], message: `Tỷ số đội ${color} phải bằng bàn cầu thủ ghi cộng với bàn phản lưới nhận được.` });
    }
    if (assists > goals) {
      context.addIssue({ code: "custom", path: ["teams", index, "players"], message: `Kiến tạo đội ${color} không được vượt quá số bàn cầu thủ ghi.` });
    }
    if (team.players.some(({ goals_conceded }) => (goals_conceded ?? 0) > match.teams[1 - index].score)) {
      context.addIssue({ code: "custom", path: ["teams", index, "players"], message: `Số bàn thủng lưới của cầu thủ đội ${color} vượt quá tỷ số đối phương.` });
    }
  });
});

export type MatchFormValues = z.infer<typeof matchFormSchema>;
export type MatchAppearance = z.infer<typeof appearanceSchema>;

export function emptyAppearance(player_id: string): MatchAppearance {
  return { player_id, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0, minutes_played: null, goals_conceded: null };
}

export function emptyTeam(color: "red" | "blue"): z.infer<typeof teamSchema> {
  return { color, score: 0, own_goals_received: 0, captain_id: "", players: [] };
}
