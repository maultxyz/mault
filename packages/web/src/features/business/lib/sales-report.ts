import {
  SALES_ALL_RANGE,
  SALES_CHART_MAX_DAYS,
  SALES_CHART_MIN_DAYS,
  SALES_CUSTOM_RANGE,
  SALES_DEFAULT_RANGE_DAYS,
  SALES_PRESET_RANGE_DAYS,
  SALES_RANGES,
} from "@/lib/constants/business";
import type { SalesHistoryInput, SalesRange, SalesReportFilters } from "@/lib/interfaces/business";
import {
  type BusinessOverviewSalesDay,
  BUSINESS_LIST_SEARCH_PARAM,
  SALES_REPORT_BUY_PARAM,
  SALES_REPORT_FROM_PARAM,
  SALES_REPORT_TO_PARAM,
} from "@magic-vault/shared";

export function toLocalIsoDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function salesReportFiltersFrom(
  params: URLSearchParams,
  today: Date = new Date(),
): SalesReportFilters {
  const buyGuid = params.get(SALES_REPORT_BUY_PARAM) || null;
  const defaultFrom = new Date(today);
  defaultFrom.setDate(defaultFrom.getDate() - (SALES_DEFAULT_RANGE_DAYS - 1));
  const usesDefaultRange = !buyGuid;
  return {
    from:
      params.get(SALES_REPORT_FROM_PARAM) ?? (usesDefaultRange ? toLocalIsoDay(defaultFrom) : ""),
    to: params.get(SALES_REPORT_TO_PARAM) ?? (usesDefaultRange ? toLocalIsoDay(today) : ""),
    buyGuid,
    search: (params.get(BUSINESS_LIST_SEARCH_PARAM) ?? "").trim(),
  };
}

export function salesPresetRange(
  range: Exclude<SalesRange, typeof SALES_CUSTOM_RANGE>,
  today: Date = new Date(),
): Pick<SalesReportFilters, "from" | "to"> {
  if (range === SALES_ALL_RANGE) return { from: "", to: "" };
  const from = new Date(today);
  from.setDate(from.getDate() - (SALES_PRESET_RANGE_DAYS[range] - 1));
  return { from: toLocalIsoDay(from), to: toLocalIsoDay(today) };
}

export function salesRangeOf(
  { from, to }: Pick<SalesReportFilters, "from" | "to">,
  today: Date = new Date(),
): SalesRange {
  return (
    SALES_RANGES.find((range) => {
      if (range === SALES_CUSTOM_RANGE) return true;
      const preset = salesPresetRange(range, today);
      return preset.from === from && preset.to === to;
    }) ?? SALES_CUSTOM_RANGE
  );
}

function shiftIsoDay(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function salesHistoryFor({
  filters: { from, to },
  salesByDay,
  today,
}: SalesHistoryInput): BusinessOverviewSalesDay[] | null {
  if (salesByDay.length === 0) return null;
  const shownDays = [...salesByDay.map(({ day }) => day), from, to || today].filter(Boolean).sort();
  const firstDay = shownDays[0];
  const lastDay = shownDays[shownDays.length - 1];
  if (shiftIsoDay(firstDay, SALES_CHART_MAX_DAYS - 1) < lastDay) return null;
  const soldByDay = new Map(salesByDay.map((soldOn) => [soldOn.day, soldOn]));
  const history: BusinessOverviewSalesDay[] = [];
  for (let day = firstDay; day <= lastDay; day = shiftIsoDay(day, 1)) {
    history.push(soldByDay.get(day) ?? { day, cardCount: 0, revenue: 0 });
  }
  return history.length >= SALES_CHART_MIN_DAYS ? history : null;
}
