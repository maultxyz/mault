import { registerMapCache } from "../../cache-registry";
import { CARD_API_HEADERS } from "../../constants/card-search";
import {
  SCRYFALL_IS_LAND_CYCLES,
  SCRYFALL_LAND_CYCLE_DATA_KEY,
  SCRYFALL_LAND_CYCLE_INDEX_MAX_AGE_MS,
  SCRYFALL_LAND_CYCLE_SEARCH_ATTEMPTS,
  SCRYFALL_LAND_CYCLE_SEARCH_TIMEOUT_MS,
  SCRYFALL_SEARCH_REQUEST_SPACING_MS,
} from "../../constants/scryfall-land-cycles";
import type {
  ScryfallBulkCard,
  ScryfallLandCycleIndex,
  ScryfallLandCycleIndexLoad,
  ScryfallSearchPage,
} from "../../interfaces/scryfall";

const landCycleIndexLoadsByApiOrigin = new Map<string, ScryfallLandCycleIndexLoad>();
registerMapCache("scryfall-land-cycle-index", landCycleIndexLoadsByApiOrigin);

function landCycleNameKey(name: string): string {
  return name.trim().toLowerCase();
}

function frontFaceNameOf(name: string): string | null {
  return name.includes(" // ") ? name.split(" // ")[0].trim() : null;
}

function addLandCycleName(
  cyclesByName: Map<string, Set<string>>,
  name: string,
  cycle: string,
): void {
  for (const candidate of [name, frontFaceNameOf(name)]) {
    const key = candidate ? landCycleNameKey(candidate) : "";
    if (!key) continue;
    const cycles = cyclesByName.get(key) ?? new Set<string>();
    cycles.add(cycle);
    cyclesByName.set(key, cycles);
  }
}

const MAX_RATE_LIMIT_BACKOFF_MS = 10_000;

function waitMs(ms: number, signal: AbortSignal | undefined): Promise<void> {
  if (signal?.aborted) return Promise.reject(signal.reason);
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function waitBetweenScryfallSearches(
  signal: AbortSignal | undefined,
): Promise<void> {
  return waitMs(SCRYFALL_SEARCH_REQUEST_SPACING_MS, signal);
}

class ScryfallSearchHttpError extends Error {
  readonly status: number;
  readonly retryAfterMs: number | null;

  constructor(status: number, retryAfterMs: number | null, cycle: string) {
    super(`Scryfall is:${cycle} search failed: ${status}`);
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

function parseRetryAfterMs(header: string | null): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.ceil(seconds * 1000);
  }
  const dateMs = Date.parse(header);
  return Number.isFinite(dateMs) ? Math.max(0, dateMs - Date.now()) : null;
}

async function searchLandCycleNamesOnce(
  apiOrigin: string,
  cycle: string,
  signal: AbortSignal | undefined,
): Promise<string[]> {
  const names: string[] = [];
  let nextUrl: string | null =
    `${apiOrigin}/cards/search?q=${encodeURIComponent(`is:${cycle}`)}&unique=cards`;
  while (nextUrl) {
    const timeout = AbortSignal.timeout(SCRYFALL_LAND_CYCLE_SEARCH_TIMEOUT_MS);
    const response = await fetch(nextUrl, {
      headers: { Accept: "application/json", ...CARD_API_HEADERS },
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) {
      throw new ScryfallSearchHttpError(
        response.status,
        parseRetryAfterMs(response.headers.get("retry-after")),
        cycle,
      );
    }
    const page = (await response.json()) as ScryfallSearchPage;
    for (const card of page.data ?? []) {
      if (card.name) names.push(card.name);
    }
    nextUrl = page.has_more && page.next_page ? page.next_page : null;
    await waitBetweenScryfallSearches(signal);
  }
  return names;
}

async function searchLandCycleNames(
  apiOrigin: string,
  cycle: string,
  signal: AbortSignal | undefined,
): Promise<string[]> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await searchLandCycleNamesOnce(apiOrigin, cycle, signal);
    } catch (err) {
      if (signal?.aborted || attempt >= SCRYFALL_LAND_CYCLE_SEARCH_ATTEMPTS) {
        throw err;
      }
      const isRateLimited =
        err instanceof ScryfallSearchHttpError && err.status === 429;
      if (
        isRateLimited &&
        (err.retryAfterMs ?? 0) > MAX_RATE_LIMIT_BACKOFF_MS
      ) {
        throw err;
      }
      const backoffMs = isRateLimited
        ? Math.min(
            MAX_RATE_LIMIT_BACKOFF_MS,
            Math.max(err.retryAfterMs ?? 0, 2000 * 2 ** (attempt - 1)),
          )
        : SCRYFALL_SEARCH_REQUEST_SPACING_MS;
      await waitMs(backoffMs, signal);
    }
  }
}

async function loadLandCycleIndex(
  apiOrigin: string,
  addLog: ((message: string) => void) | undefined,
  signal: AbortSignal | undefined,
): Promise<ScryfallLandCycleIndex> {
  const cyclesByName = new Map<string, Set<string>>();
  for (const [cycle, builtInNames] of Object.entries(SCRYFALL_IS_LAND_CYCLES)) {
    for (const name of builtInNames) addLandCycleName(cyclesByName, name, cycle);
  }

  let liveSkipped = 0;
  for (const cycle of Object.keys(SCRYFALL_IS_LAND_CYCLES)) {
    try {
      for (const name of await searchLandCycleNames(apiOrigin, cycle, signal)) {
        addLandCycleName(cyclesByName, name, cycle);
      }
    } catch (err) {
      if (signal?.aborted) throw err;
      liveSkipped++;
      const message = err instanceof Error ? err.message : String(err);
      addLog?.(
        `Warning: ${message}; falling back to built-in Scryfall land cycles.`,
      );
      if (err instanceof ScryfallSearchHttpError && err.status === 429) {
        break;
      }
    }
  }

  addLog?.(
    `Loaded ${Object.keys(SCRYFALL_IS_LAND_CYCLES).length} Scryfall land cycles covering ${cyclesByName.size} card names${
      liveSkipped > 0
        ? " (used built-in fallback for rate-limited/failed live lookups)"
        : ""
    }.`,
  );
  return new Map(
    [...cyclesByName].map(([name, cycles]) => [name, [...cycles].sort()]),
  );
}
export function loadScryfallLandCycleIndex(
  apiOrigin: string,
  addLog?: (message: string) => void,
  signal?: AbortSignal,
): Promise<ScryfallLandCycleIndex> {
  const cached = landCycleIndexLoadsByApiOrigin.get(apiOrigin);
  if (cached && Date.now() - cached.loadedAt < SCRYFALL_LAND_CYCLE_INDEX_MAX_AGE_MS) {
    return cached.index;
  }
  const index = loadLandCycleIndex(apiOrigin, addLog, signal);
  landCycleIndexLoadsByApiOrigin.set(apiOrigin, { loadedAt: Date.now(), index });
  index.catch(() => {
    if (landCycleIndexLoadsByApiOrigin.get(apiOrigin)?.index === index) {
      landCycleIndexLoadsByApiOrigin.delete(apiOrigin);
    }
  });
  return index;
}

export function scryfallLandCyclesOf(
  card: Pick<ScryfallBulkCard, "name" | "card_faces">,
  index: ScryfallLandCycleIndex,
): string[] {
  const names = [card.name, card.card_faces?.[0]?.name, frontFaceNameOf(card.name)];
  const cycles = new Set<string>();
  for (const name of names) {
    if (!name) continue;
    for (const cycle of index.get(landCycleNameKey(name)) ?? []) cycles.add(cycle);
  }
  return [...cycles].sort();
}

export function withScryfallLandCycles(
  card: Pick<ScryfallBulkCard, "name" | "card_faces">,
  data: string,
  index: ScryfallLandCycleIndex,
): string {
  const cycles = scryfallLandCyclesOf(card, index);
  if (cycles.length === 0) return data;
  return JSON.stringify({
    ...(JSON.parse(data) as Record<string, unknown>),
    [SCRYFALL_LAND_CYCLE_DATA_KEY]: cycles,
  });
}
