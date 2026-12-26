import "server-only";

import ExcelJS from "exceljs";
import type { Period } from "@/lib/period";
import { colors, positions } from "@/features/admin/labels";
import { orderByRank } from "@/features/leaderboards/ranking";
import type { ReportData } from "./data";

type ReportCell = string | number | null;

const outcomeLabels = { win: "Thắng", draw: "Hòa", loss: "Thua" } as const;
const headerFill = "FF093D2D";
const headerText = "FFFFFFFF";

function safeSpreadsheetText(value: string) {
  return Array.from(value).filter((letter) => {
    const point = letter.codePointAt(0) ?? 0;
    return point === 9 || point === 10 || point === 13 || (point >= 32 && point <= 0xd7ff) ||
      (point >= 0xe000 && point <= 0xfffd) || point >= 0x10000;
  }).join("").slice(0, 32767);
}

function addSheet(workbook: ExcelJS.Workbook, title: string, headings: readonly string[], rows: ReportCell[][]) {
  const sheet = workbook.addWorksheet(title, { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = headings.map((header, index) => ({ header, width: index === 0 ? 26 : Math.max(13, header.length + 4) }));

  const header = sheet.getRow(1);
  header.height = 24;
  header.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: headerFill } };
    cell.font = { bold: true, color: { argb: headerText } };
    cell.alignment = { vertical: "middle" };
  });

  for (const row of rows) {
    // ExcelJS writes primitive strings as text cells, even when they start with formula characters.
    sheet.addRow(row.map((value) => typeof value === "string" ? safeSpreadsheetText(value) : value));
  }

  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headings.length } };
  return sheet;
}

export async function buildReportWorkbook(data: ReportData, period: Period) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Block F FC";
  workbook.title = period.month ? `Báo cáo Block F · ${period.month}/${period.year}` : `Báo cáo Block F · ${period.year}`;

  const names = new Map(data.players.map(({ player_id, name }) => [player_id, name]));
  const guestIds = new Set(data.players.filter(({ is_guest }) => is_guest).map(({ player_id }) => player_id));

  const players = addSheet(workbook, "Cầu thủ", [
    "Cầu thủ", "Phân loại", "Số áo", "Vị trí", "Trạng thái", "Trận", "Bàn", "Kiến tạo", "G+A", "Đóng góp", "Bàn/trận",
    "KT/trận", "Thắng", "Hòa", "Thua", "Tỷ lệ thắng", "Trận ghi bàn", "Tỷ lệ ghi bàn", "Cú đúp trở lên",
    "Hat-trick trở lên", "Thẻ vàng", "Thẻ đỏ",
  ], data.players.map((player) => [
    player.name, player.is_guest ? "Khách mời" : "Thành viên", player.jersey_number, player.position ? positions[player.position] : null,
    player.is_deleted ? "Đã xóa" : player.is_active ? "Hoạt động" : "Đã ngừng", player.appearances, player.goals, player.assists, player.goal_contribution,
    player.contribution_rate ?? "—", player.goals_per_match ?? "—", player.assists_per_match ?? "—", player.wins, player.draws, player.losses,
    player.win_rate ?? "—", player.scoring_matches, player.scoring_rate ?? "—", player.braces, player.hat_tricks, player.yellow_cards, player.red_cards,
  ]));
  for (const index of [10, 16, 18]) players.getColumn(index).numFmt = "0.0%";
  for (const index of [11, 12]) players.getColumn(index).numFmt = "0.00";

  const captainPlayers = data.players.filter(({ captain_appearances }) => captain_appearances > 0);
  const rankedCaptains = orderByRank(captainPlayers, "captain_rank");
  const otherCaptains = captainPlayers.filter((player) => player.is_guest || player.captain_rank === null)
    .sort((a, b) => b.captain_appearances - a.captain_appearances)
    .map((player) => ({ player, rank: null }));
  const captains = addSheet(workbook, "Đội trưởng", [
    "Cầu thủ", "Hạng", "Trận làm CAP", "Thắng", "Hòa", "Thua", "Tỷ lệ thắng", "Điểm CAP", "Điểm/trận",
    "Bàn đội ghi", "Bàn đội thủng", "Hiệu số", "Bàn cá nhân", "Kiến tạo cá nhân",
  ], [...rankedCaptains, ...otherCaptains].map(({ player, rank }) => [
      player.name, rank, player.captain_appearances, player.captain_wins, player.captain_draws,
      player.captain_losses, player.captain_win_rate ?? "—", player.captain_points, player.captain_points_per_match ?? "—",
      player.captain_goals_for, player.captain_goals_against, player.captain_goal_difference, player.captain_goals, player.captain_assists,
    ]));
  captains.getColumn(7).numFmt = "0.0%";
  captains.getColumn(9).numFmt = "0.00";

  addSheet(workbook, "Trận đấu", [
    "Ngày thi đấu", "Sân", "Đội đỏ", "Đội xanh", "CAP đỏ", "CAP xanh", "Phản lưới nhận · Đỏ", "Phản lưới nhận · Xanh", "Mã trận",
  ], data.matches.map((match) => [
    match.played_on, match.venue, match.red_score, match.blue_score, names.get(match.red_captain_id) ?? null,
    names.get(match.blue_captain_id) ?? null, match.red_own_goals_received, match.blue_own_goals_received, match.id,
  ]));

  addSheet(workbook, "Tham gia", [
    "Cầu thủ", "Phân loại", "Ngày thi đấu", "Đội", "Tỷ số đội", "Tỷ số đối thủ", "Đội trưởng", "Kết quả", "Bàn", "Kiến tạo", "Thẻ vàng", "Thẻ đỏ", "Mã trận",
  ], data.appearances.map((row) => [
    names.get(row.player_id) ?? "", guestIds.has(row.player_id) ? "Khách mời" : "Thành viên", row.played_on,
    `Đội ${colors[row.team_color]}`, row.team_score, row.opponent_score,
    row.is_captain ? "Có" : "Không", outcomeLabels[row.outcome], row.goals, row.assists, row.yellow_cards, row.red_cards, row.match_id,
  ]));

  return new Uint8Array(await workbook.xlsx.writeBuffer());
}
