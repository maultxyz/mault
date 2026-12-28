import { describe, expect, it } from "vitest";
import { salesMarginPercent } from "@magic-vault/shared";
import {
  salesHistoryFor,
  salesPresetRange,
  salesRangeOf,
  salesReportFiltersFrom,
} from "@/features/business/lib/sales-report";

const TODAY = new Date(2026, 10, 22);

describe("salesReportFiltersFrom", () => {
  it("defaults to the last 30 days without a buy", () => {
    expect(salesReportFiltersFrom(new URLSearchParams(), TODAY)).toEqual({
      from: "2026-10-24",
      to: "2026-11-22",
      buyGuid: null,
      search: "",
    });
  });

  it("leaves the range open when filtering by a buy", () => {
    expect(salesReportFiltersFrom(new URLSearchParams("buy=abc"), TODAY)).toEqual({
      from: "",
      to: "",
      buyGuid: "abc",
      search: "",
    });
  });

  it("keeps a cleared date as an open bound", () => {
    expect(salesReportFiltersFrom(new URLSearchParams("from=&to=2026-11-01"), TODAY)).toEqual({
      from: "",
      to: "2026-11-01",
      buyGuid: null,
      search: "",
    });
  });
});

describe("salesMarginPercent", () => {
  it("measures profit against revenue", () => {
    expect(salesMarginPercent(25, 75)).toBe(25);
    expect(salesMarginPercent(0, 0)).toBe(0);
  });
});

describe("salesRangeOf", () => {
  it("recognises every preset and treats other dates as custom", () => {
    expect(salesRangeOf(salesPresetRange("7d", TODAY), TODAY)).toBe("7d");
    expect(salesRangeOf(salesReportFiltersFrom(new URLSearchParams(), TODAY), TODAY)).toBe("30d");
    expect(salesRangeOf(salesPresetRange("90d", TODAY), TODAY)).toBe("90d");
    expect(salesRangeOf({ from: "", to: "" }, TODAY)).toBe("all");
    expect(salesRangeOf({ from: "2026-11-01", to: "2026-11-05" }, TODAY)).toBe("custom");
  });
});

describe("salesHistoryFor", () => {
  const filters = { from: "2026-11-20", to: "2026-11-22", buyGuid: null, search: "" };
  const today = "2026-11-22";

  it("fills the days without sales", () => {
    const salesByDay = [
      { day: "2026-11-20", cardCount: 2, revenue: 7.5 },
      { day: "2026-11-22", cardCount: 60, revenue: 90 },
    ];
    expect(salesHistoryFor({ filters, salesByDay, today })).toEqual([
      salesByDay[0],
      { day: "2026-11-21", cardCount: 0, revenue: 0 },
      salesByDay[1],
    ]);
  });

  it("starts at the first sale when the range is open", () => {
    const history = salesHistoryFor({
      filters: { ...filters, from: "", to: "" },
      salesByDay: [{ day: "2026-11-18", cardCount: 1, revenue: 1 }],
      today,
    });
    expect(history?.map(({ day }) => day)).toEqual([
      "2026-11-18",
      "2026-11-19",
      "2026-11-20",
      "2026-11-21",
      "2026-11-22",
    ]);
  });

  it("shows nothing without sales", () => {
    expect(salesHistoryFor({ filters, salesByDay: [], today })).toBeNull();
  });
});
