import { describe, expect, it } from "vitest";
import { clubCalendarDate, periodParams, selectPeriod } from "@/lib/period";

describe("club match periods", () => {
  it("uses inclusive month dates including leap day", () => {
    const period = selectPeriod({ year: "2028", month: "02" }, [2027, 2028]);
    expect(period).toEqual({
      year: 2028, month: 2, years: [2028, 2027], from: "2028-02-01", to: "2028-02-29",
    });
    expect(periodParams(period)).toEqual({ year: "2028", month: "02" });
  });

  it("uses the latest available year when filters are invalid", () => {
    expect(selectPeriod({ year: "1899", month: "13" }, [2025, 2027, 2027])).toEqual({
      year: 2027, month: null, years: [2027, 2025], from: "2027-01-01", to: "2027-12-31",
    });
  });

  it("keeps explicit years stable when the selected season has no published matches", () => {
    expect(selectPeriod({ year: "2026" }, [2027])).toEqual({
      year: 2026, month: null, years: [2027, 2026], from: "2026-01-01", to: "2026-12-31",
    });
  });

  it("reads the date in Ho Chi Minh City across UTC day boundaries", () => {
    expect(clubCalendarDate(new Date("2026-12-31T16:59:59Z"))).toBe("2026-12-31");
    expect(clubCalendarDate(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01-01");
  });

  it("has a usable year before the club records its first match", () => {
    expect(selectPeriod({}, [], 2027).year).toBe(2027);
  });
});
