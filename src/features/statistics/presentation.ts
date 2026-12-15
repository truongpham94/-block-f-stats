import type { SearchParams } from "@/lib/period";

export const positions = {
  goalkeeper: "Thủ môn",
  defender: "Hậu vệ",
  midfielder: "Tiền vệ",
  forward: "Tiền đạo",
} as const;

export const positionCodes = {
  goalkeeper: "TM",
  defender: "HV",
  midfielder: "TV",
  forward: "TĐ",
} as const;

export type Position = keyof typeof positions;
export type Outcome = "win" | "draw" | "loss";
export type TeamColor = "red" | "blue";

export const outcomes: Record<Outcome, string> = { win: "Thắng", draw: "Hòa", loss: "Thua" };
export const teamNames: Record<TeamColor, string> = { red: "Đội đỏ", blue: "Đội xanh" };

export function showDate(date: string) {
  return date.split("-").reverse().join("/");
}

export function showPercent(value: number | null) {
  return value === null ? "—" : `${Math.round(value * 100)}%`;
}

export function showAverage(value: number | null) {
  return value === null ? "—" : value.toFixed(2);
}

export function queryHref(path: string, query: Record<string, string | null | undefined> = {}) {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value) search.set(name, value);
  }
  return search.size ? `${path}?${search}` : path;
}

export function publicPage(query: SearchParams) {
  const value = query.page;
  const page = typeof value === "string" && /^\d{1,5}$/.test(value) ? Number(value) : 1;
  return Math.max(1, page);
}

export function normalizeName(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("vi").replace(/đ/g, "d");
}
