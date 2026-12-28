import type { CardStatsAggregate, CollectionCardsSummary } from "@magic-vault/shared";
import { MONITOR_LINK_GUEST_HIDDEN_KEYS } from "./constants/auth";
import { SHARE_LINK_HIDDEN_PRICE_KEYS, SHARE_LINK_HIDDEN_SCAN_KEYS } from "./constants/card-prices";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function withoutPrices<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => withoutPrices(item)) as T;
  if (!isPlainObject(value)) return value;
  const stripped: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (SHARE_LINK_HIDDEN_PRICE_KEYS.has(key)) continue;
    stripped[key] = withoutPrices(entry);
  }
  if ("priceableCount" in stripped) {
    stripped.priceableCount = 0;
    stripped.totalValue = 0;
    stripped.mostValuable = null;
    if (Array.isArray(stripped.sets)) {
      stripped.sets = stripped.sets.map((set) =>
        isPlainObject(set) ? { ...set, value: 0 } : set,
      );
    }
  }
  return stripped as T;
}

export function withoutMonitorLinkGuestHiddenFields<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => withoutMonitorLinkGuestHiddenFields(item)) as T;
  }
  if (!isPlainObject(value)) return value;
  const visible: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (MONITOR_LINK_GUEST_HIDDEN_KEYS.has(key)) continue;
    visible[key] = withoutMonitorLinkGuestHiddenFields(entry);
  }
  return visible as T;
}

export function pricesForShareLink<T>(value: T, showsPrices: boolean): T {
  return showsPrices ? value : withoutPrices(value);
}

export function withoutScans<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => withoutScans(item)) as T;
  if (!isPlainObject(value)) return value;
  const stripped: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (SHARE_LINK_HIDDEN_SCAN_KEYS.has(key)) continue;
    stripped[key] = withoutScans(entry);
  }
  return stripped as T;
}

function onlyTotalCount({ totalCount }: CardStatsAggregate): CardStatsAggregate {
  return {
    totalCount,
    uniqueCount: 0,
    totalValue: 0,
    priceableCount: 0,
    mostValuable: null,
    sets: [],
    rarities: [],
    colors: [],
    foilTypes: [],
  };
}

export function statsForShareLink(
  summary: CollectionCardsSummary,
  showsStats: boolean,
): CollectionCardsSummary {
  if (showsStats) return summary;
  return {
    ...summary,
    all: onlyTotalCount(summary.all),
    filtered: onlyTotalCount(summary.filtered),
  };
}

export function scansForShareLink<T>(value: T, showsScans: boolean): T {
  return showsScans ? value : withoutScans(value);
}
