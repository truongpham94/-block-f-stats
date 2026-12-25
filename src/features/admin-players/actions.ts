"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { getAdminAccess } from "@/features/auth/access";
import { accessMessage, unavailableMessage, type ActionResult } from "@/features/admin/labels";
import { avatarTypes, isAvatarType, isValidAvatar, playerDeletionSchema, playerFormSchema, playerSlug } from "./validation";

const staleMessage = "Cầu thủ này đã được thay đổi. Tải lại trang để dùng dữ liệu mới nhất.";

export async function savePlayer(input: unknown, formData: FormData): Promise<ActionResult> {
  const access = await getAdminAccess();
  if (access.status !== "authorized") {
    return { ok: false, message: access.status === "unavailable" ? unavailableMessage : accessMessage };
  }

  const parsed = playerFormSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Dữ liệu cầu thủ không hợp lệ." };

  const { client } = access;
  const { id, version, name, jerseyNumber, position, active, guest, removeAvatar } = parsed.data;
  const { data: previous, error: readError } = await client.from("players")
    .select("avatar_path,version,slug,is_deleted")
    .eq("id", id)
    .maybeSingle();
  if (readError) return { ok: false, message: unavailableMessage };
  if (previous?.is_deleted) return { ok: false, message: "Hãy khôi phục cầu thủ trước khi sửa." };

  const file = formData.get("avatar");
  if (file !== null && (!(file instanceof File) || !isAvatarType(file.type) || !(await isValidAvatar(file)))) {
    return { ok: false, message: "Chọn ảnh JPG, PNG hoặc WebP hợp lệ, tối đa 2 MB." };
  }

  const desiredNumber = jerseyNumber === "" ? null : Number(jerseyNumber);
  const desiredPosition = position || null;
  if ((version !== null && previous?.version !== version) || (version === null && previous && file)) {
    return { ok: false, message: staleMessage };
  }

  let newPath: string | null = null;
  if (file instanceof File && isAvatarType(file.type)) {
    newPath = `${id}/${crypto.randomUUID()}.${avatarTypes[file.type]}`;
    const { error } = await client.storage.from("avatars").upload(newPath, file, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });

    if (error) return { ok: false, message: "Không thể tải ảnh lên. Vui lòng thử lại." };
  }

  const avatarPath = newPath ?? (removeAvatar || version === null ? null : previous?.avatar_path ?? null);
  const { error } = await client.rpc("save_player", {
    payload: {
      id,
      slug: previous?.slug ?? playerSlug(name, id),
      name,
      jersey_number: desiredNumber,
      position: desiredPosition,
      avatar_path: avatarPath,
      is_active: active,
      is_guest: guest,
    },
    ...(version === null ? {} : { expected_version: version }),
  });

  if (error) {
    // An ambiguous network failure may follow a committed write, so only undo a confirmed rejection.
    if (newPath && (error.message === "invalid_player" || error.message === "stale_player" || error.message === "admin_required" || error.code === "23505")) {
      const { error: cleanupError } = await client.storage.from("avatars").remove([newPath]);
      if (cleanupError) console.warn("Could not remove a rejected avatar upload", cleanupError.name);
    }

    if (error.message === "stale_player") return { ok: false, message: staleMessage };
    if (error.message === "admin_required") return { ok: false, message: accessMessage };
    if (error.message === "invalid_player") return { ok: false, message: "Thông tin cầu thủ không hợp lệ." };
    return { ok: false, message: unavailableMessage };
  }

  if (version !== null && previous?.avatar_path && previous.avatar_path !== avatarPath) {
    const { error: cleanupError } = await client.storage.from("avatars").remove([previous.avatar_path]);
    if (cleanupError) console.warn("Could not remove a replaced avatar", cleanupError.name);
  }

  revalidatePath("/admin/players");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setPlayerDeleted(input: unknown): Promise<string> {
  const access = await getAdminAccess();
  if (access.status !== "authorized") {
    return access.status === "unavailable" ? unavailableMessage : accessMessage;
  }

  const parsed = playerDeletionSchema.safeParse(input);
  if (!parsed.success) return "Thông tin cầu thủ không hợp lệ.";

  const { client } = access;
  const { id, version, deleted } = parsed.data;
  const { error } = await client.rpc("set_player_deleted", { player_id: id, expected_version: version, deleted });
  if (error?.message === "stale_player") return staleMessage;
  if (error?.message === "admin_required") return accessMessage;
  if (error) return unavailableMessage;

  revalidatePath("/", "layout");
  redirect(`/admin/players?status=${deleted ? "deleted" : "restored"}`, RedirectType.replace);
}
