import { z } from "zod";

export const playerFormSchema = z.object({
  id: z.uuid(),
  version: z.number().int().positive().nullable(),
  name: z.string().trim().min(1, "Nhập tên cầu thủ.").max(100, "Tên cầu thủ tối đa 100 ký tự."),
  jerseyNumber: z.string().regex(/^\d{0,10}$/u, "Số áo phải là số nguyên không âm.")
    .refine((value) => Number(value) <= 2147483647, "Số áo quá lớn."),
  position: z.enum(["", "goalkeeper", "defender", "midfielder", "forward"], { error: "Chọn vị trí hợp lệ." }),
  active: z.boolean(),
  guest: z.boolean(),
  removeAvatar: z.boolean(),
});

export type PlayerFormValues = z.infer<typeof playerFormSchema>;

export const playerDeletionSchema = z.object({
  id: z.uuid(),
  version: z.number().int().positive().max(2147483647),
  deleted: z.boolean(),
});

export const avatarMaxBytes = 2 * 1024 * 1024;

export const avatarTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export function isAvatarType(value: string): value is keyof typeof avatarTypes {
  return Object.hasOwn(avatarTypes, value);
}

export async function isValidAvatar(file: File): Promise<boolean> {
  if (!file.size || file.size > avatarMaxBytes || !isAvatarType(file.type)) return false;
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());

  if (file.type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (file.type === "image/png") {
    return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value);
  }

  const header = new TextDecoder("latin1").decode(bytes);
  return header.startsWith("RIFF") && header.slice(8, 12) === "WEBP";
}

export function playerSlug(name: string, id: string) {
  const prefix = name.toLowerCase().normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .replaceAll("đ", "d")
    .replace(/[^a-z0-9]+/gu, "-")
    .slice(0, 60)
    .replace(/^-|-$/gu, "");
  return `${prefix || "cau-thu"}-${id.slice(0, 8)}`;
}
