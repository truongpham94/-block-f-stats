"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminAccess } from "@/features/auth/access";
import { accessMessage, unavailableMessage, type ActionResult } from "@/features/admin/labels";
import { matchFormSchema } from "./validation";

const messages: Readonly<Record<string, string>> = {
  admin_required: accessMessage,
  invalid_match: "Thông tin trận đấu không hợp lệ.",
  invalid_season: "Ngày thi đấu không thuộc mùa giải hợp lệ.",
  invalid_teams: "Trận đấu phải có một đội đỏ và một đội xanh.",
  duplicate_player: "Mỗi cầu thủ chỉ được xuất hiện một lần trong trận.",
  invalid_captain: "Đội trưởng phải là cầu thủ thuộc đội đã chọn.",
  invalid_score: "Tỷ số không khớp với số bàn ghi và bàn phản lưới nhận được.",
  invalid_assists: "Kiến tạo của đội không được vượt quá số bàn cầu thủ ghi.",
  invalid_stats: "Thống kê hoặc cầu thủ trong đội hình không hợp lệ.",
  invalid_goals_conceded: "Số bàn thủng lưới đã nhập vượt quá tỷ số đối phương.",
  deleted_player_in_lineup: "Có cầu thủ đã xóa trong đội hình mới. Tải lại trang và chọn cầu thủ khác.",
  stale_match: "Trận đấu đã được thay đổi. Tải lại trang trước khi tiếp tục.",
  match_not_found: "Trận đấu này không còn tồn tại.",
};

function invalidateMatchReads() {
  revalidatePath("/", "layout");
}

export async function saveMatch(input: unknown): Promise<ActionResult> {
  const access = await getAdminAccess();
  if (access.status !== "authorized") {
    return { ok: false, message: access.status === "unavailable" ? unavailableMessage : accessMessage };
  }

  const parsed = matchFormSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? messages.invalid_match };

  const { version, venue, notes, teams, ...match } = parsed.data;
  const { client } = access;
  const { error } = await client.rpc("save_match", {
    payload: {
      ...match,
      venue: venue || null,
      notes: notes || null,
      teams: teams.map(({ captain_id, ...team }) => ({ ...team, captain_id: captain_id || null })),
    },
    ...(version === null ? {} : { expected_version: version }),
  });

  if (error) return { ok: false, message: messages[error.message] ?? unavailableMessage };
  invalidateMatchReads();
  return { ok: true };
}

const deleteSchema = z.object({ id: z.uuid(), version: z.number().int().positive() });

export async function deleteMatch(input: unknown): Promise<ActionResult> {
  const access = await getAdminAccess();
  if (access.status !== "authorized") {
    return { ok: false, message: access.status === "unavailable" ? unavailableMessage : accessMessage };
  }

  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: messages.invalid_match };

  const { data, error } = await access.client.rpc("delete_match", {
    match_id: parsed.data.id,
    expected_version: parsed.data.version,
  });
  if (error) return { ok: false, message: messages[error.message] ?? unavailableMessage };
  if (!data) return { ok: false, message: messages.match_not_found };

  invalidateMatchReads();
  return { ok: true };
}
