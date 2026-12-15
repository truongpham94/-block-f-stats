import { periodParams, type Period } from "@/lib/period";
import { QuerySelect } from "./query-select";

type Props = { period: Period; path: string; params?: Record<string, string>; only?: "year" | "month" };

export function SeasonFilter({ period, path, params, only }: Props) {
  const query = { ...periodParams(period), ...params };
  const selectors = (
    <>
      {only !== "month" && (
        <QuerySelect label="Mùa giải" name="year" value={String(period.year)} path={path} params={query}
          options={period.years.map((year) => ({ value: String(year), label: String(year) }))} />
      )}
      {only !== "year" && (
        <QuerySelect label="Tháng" name="month" value={period.month === null ? "" : String(period.month).padStart(2, "0")}
          path={path} params={query} options={[
            { value: "", label: "Tất cả tháng" },
            ...Array.from({ length: 12 }, (_, index) => {
              const month = index + 1;
              return { value: String(month).padStart(2, "0"), label: `Tháng ${month}` };
            }),
          ]} />
      )}
    </>
  );

  return only ? selectors : <div className="filters">{selectors}</div>;
}
