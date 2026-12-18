import { CARD_SEARCH_ALL_LANGUAGES, type PlayingCard } from "@magic-vault/shared";
import {
  catalogCardKey,
  findCatalogCardKeys,
  loadCatalogCards,
} from "./card-catalog";
import { createCatalogCardCache } from "./catalog-card-cache";
import {
  CATALOG_CARD_CACHE_MAX_ENTRIES,
  CATALOG_CARD_CACHE_MAX_KEYS_PER_CACHED_READ,
  CATALOG_CARD_CACHE_TTL_MS,
  SAVED_ALTERNATIVE_KEYS,
  SAVED_CARD_READ_TIME_KEYS,
  SAVED_CARD_SCAN_KEYS,
} from "./constants/saved-cards";
import type {
  CatalogCardKey,
  SavedCardHydrateOptions,
  SavedCardItem,
  SavedCardScope,
  SavedCardSnapshots,
  SavedScanFields,
  SavedScanHydrateOptions,
} from "./interfaces/saved-cards";

const catalogCardCache = createCatalogCardCache({
  name: "catalog.hydratedCards",
  ttlMs: CATALOG_CARD_CACHE_TTL_MS,
  maxEntries: CATALOG_CARD_CACHE_MAX_ENTRIES,
  maxKeysPerCachedRead: CATALOG_CARD_CACHE_MAX_KEYS_PER_CACHED_READ,
  keyOf: catalogCardKey,
  load: loadCatalogCards,
});

export function clearCachedCatalogCards(): void {
  catalogCardCache.clear();
}

function withoutKeys<T extends object>(value: T, keys: readonly string[]): T {
  const copy = { ...value } as Record<string, unknown>;
  for (const key of keys) delete copy[key];
  return copy as T;
}

function onlyKeys<T extends object>(value: T, keys: readonly string[]): T {
  const source = value as Record<string, unknown>;
  return Object.fromEntries(
    keys.flatMap((key) => (source[key] === undefined ? [] : [[key, source[key]]])),
  ) as T;
}

function catalogKeyFor(
  scope: SavedCardScope,
  card: PlayingCard | null | undefined,
): CatalogCardKey | null {
  if (!scope.gameKey || !card?.id) return null;
  return { gameKey: scope.gameKey, lang: card.lang ?? scope.lang, cardId: card.id };
}

function lookupKey(scope: SavedCardScope, card: PlayingCard): string | null {
  const key = catalogKeyFor(scope, card);
  return key ? catalogCardKey(key) : null;
}

export function withCatalogCard<T extends PlayingCard>(
  saved: T,
  current: PlayingCard | undefined,
  { includeRaw }: SavedCardHydrateOptions,
): T {
  if (!current) {
    return withoutKeys(saved, includeRaw ? ["isMissingFromCatalog"] : ["raw", "isMissingFromCatalog"]);
  }
  const merged = {
    ...withoutKeys(current, ["raw"]),
    ...withoutKeys(saved, ["raw", "isMissingFromCatalog"]),
    ...withoutKeys(current, [...SAVED_CARD_SCAN_KEYS, "raw"]),
    image: current.image?.normal ? current.image : saved.image,
  };
  return (includeRaw ? { ...merged, raw: current.raw } : merged) as T;
}

export function withCollectionLanguage<T extends PlayingCard>(
  card: T,
  collectionLanguage: string | null | undefined,
): T {
  if (card.lang || !collectionLanguage) return card;
  if (collectionLanguage === CARD_SEARCH_ALL_LANGUAGES) return card;
  return { ...card, lang: collectionLanguage };
}

export async function hydrateSavedCards<T extends PlayingCard>(
  items: SavedCardItem<T>[],
  options: SavedCardHydrateOptions,
): Promise<T[]> {
  const keys = items.flatMap((item) => catalogKeyFor(item, item.card) ?? []);
  const catalog = keys.length > 0 ? await catalogCardCache.load(keys) : new Map();
  return items.map((item) => {
    const key = lookupKey(item, item.card);
    return withCatalogMissingFlag(
      withCatalogCard(item.card, key ? catalog.get(key) : undefined, options),
      !!key && !catalog.has(key),
    );
  });
}

function withCatalogMissingFlag<T extends PlayingCard>(card: T, isMissingFromCatalog: boolean): T {
  return isMissingFromCatalog ? { ...card, isMissingFromCatalog: true } : card;
}

export async function hydrateSavedScans<T extends SavedScanFields>(
  scope: SavedCardScope,
  scans: T[],
  options: SavedScanHydrateOptions,
): Promise<T[]> {
  const keys = scans.flatMap((scan) =>
    [scan.card, ...(scan.alternativeMatches ?? [])].flatMap(
      (card) => catalogKeyFor(scope, card) ?? [],
    ),
  );
  if (keys.length === 0) return scans;
  return hydrateSavedScansFromCatalog(
    scope,
    scans,
    await catalogCardCache.load(keys),
    options,
  );
}

export function hydrateSavedScansFromCatalog<T extends SavedScanFields>(
  scope: SavedCardScope,
  scans: T[],
  catalog: Map<string, PlayingCard>,
  options: SavedScanHydrateOptions,
): T[] {
  const mainCardOptions = { includeRaw: options.includeRaw };
  const alternativeMatchOptions = {
    includeRaw: options.includeRawOnAlternativeMatches ?? options.includeRaw,
  };
  const hydrate = <C extends PlayingCard>(
    card: C,
    cardOptions: SavedCardHydrateOptions,
  ): C => {
    const key = lookupKey(scope, card);
    return withCollectionLanguage(
      withCatalogCard(card, key ? catalog.get(key) : undefined, cardOptions),
      scope.lang,
    );
  };
  const hydrateMainCard = <C extends PlayingCard>(card: C): C => {
    const key = lookupKey(scope, card);
    return withCatalogMissingFlag(
      hydrate(card, mainCardOptions),
      !!key && !catalog.has(key),
    );
  };
  return scans.map((scan) => ({
    ...scan,
    card: scan.card ? hydrateMainCard(scan.card) : scan.card,
    alternativeMatches:
      scan.alternativeMatches?.map((alternative) =>
        hydrate(alternative, alternativeMatchOptions),
      ) ?? scan.alternativeMatches,
  }));
}

export function savedCardCatalogKeys(
  scope: SavedCardScope,
  card: PlayingCard,
  alternativeMatches: PlayingCard[] | null | undefined,
): CatalogCardKey[] {
  return [card, ...(alternativeMatches ?? [])].flatMap(
    (entry) => catalogKeyFor(scope, entry) ?? [],
  );
}

export function slimSavedCardSnapshots<
  TCard extends PlayingCard,
  TAlternative extends PlayingCard,
>(
  scope: SavedCardScope,
  card: TCard,
  alternativeMatches: TAlternative[] | null | undefined,
  inCatalog: Set<string>,
): SavedCardSnapshots<TCard, TAlternative> {
  const alternatives = alternativeMatches?.length ? alternativeMatches : null;
  const isInCatalog = (entry: PlayingCard) => {
    const key = lookupKey(scope, entry);
    return !!key && inCatalog.has(key);
  };
  const readTimeKeys = SAVED_CARD_READ_TIME_KEYS.filter((key) => key !== "raw");
  return {
    card: withoutKeys(
      card,
      isInCatalog(card) ? SAVED_CARD_READ_TIME_KEYS : readTimeKeys,
    ),
    alternativeMatches:
      alternatives?.map((alternative) =>
        isInCatalog(alternative)
          ? onlyKeys(alternative, SAVED_ALTERNATIVE_KEYS)
          : withoutKeys(alternative, readTimeKeys),
      ) ?? null,
  };
}

export async function toSavedCardSnapshots<
  TCard extends PlayingCard,
  TAlternative extends PlayingCard,
>(
  scope: SavedCardScope,
  card: TCard,
  alternativeMatches: TAlternative[] | null | undefined,
): Promise<SavedCardSnapshots<TCard, TAlternative>> {
  const keys = savedCardCatalogKeys(scope, card, alternativeMatches);
  const inCatalog = keys.length > 0 ? await findCatalogCardKeys(keys) : new Set<string>();
  return slimSavedCardSnapshots(scope, card, alternativeMatches, inCatalog);
}

function withoutRaw<C extends PlayingCard>(card: C): C {
  return card.raw === undefined ? card : { ...card, raw: undefined };
}

export function withAlternativeMatchCounts<T extends SavedScanFields>(
  scans: T[],
): (T & { alternativeMatchCount: number })[] {
  return scans.map(({ alternativeMatches, ...scan }) => ({
    ...(scan as T),
    alternativeMatchCount:
      (scan as { alternativeMatchCount?: number }).alternativeMatchCount ?? alternativeMatches?.length ?? 0,
  }));
}

export function withoutRawCardData<T extends SavedScanFields>(scans: T[]): T[] {
  return scans.map((scan) => ({
    ...scan,
    card: scan.card ? withoutRaw(scan.card) : scan.card,
    alternativeMatches:
      scan.alternativeMatches?.map(withoutRaw) ?? scan.alternativeMatches,
  }));
}
