import { RECENT_SEARCHES_MAX_COUNT } from "@/lib/constants/search";
import { RECENT_SEARCHES_KEY } from "@/lib/constants/storage-keys";
import { readKvJson, writeKv, writeKvJson } from "@/lib/storage/kv";

export function readRecentSearches(): string[] {
  const stored = readKvJson<unknown>(RECENT_SEARCHES_KEY, []);
  return Array.isArray(stored) ? stored.filter((entry): entry is string => typeof entry === "string") : [];
}

export function rememberRecentSearch(search: string): string[] {
  const query = search.trim();
  const current = readRecentSearches();
  if (!query) return current;
  const next = [query, ...current.filter((entry) => entry.toLowerCase() !== query.toLowerCase())].slice(
    0,
    RECENT_SEARCHES_MAX_COUNT,
  );
  writeKvJson(RECENT_SEARCHES_KEY, next);
  return next;
}

export function forgetRecentSearches(): void {
  writeKv(RECENT_SEARCHES_KEY, null);
}
