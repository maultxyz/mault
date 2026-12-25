import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";
import {
  DEFAULT_LOOKING_FOR_CARDS_REQUEST,
  LOOKING_FOR_CARDS_PER_REQUEST_MAX,
  lookingForCardKey,
  lookingForCardsSearchParams,
  toLookingForCardRef,
  type CardSearchPage,
  type CatalogGame,
  type LookingForCard,
  type LookingForCardAddition,
  type LookingForCardRef,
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
import { apiGet, apiPost, apiPut, unwrap } from "@/lib/api/client";
import { API_BASE } from "@/lib/constants/config";
import {
  EMPTY_LOOKING_FOR_CARD_SEARCH_PAGE,
  LOOKING_FOR_CARD_SEARCH_MIN_LENGTH,
  LOOKING_FOR_CARD_SEARCH_QUERY_KEY,
  LOOKING_FOR_IMPORT_PREVIEW_QUERY_KEY,
  LOOKING_FOR_LIST_API_PATH,
  LOOKING_FOR_LIST_QUERY_KEY,
  TRADE_LINK_LOOKING_FOR_QUERY_KEY,
  TRADE_LINK_LOOKING_FOR_STALE_MS,
} from "@/lib/constants/looking-for";
import { QUERY_STALE_MS } from "@/lib/constants/query";
import { TRADE_LINK_BASE_PATHS } from "@/lib/constants/trade";
import type { LookingForImportPreviewRequest, LookingForListFilters } from "@/lib/interfaces/looking-for";
import type { TradeLinkRef } from "@/lib/interfaces/trade";
import { ApiResultError } from "@/lib/api/api-result-error";
import { API_RESULT_DEFAULT_MESSAGE } from "@/lib/constants/errors";

export const lookingForListKeys = {
  root: (orgId: string | null) => [LOOKING_FOR_LIST_QUERY_KEY, orgId] as const,
  settings: (orgId: string | null) => [...lookingForListKeys.root(orgId), "settings"] as const,
  overview: (orgId: string | null) => [...lookingForListKeys.root(orgId), "overview"] as const,
  pages: (orgId: string | null) => [...lookingForListKeys.root(orgId), "cards"] as const,
  matches: (orgId: string | null) => [...lookingForListKeys.root(orgId), "matches"] as const,
};

function nextLookingForPage<Card>(lastPage: PagedList<Card>): number | undefined {
  return lastPage.page * lastPage.pageSize < lastPage.total ? lastPage.page + 1 : undefined;
}

export const lookingForOverviewQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: lookingForListKeys.overview(orgId),
    queryFn: () => unwrap(apiGet<Result<LookingForOverview>>(`${LOOKING_FOR_LIST_API_PATH}/overview`)),
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
  });

export const lookingForCardsQueryOptions = (orgId: string | null, filters: LookingForListFilters) =>
  infiniteQueryOptions({
    queryKey: [...lookingForListKeys.pages(orgId), filters] as const,
    queryFn: ({ pageParam }) =>
      unwrap(
        apiGet<Result<PagedList<LookingForManagedCard>>>(
          `${LOOKING_FOR_LIST_API_PATH}/cards?${new URLSearchParams(
            lookingForCardsSearchParams({ ...DEFAULT_LOOKING_FOR_CARDS_REQUEST, ...filters, page: pageParam }),
          ).toString()}`,
        ),
      ),
    initialPageParam: 1,
    getNextPageParam: nextLookingForPage,
    enabled: !!orgId,
    placeholderData: keepPreviousData,
    staleTime: QUERY_STALE_MS,
  });

export const lookingForMatchesQueryOptions = (orgId: string | null, cards: LookingForCardRef[]) => {
  const refs = cards.slice(0, LOOKING_FOR_CARDS_PER_REQUEST_MAX).map(toLookingForCardRef);
  return queryOptions({
    queryKey: [...lookingForListKeys.matches(orgId), refs.map(lookingForCardKey)] as const,
    queryFn: () =>
      unwrap(apiPost<Result<LookingForMatches>>(`${LOOKING_FOR_LIST_API_PATH}/matches`, { cards: refs })),
    enabled: !!orgId && refs.length > 0,
  });
};

export function addLookingForCards(cards: LookingForCardAddition[]): Promise<LookingForChangeResult> {
  return apiPost<LookingForChangeResult>(`${LOOKING_FOR_LIST_API_PATH}/cards`, { cards });
}

export function removeLookingForCards(cards: LookingForCardRef[]): Promise<LookingForChangeResult> {
  return apiPost<LookingForChangeResult>(`${LOOKING_FOR_LIST_API_PATH}/cards/removals`, {
    cards: cards.map(toLookingForCardRef),
  });
}

export function saveMostWantedCards(cards: LookingForCardRef[]): Promise<LookingForChangeResult> {
  return apiPut<LookingForChangeResult>(`${LOOKING_FOR_LIST_API_PATH}/most-wanted`, {
    cards: cards.map(toLookingForCardRef),
  });
}

export const lookingForImportPreviewQueryOptions = (
  orgId: string | null,
  request: LookingForImportPreviewRequest | null,
) =>
  queryOptions({
    queryKey: [LOOKING_FOR_IMPORT_PREVIEW_QUERY_KEY, orgId, request?.id] as const,
    queryFn: () =>
      unwrap(
        apiPost<Result<LookingForCsvImportResult>>(`${LOOKING_FOR_LIST_API_PATH}/csv-import/preview`, {
          gameKey: request?.gameKey,
          lang: request?.lang,
          rows: request?.rows,
        }),
      ),
    enabled: !!orgId && !!request,
    staleTime: Infinity,
    gcTime: 0,
  });

export function importLookingForCards(request: LookingForCsvImportRequest): Promise<LookingForCsvImportResult> {
  return unwrap(
    apiPost<Result<LookingForCsvImportResult>>(`${LOOKING_FOR_LIST_API_PATH}/csv-import`, request),
  );
}

export const lookingForListQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: lookingForListKeys.settings(orgId),
    queryFn: () => unwrap(apiGet<Result<LookingForListSettings>>(LOOKING_FOR_LIST_API_PATH)),
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
  });

export function saveLookingForList(cards: LookingForCard[]): Promise<LookingForListSaveResult> {
  return apiPut<LookingForListSaveResult>(LOOKING_FOR_LIST_API_PATH, {
    cards: cards.map(toLookingForCardRef),
  });
}

export const lookingForCardSearchQueryOptions = (game: CatalogGame | null, query: string) =>
  infiniteQueryOptions({
    queryKey: [LOOKING_FOR_CARD_SEARCH_QUERY_KEY, game?.gameKey ?? "", game?.lang ?? "", query] as const,
    queryFn: async ({ pageParam }): Promise<CardSearchPage> => {
      const params = new URLSearchParams({ q: query, gameKey: game?.gameKey ?? "", lang: game?.lang ?? "" });
      if (pageParam > 0) params.set("offset", String(pageParam));
      const result = await apiGet<Result<CardSearchPage>>(`/api/cards/search?${params.toString()}`);
      return result.success && result.data ? result.data : EMPTY_LOOKING_FOR_CARD_SEARCH_PAGE;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
    enabled: !!game && query.length >= LOOKING_FOR_CARD_SEARCH_MIN_LENGTH,
    placeholderData: keepPreviousData,
    retry: false,
  });

async function fetchTradeLinkLookingFor<T>(
  link: TradeLinkRef,
  path: string,
  params: Record<string, string> = {},
): Promise<T> {
  const query = new URLSearchParams({ token: link.token, ...params }).toString();
  const response = await fetch(
    `${API_BASE}/api/public/${TRADE_LINK_BASE_PATHS[link.kind]}/trade-offers/looking-for${path}?${query}`,
  );
  const result = (await response.json()) as Result<T>;
  if (!result.success || !result.data) throw new ApiResultError(result.message ?? API_RESULT_DEFAULT_MESSAGE);
  return result.data;
}

export const tradeLinkLookingForOverviewQueryOptions = (link: TradeLinkRef) =>
  queryOptions({
    queryKey: [TRADE_LINK_LOOKING_FOR_QUERY_KEY, link.kind, link.guid, link.token, "overview"] as const,
    queryFn: () => fetchTradeLinkLookingFor<PublicLookingForOverview>(link, "/overview"),
    staleTime: TRADE_LINK_LOOKING_FOR_STALE_MS,
    retry: false,
  });

export const tradeLinkLookingForCardsQueryOptions = (link: TradeLinkRef, filters: LookingForListFilters) =>
  infiniteQueryOptions({
    queryKey: [TRADE_LINK_LOOKING_FOR_QUERY_KEY, link.kind, link.guid, link.token, "cards", filters] as const,
    queryFn: ({ pageParam }) =>
      fetchTradeLinkLookingFor<PagedList<LookingForListCard>>(
        link,
        "/cards",
        lookingForCardsSearchParams({ ...DEFAULT_LOOKING_FOR_CARDS_REQUEST, ...filters, page: pageParam }),
      ),
    initialPageParam: 1,
    getNextPageParam: nextLookingForPage,
    placeholderData: keepPreviousData,
    staleTime: TRADE_LINK_LOOKING_FOR_STALE_MS,
  });

export const tradeLinkLookingForQueryOptions = (link: TradeLinkRef) =>
  queryOptions({
    queryKey: [TRADE_LINK_LOOKING_FOR_QUERY_KEY, link.kind, link.guid, link.token] as const,
    queryFn: () => fetchTradeLinkLookingFor<LookingForCard[]>(link, ""),
    staleTime: TRADE_LINK_LOOKING_FOR_STALE_MS,
    retry: false,
  });
