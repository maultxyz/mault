import { RECENT_SEARCHES_MAX_COUNT } from "@/lib/constants/search";
import { RECENT_SEARCHES_KEY } from "@/lib/constants/storage-keys";
import type { RecentSearch } from "@/lib/interfaces/search";
import { readKvJson, writeKv, writeKvJson } from "@/lib/storage/kv";

function toRecentSearch(entry: unknown): RecentSearch | null {
  if (typeof entry === "string") return { query: entry };
  if (typeof entry !== "object" || entry === null) return null;
  const { query, gameKey } = entry as Partial<Record<keyof RecentSearch, unknown>>;
  if (typeof query !== "string") return null;
  return typeof gameKey === "string" || gameKey === null ? { query, gameKey } : { query };
}

function isReplacedBy(entry: RecentSearch, newest: RecentSearch): boolean {
  return (
    entry.query.toLowerCase() === newest.query.toLowerCase() &&
    (entry.gameKey === undefined || entry.gameKey === newest.gameKey)
  );
}

export function readRecentSearches(): RecentSearch[] {
  const stored = readKvJson<unknown>(RECENT_SEARCHES_KEY, []);
  return Array.isArray(stored) ? stored.map(toRecentSearch).filter((entry) => entry !== null) : [];
}

export function rememberRecentSearch(search: string, gameKey: string | null | undefined): RecentSearch[] {
  const newest: RecentSearch = { query: search.trim(), gameKey };
  const current = readRecentSearches();
  if (!newest.query) return current;
  const next = [newest, ...current.filter((entry) => !isReplacedBy(entry, newest))].slice(0, RECENT_SEARCHES_MAX_COUNT);
  writeKvJson(RECENT_SEARCHES_KEY, next);
  return next;
}

export function forgetRecentSearches(): void {
  writeKv(RECENT_SEARCHES_KEY, null);
}
