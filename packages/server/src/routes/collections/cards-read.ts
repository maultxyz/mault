import { COLLECTION_CARDS_SUMMARY_REFRESH_MS, COLLECTION_CARDS_SUMMARY_STALE_WHILE_REFRESHING_MS } from "../../lib/constants/collection-read-caches";
import {
  COLLECTION_CARDS_INCLUDE_UNMATCHED_PARAM,
  COLLECTION_CARDS_PAGE_SIZE,
  COLLECTION_CARDS_RAW_CARD_DATA_MAIN_ONLY,
  COLLECTION_CARDS_ALTERNATIVES_COUNT_ONLY,
  COLLECTION_CARDS_ALTERNATIVES_PARAM,
  COLLECTION_CARDS_RAW_CARD_DATA_NONE,
  COLLECTION_CARDS_RAW_CARD_DATA_PARAM,
  pageSizeFromQuery,
  type CollectionCardsCount,
  type CollectionCardsPage,
  type CollectionCardsQuery,
  type CollectionCardsSummary,
  type ScanTimelineBuckets,
  isScanTimelineGrouping,
} from "@magic-vault/shared";
import type { Transaction } from "../../db";
import {
  loadInlineUnmatchedCards,
  showsInlineUnmatchedCards,
} from "./cards-inline-unmatched";
import {
  applyCardPricesToAlternativeMatches,
  applyStoredPricesToScans,
  loadStoredScanPrices,
} from "../../lib/card-search/card-prices";
import {
  COLLECTION_CARDS_AGGREGATE_CACHE_MAX_ENTRIES,
  COLLECTION_CARDS_AGGREGATE_CACHE_TTL_MS,
  GROUPED_CARD_RANKING_CACHE_TTL_MS,
} from "../../lib/constants/collection-read-caches";
import { GROUPED_CARD_RANKING_CACHE_ENTRIES_PER_PROCESS } from "../../lib/constants/collection-card-pages";
import { groupedCardRankingPage } from "../../lib/grouped-card-ranking";
import { readStoredCardStats } from "../../lib/collection-card-stats";
import { createOrgReadCache } from "../../lib/org-read-cache";
import { loadOrgPricing } from "../../lib/price-source";
import {
  hydrateSavedScans,
  withAlternativeMatchCounts,
  withoutRawCardData,
} from "../../lib/saved-cards";
import {
  cardFilterSql,
  cardQueryFiltersByFields,
  cardQueryUsesCatalog,
  collectionCardFilterSql,
  findCardsCollection,
  isUnfilteredCardsQuery,
  loadCardsCount,
  loadCardStats,
  loadGroupedCardRanking,
  loadGroupedCardsPageFromRanking,
  loadScanTimelineBuckets,
  loadUnhydratedCardsPage,
  parseCardsQuery,
  parsePage,
} from "./cards-query";
import type {
  CachedGroupedCardRanking,
  CardsCollection,
  CollectionCardsPageEntries,
  TransactionRunner,
} from "../../lib/interfaces/collections";
import type { CardsPageRequest } from "../../lib/interfaces/collection-card-pages";

const cardsSummaryCache = createOrgReadCache<CollectionCardsSummary | null>(
  "org.collectionCardsSummary",
  COLLECTION_CARDS_SUMMARY_REFRESH_MS,
  COLLECTION_CARDS_AGGREGATE_CACHE_MAX_ENTRIES,
  0,
  { isUnaffectedByCardWrites: true, staleWhileRefreshingMs: COLLECTION_CARDS_SUMMARY_STALE_WHILE_REFRESHING_MS },
);

const cardsCountCache = createOrgReadCache<CollectionCardsCount | null>(
  "org.collectionCardsCount",
  COLLECTION_CARDS_AGGREGATE_CACHE_TTL_MS,
  COLLECTION_CARDS_AGGREGATE_CACHE_MAX_ENTRIES,
);

const scanTimelineBucketsCache = createOrgReadCache<ScanTimelineBuckets | null>(
  "org.scanTimelineBuckets",
  COLLECTION_CARDS_AGGREGATE_CACHE_TTL_MS,
  COLLECTION_CARDS_AGGREGATE_CACHE_MAX_ENTRIES,
);

const groupedCardRankingCache = createOrgReadCache<CachedGroupedCardRanking | null>(
  "org.groupedCardRanking",
  GROUPED_CARD_RANKING_CACHE_TTL_MS,
  GROUPED_CARD_RANKING_CACHE_ENTRIES_PER_PROCESS,
);

function cardFilterCacheKey(
  collectionGuid: string,
  { search, filters, unreviewed, conditionScale }: CollectionCardsQuery,
  ...extraKeyParts: string[]
): string {
  return JSON.stringify([collectionGuid, search, filters, unreviewed, conditionScale ?? null, ...extraKeyParts]);
}

async function loadUngroupedCardsPageEntries(
  tx: Transaction,
  collection: CardsCollection,
  { guid, orgId, query, page, pageSize, countsAlternativeMatches }: CardsPageRequest,
): Promise<CollectionCardsPageEntries> {
  let pageWithTotals: CollectionCardsPageEntries | undefined;
  const count = await cardsCountCache.get(orgId, cardFilterCacheKey(guid, query), async () => {
    pageWithTotals = await loadUnhydratedCardsPage(tx, collection, query, page, pageSize, {
      countsAlternativeMatches,
    });
    return { totalCount: pageWithTotals.totalEntries };
  });
  const data =
    pageWithTotals ??
    (await loadUnhydratedCardsPage(tx, collection, query, page, pageSize, {
      ungroupedTotalsAreLoadedSeparately: true,
      countsAlternativeMatches,
    }));
  const totalCount = count?.totalCount ?? data.totalEntries;
  return { ...data, totalEntries: totalCount, totalCards: totalCount };
}

async function loadGroupedCardsPageEntries(
  tx: Transaction,
  collection: CardsCollection,
  { guid, orgId, query, page, pageSize, countsAlternativeMatches }: CardsPageRequest,
): Promise<CollectionCardsPageEntries> {
  let firstPage: CollectionCardsPageEntries | undefined;
  const cachedRanking = await groupedCardRankingCache.get(
    orgId,
    cardFilterCacheKey(guid, query, query.sort ?? ""),
    async () => {
      if (page !== 0) return loadGroupedCardRanking(tx, collection, query);
      firstPage = await loadUnhydratedCardsPage(tx, collection, query, page, pageSize, {
        countsAlternativeMatches,
      });
      return null;
    },
  );
  if (firstPage) return firstPage;
  return cachedRanking && !cachedRanking.isTooLargeToCache
    ? loadGroupedCardsPageFromRanking(
        tx,
        collection,
        groupedCardRankingPage(cachedRanking.ranking, page, pageSize),
        countsAlternativeMatches,
      )
    : loadUnhydratedCardsPage(tx, collection, query, page, pageSize, { countsAlternativeMatches });
}

export async function readCardsPage(
  run: TransactionRunner,
  guid: string,
  orgId: string,
  params: Record<string, string>,
): Promise<CollectionCardsPage | null> {
  const query = parseCardsQuery(params);
  const page = parsePage(params.page);
  const pageSize = pageSizeFromQuery(params.limit, COLLECTION_CARDS_PAGE_SIZE);
  const countsAlternativeMatches =
    params[COLLECTION_CARDS_ALTERNATIVES_PARAM] === COLLECTION_CARDS_ALTERNATIVES_COUNT_ONLY;
  const request: CardsPageRequest = { guid, orgId, query, page, pageSize, countsAlternativeMatches };
  const includesUnmatched =
    params[COLLECTION_CARDS_INCLUDE_UNMATCHED_PARAM] === "1" &&
    showsInlineUnmatchedCards(query);
  const loaded = await run(async (tx: Transaction) => {
    const collection = await findCardsCollection(tx, guid, orgId);
    if (!collection) return null;
    const loadedData = query.grouped
      ? await loadGroupedCardsPageEntries(tx, collection, request)
      : await loadUngroupedCardsPageEntries(tx, collection, request);
    const { storedPrices: pageStoredPrices, ...pageData } = loadedData;
    const data = countsAlternativeMatches
      ? { ...pageData, items: withAlternativeMatchCounts(pageData.items) }
      : pageData;
    const storedPrices =
      pageStoredPrices ??
      (await loadStoredScanPrices(tx, collection.gameKey, collection.lang, data.items));
    const unmatched = includesUnmatched
      ? await loadInlineUnmatchedCards(tx, collection, query, {
          firstScanId: data.items[0]?.scanId,
          lastScanId: data.items.at(-1)?.scanId,
          isFirstPage: page === 0,
          isLastPage: (page + 1) * pageSize >= data.totalEntries,
        })
      : undefined;
    return { collection, data, storedPrices, unmatched };
  });
  if (!loaded) return null;
  const { collection, data, storedPrices, unmatched } = loaded;
  const hydratedItems = await hydrateSavedScans(
    { gameKey: collection.gameKey, lang: collection.lang },
    data.items,
    {
      includeRaw: true,
      includeRawOnAlternativeMatches:
        params[COLLECTION_CARDS_RAW_CARD_DATA_PARAM] !==
        COLLECTION_CARDS_RAW_CARD_DATA_MAIN_ONLY,
    },
  );
  const pricedItems = await applyCardPricesToAlternativeMatches(
    collection.gameKey,
    collection.lang,
    await applyStoredPricesToScans(
      { gameKey: collection.gameKey, lang: collection.lang },
      hydratedItems,
      storedPrices,
    ),
  );
  const items =
    params[COLLECTION_CARDS_RAW_CARD_DATA_PARAM] ===
    COLLECTION_CARDS_RAW_CARD_DATA_NONE
      ? withoutRawCardData(pricedItems)
      : pricedItems;
  return {
    ...data,
    items,
    page,
    pageSize,
    ...(unmatched ? { unmatched } : {}),
  };
}

export async function readCardsSummary(
  run: TransactionRunner,
  guid: string,
  orgId: string,
  params: Record<string, string>,
): Promise<CollectionCardsSummary | null> {
  const query = parseCardsQuery(params);
  if (isUnfilteredCardsQuery(query)) {
    const collection = await run((tx) => findCardsCollection(tx, guid, orgId));
    if (!collection) return null;
    const { payload: stats, isRefreshing } = await readStoredCardStats(
      collection,
      collection.pricing,
    );
    return {
      all: stats,
      filtered: stats,
      ...(isRefreshing ? { isRefreshing: true } : {}),
    };
  }
  return cardsSummaryCache.get(orgId, cardFilterCacheKey(guid, query), () =>
    run(async (tx) => {
      const collection = await findCardsCollection(tx, guid, orgId);
      if (!collection) return null;
      const pricing = await loadOrgPricing(tx, orgId);
      return loadCardStats(
        tx,
        collection,
        cardFilterSql(query, undefined, pricing, collection.gameKey, collection.fieldDefinitions),
        pricing,
        cardQueryFiltersByFields(query),
      );
    }),
  );
}

export async function readCardsCount(
  run: TransactionRunner,
  guid: string,
  orgId: string,
  params: Record<string, string>,
): Promise<CollectionCardsCount | null> {
  const query = parseCardsQuery(params);
  return cardsCountCache.get(orgId, cardFilterCacheKey(guid, query), () =>
    run(async (tx) => {
      const collection = await findCardsCollection(tx, guid, orgId);
      if (!collection) return null;
      return {
        totalCount: await loadCardsCount(
          tx,
          collection,
          collectionCardFilterSql(query, collection),
          cardQueryUsesCatalog(query, collection),
        ),
      };
    }),
  );
}

function isKnownTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export async function readScanTimelineBuckets(
  run: TransactionRunner,
  guid: string,
  orgId: string,
  params: Record<string, string>,
): Promise<ScanTimelineBuckets | "invalid_params" | null> {
  const { grouping, timeZone } = params;
  if (!isScanTimelineGrouping(grouping) || !timeZone || !isKnownTimeZone(timeZone)) {
    return "invalid_params";
  }
  const query = parseCardsQuery(params);
  return scanTimelineBucketsCache.get(
    orgId,
    cardFilterCacheKey(guid, query, grouping, timeZone),
    () =>
      run(async (tx) => {
        const collection = await findCardsCollection(tx, guid, orgId);
        if (!collection) return null;
        return {
          buckets: await loadScanTimelineBuckets(
            tx,
            collection,
            collectionCardFilterSql(query, collection),
            cardQueryUsesCatalog(query, collection),
            grouping,
            timeZone,
          ),
        };
      }),
  );
}
