import { registerMapCache } from "../../cache-registry";
import { CARD_API_HEADERS } from "../../constants/card-search";
import {
  SCRYFALL_SET_LIST_ATTEMPTS,
  SCRYFALL_SET_LIST_RETRY_WAIT_MS,
  SCRYFALL_SET_LIST_TIMEOUT_MS,
  SCRYFALL_SYMBOL_SET_DATA_KEY,
  SCRYFALL_SYMBOL_SET_INDEX_MAX_AGE_MS,
  SCRYFALL_SYMBOL_SET_MAX_PARENT_DEPTH,
} from "../../constants/scryfall-sets";
import type {
  ScryfallBulkCard,
  ScryfallSet,
  ScryfallSetList,
  ScryfallSymbolSetIndex,
  ScryfallSymbolSetIndexLoad,
} from "../../interfaces/scryfall";

const symbolSetIndexLoadsByApiOrigin = new Map<string, ScryfallSymbolSetIndexLoad>();
registerMapCache("scryfall-symbol-set-index", symbolSetIndexLoadsByApiOrigin);

function iconPathOf(set: ScryfallSet | undefined): string | null {
  if (!set?.icon_svg_uri) return null;
  try {
    return new URL(set.icon_svg_uri).pathname;
  } catch {
    return null;
  }
}

function symbolSetCodeOf(
  set: ScryfallSet,
  setsByCode: ReadonlyMap<string, ScryfallSet>,
): string {
  const icon = iconPathOf(set);
  let current = set;
  for (let depth = 0; icon && depth < SCRYFALL_SYMBOL_SET_MAX_PARENT_DEPTH; depth++) {
    const parent = current.parent_set_code
      ? setsByCode.get(current.parent_set_code)
      : undefined;
    if (!parent || iconPathOf(parent) !== icon) break;
    current = parent;
  }
  return current.code;
}

export function buildScryfallSymbolSetIndex(sets: ScryfallSet[]): ScryfallSymbolSetIndex {
  const setsByCode = new Map(sets.map((set) => [set.code, set]));
  const index = new Map<string, string>();
  for (const set of sets) {
    const symbolSetCode = symbolSetCodeOf(set, setsByCode);
    if (symbolSetCode !== set.code) index.set(set.code, symbolSetCode);
  }
  return index;
}

async function fetchSetsOnce(
  apiOrigin: string,
  signal: AbortSignal | undefined,
): Promise<ScryfallSet[]> {
  const timeout = AbortSignal.timeout(SCRYFALL_SET_LIST_TIMEOUT_MS);
  const response = await fetch(`${apiOrigin}/sets`, {
    headers: { Accept: "application/json", ...CARD_API_HEADERS },
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) {
    throw new Error(`Scryfall set list fetch failed: ${response.status}`);
  }
  const list = (await response.json()) as ScryfallSetList;
  if (!Array.isArray(list.data) || list.data.length === 0) {
    throw new Error("Scryfall set list was empty.");
  }
  return list.data;
}

async function fetchSets(
  apiOrigin: string,
  signal: AbortSignal | undefined,
): Promise<ScryfallSet[]> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetchSetsOnce(apiOrigin, signal);
    } catch (err) {
      if (signal?.aborted || attempt >= SCRYFALL_SET_LIST_ATTEMPTS) throw err;
      await new Promise((resolve) => setTimeout(resolve, SCRYFALL_SET_LIST_RETRY_WAIT_MS));
    }
  }
}

async function loadSymbolSetIndex(
  apiOrigin: string,
  addLog: ((message: string) => void) | undefined,
  signal: AbortSignal | undefined,
): Promise<ScryfallSymbolSetIndex> {
  const index = buildScryfallSymbolSetIndex(await fetchSets(apiOrigin, signal));
  addLog?.(`Loaded Scryfall sets: ${index.size} print their parent set's symbol.`);
  return index;
}

export function loadScryfallSymbolSetIndex(
  apiOrigin: string,
  addLog?: (message: string) => void,
  signal?: AbortSignal,
): Promise<ScryfallSymbolSetIndex> {
  const cached = symbolSetIndexLoadsByApiOrigin.get(apiOrigin);
  if (cached && Date.now() - cached.loadedAt < SCRYFALL_SYMBOL_SET_INDEX_MAX_AGE_MS) {
    return cached.index;
  }
  const index = loadSymbolSetIndex(apiOrigin, addLog, signal);
  symbolSetIndexLoadsByApiOrigin.set(apiOrigin, { loadedAt: Date.now(), index });
  index.catch(() => {
    if (symbolSetIndexLoadsByApiOrigin.get(apiOrigin)?.index === index) {
      symbolSetIndexLoadsByApiOrigin.delete(apiOrigin);
    }
  });
  return index;
}

export function withScryfallSymbolSet(
  card: Pick<ScryfallBulkCard, "set">,
  data: string,
  index: ScryfallSymbolSetIndex,
): string {
  const symbolSetCode = index.get(card.set);
  if (!symbolSetCode) return data;
  return JSON.stringify({
    ...(JSON.parse(data) as Record<string, unknown>),
    [SCRYFALL_SYMBOL_SET_DATA_KEY]: symbolSetCode,
  });
}
