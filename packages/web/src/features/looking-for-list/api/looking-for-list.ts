import { apiGet, apiPost, apiPut, publicGet } from "@/lib/api/client";
import {
  LOOKING_FOR_CARD_SEARCH_QUERY_KEY,
  LOOKING_FOR_IMPORT_PREVIEW_QUERY_KEY,
  LOOKING_FOR_LIST_QUERY_KEY,
  LOOKING_FOR_SEARCH_MIN_LENGTH,
  LOOKING_FOR_SHOP_CATALOG_PATH,
  LOOKING_FOR_TRADE_LINK_PATH_SUFFIX,
  PUBLIC_LOOKING_FOR_QUERY_KEY,
} from "@/lib/constants/looking-for-list";
import type {
  LookingForImportPreviewRequest,
  PublicLookingForSource,
} from "@/lib/interfaces/looking-for-list";
import type { PublicCardsSource } from "@/lib/interfaces/public-cards";
import type { TradeOfferLink } from "@/lib/interfaces/trade-offers";
import {
  LOOKING_FOR_CARDS_PER_REQUEST_MAX,
  lookingForCardKey,
  lookingForCardsSearchParams,
  toLookingForCardRef,
  toTradeOfferCardOption,
  type CardSearchPage,
  type LookingForCard,
  type LookingForCardAddition,
  type LookingForCardRef,
  type LookingForCardsRequest,
  type LookingForChangeResult,
  type LookingForCsvImportRequest,
  type LookingForCsvImportResult,
  type LookingForListCard,
  type LookingForListSaveResult,
  type LookingForListSettings,
  type LookingForManagedCard,
  type LookingForMatches,
  type LookingForOverview,
  type PagedList,
  type PublicLookingForOverview,
  type Result,
} from "@magic-vault/shared";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";

export const lookingForListKeys = {
  root: (orgId: string | undefined) => [LOOKING_FOR_LIST_QUERY_KEY, orgId] as const,
  settings: (orgId: string | undefined) => [...lookingForListKeys.root(orgId), "settings"] as const,
  overview: (orgId: string | undefined) => [...lookingForListKeys.root(orgId), "overview"] as const,
  pages: (orgId: string | undefined) => [...lookingForListKeys.root(orgId), "cards"] as const,
  matches: (orgId: string | undefined) => [...lookingForListKeys.root(orgId), "matches"] as const,
};

async function dataOf<T>(request: Promise<Result<T>>): Promise<T> {
  const result = await request;
  if (!result.success || !result.data) throw new Error(result.message);
  return result.data;
}

export const lookingForOverviewQueryOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: lookingForListKeys.overview(orgId),
    queryFn: ({ signal }) =>
      dataOf(apiGet<Result<LookingForOverview>>("/api/looking-for-list/overview", { signal })),
    enabled: !!orgId,
  });

export const lookingForCardsPageQueryOptions = (
  orgId: string | undefined,
  request: LookingForCardsRequest,
) =>
  queryOptions({
    queryKey: [...lookingForListKeys.pages(orgId), request] as const,
    queryFn: ({ signal }) =>
      dataOf(
        apiGet<Result<PagedList<LookingForManagedCard>>>(
          `/api/looking-for-list/cards?${new URLSearchParams(lookingForCardsSearchParams(request))}`,
          { signal },
        ),
      ),
    enabled: !!orgId,
    placeholderData: keepPreviousData,
  });

export const lookingForMatchesQueryOptions = (
  orgId: string | undefined,
  cards: LookingForCardRef[],
) => {
  const refs = cards.slice(0, LOOKING_FOR_CARDS_PER_REQUEST_MAX).map(toLookingForCardRef);
  return queryOptions({
    queryKey: [...lookingForListKeys.matches(orgId), refs.map(lookingForCardKey)] as const,
    queryFn: () =>
      dataOf(apiPost<Result<LookingForMatches>>("/api/looking-for-list/matches", { cards: refs })),
    enabled: !!orgId && refs.length > 0,
  });
};

export function addLookingForCards(cards: LookingForCardAddition[]): Promise<LookingForChangeResult> {
  return apiPost<LookingForChangeResult>("/api/looking-for-list/cards", { cards });
}

export function removeLookingForCards(cards: LookingForCardRef[]): Promise<LookingForChangeResult> {
  return apiPost<LookingForChangeResult>("/api/looking-for-list/cards/removals", {
    cards: cards.map(toLookingForCardRef),
  });
}

export function saveMostWantedCards(cards: LookingForCardRef[]): Promise<LookingForChangeResult> {
  return apiPut<LookingForChangeResult>("/api/looking-for-list/most-wanted", {
    cards: cards.map(toLookingForCardRef),
  });
}

export const lookingForImportPreviewQueryOptions = (
  orgId: string | undefined,
  request: LookingForImportPreviewRequest | null,
) =>
  queryOptions({
    queryKey: [LOOKING_FOR_IMPORT_PREVIEW_QUERY_KEY, orgId, request?.id] as const,
    queryFn: () =>
      dataOf(
        apiPost<Result<LookingForCsvImportResult>>("/api/looking-for-list/csv-import/preview", {
          gameKey: request?.gameKey,
          lang: request?.lang,
          rows: request?.rows,
        }),
      ),
    enabled: !!orgId && !!request,
    staleTime: Infinity,
    gcTime: 0,
  });

export function importLookingForCards(
  request: LookingForCsvImportRequest,
): Promise<LookingForCsvImportResult> {
  return dataOf(
    apiPost<Result<LookingForCsvImportResult>>("/api/looking-for-list/csv-import", request),
  );
}

export const lookingForListQueryOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: lookingForListKeys.settings(orgId),
    queryFn: async ({ signal }) => {
      const result = await apiGet<Result<LookingForListSettings>>("/api/looking-for-list", {
        signal,
      });
      if (!result.success || !result.data) throw new Error(result.message);
      return result.data;
    },
    enabled: !!orgId,
  });

export function saveLookingForList(cards: LookingForCard[]): Promise<LookingForListSaveResult> {
  return apiPut<LookingForListSaveResult>("/api/looking-for-list", {
    cards: cards.map(toLookingForCardRef),
  });
}

export const lookingForCardSearchQueryOptions = (
  orgId: string | undefined,
  gameKey: string,
  lang: string,
  query: string,
) =>
  queryOptions({
    queryKey: [LOOKING_FOR_CARD_SEARCH_QUERY_KEY, orgId, gameKey, lang, query] as const,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ gameKey, lang, q: query });
      const result = await apiGet<Result<CardSearchPage>>(`/api/cards/search?${params}`, {
        signal,
      });
      return (result.data?.cards ?? []).map((card) => ({
        ...toTradeOfferCardOption(card, gameKey),
        lang,
      }));
    },
    enabled: !!orgId && !!gameKey && query.length >= LOOKING_FOR_SEARCH_MIN_LENGTH,
    placeholderData: keepPreviousData,
  });

export function shopCatalogLookingForSource(source: PublicCardsSource): PublicLookingForSource {
  return { path: LOOKING_FOR_SHOP_CATALOG_PATH, params: source.linkParams };
}

export function tradeLinkLookingForSource(link: TradeOfferLink): PublicLookingForSource {
  return {
    path: `${link.basePath}${LOOKING_FOR_TRADE_LINK_PATH_SUFFIX}`,
    params: link.linkParams,
  };
}

export const publicLookingForOverviewQueryOptions = (source: PublicLookingForSource) =>
  queryOptions({
    queryKey: [PUBLIC_LOOKING_FOR_QUERY_KEY, source.path, source.params, "overview"] as const,
    queryFn: () =>
      dataOf(
        publicGet<Result<PublicLookingForOverview>>(
          `/api/public/${source.path}/overview?${new URLSearchParams(source.params)}`,
        ),
      ),
    retry: false,
  });

export const publicLookingForPageQueryOptions = (
  source: PublicLookingForSource,
  request: LookingForCardsRequest,
) =>
  queryOptions({
    queryKey: [PUBLIC_LOOKING_FOR_QUERY_KEY, source.path, source.params, "cards", request] as const,
    queryFn: () =>
      dataOf(
        publicGet<Result<PagedList<LookingForListCard>>>(
          `/api/public/${source.path}/cards?${new URLSearchParams({
            ...source.params,
            ...lookingForCardsSearchParams(request),
          })}`,
        ),
      ),
    placeholderData: keepPreviousData,
  });

export const publicLookingForQueryOptions = (source: PublicLookingForSource) =>
  queryOptions({
    queryKey: [PUBLIC_LOOKING_FOR_QUERY_KEY, source.path, source.params] as const,
    queryFn: async () => {
      const params = new URLSearchParams(source.params);
      const result = await publicGet<Result<LookingForCard[]>>(
        `/api/public/${source.path}?${params}`,
      );
      return result.data ?? [];
    },
    retry: false,
  });
