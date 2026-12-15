import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

export type SearchParams = Record<string, string | string[] | undefined>;

export type Period = {
  year: number;
  month: number | null;
  years: number[];
  from: string;
  to: string;
};

export function firstParam(value: SearchParams[string]) {
  return Array.isArray(value) ? value[0] : value;
}

export function clubCalendarDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function selectPeriod(
  search: SearchParams,
  availableYears: readonly number[],
  fallbackYear = Number(clubCalendarDate().slice(0, 4)),
): Period {
  const rawYear = firstParam(search.year);
  const requestedYear = rawYear && /^\d{4}$/.test(rawYear) ? Number(rawYear) : null;
  const explicitYear = requestedYear !== null && requestedYear >= 1900 ? requestedYear : null;
  const years = [...new Set(explicitYear === null ? availableYears : [...availableYears, explicitYear])]
    .sort((a, b) => b - a);
  if (years.length === 0) years.push(fallbackYear);
  const year = explicitYear ?? years[0];
  const rawMonth = firstParam(search.month);
  const requestedMonth = rawMonth && /^\d{1,2}$/.test(rawMonth) ? Number(rawMonth) : 0;
  const month = requestedMonth >= 1 && requestedMonth <= 12 ? requestedMonth : null;
  const monthText = String(month).padStart(2, "0");
  const lastDay = month ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 31;
  return {
    year,
    month,
    years,
    from: month ? `${year}-${monthText}-01` : `${year}-01-01`,
    to: `${year}-${month ? monthText : "12"}-${lastDay}`,
  };
}

export async function getPeriod(client: SupabaseClient<Database>, search: SearchParams) {
  const { data, error } = await client.from("seasons").select("year").order("year", { ascending: false });
  if (error) throw new Error("Không thể tải mùa giải.", { cause: error });
  return selectPeriod(search, data.map(({ year }) => year));
}

export function periodParams(period: Pick<Period, "year" | "month">): Record<string, string> {
  return period.month
    ? { year: String(period.year), month: String(period.month).padStart(2, "0") }
    : { year: String(period.year) };
}
