import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";
import {
  toLookingForCardRef,
  type CardSearchPage,
  type CatalogGame,
  type LookingForCard,
  type LookingForListSaveResult,
  type LookingForListSettings,
  type Result,
} from "@magic-vault/shared";
import { apiGet, apiPut, unwrap } from "@/lib/api/client";
import { API_BASE } from "@/lib/constants/config";
import {
  EMPTY_LOOKING_FOR_CARD_SEARCH_PAGE,
  LOOKING_FOR_CARD_SEARCH_MIN_LENGTH,
  LOOKING_FOR_CARD_SEARCH_QUERY_KEY,
  LOOKING_FOR_LIST_API_PATH,
  LOOKING_FOR_LIST_QUERY_KEY,
  TRADE_LINK_LOOKING_FOR_QUERY_KEY,
  TRADE_LINK_LOOKING_FOR_STALE_MS,
} from "@/lib/constants/looking-for";
import { QUERY_STALE_MS } from "@/lib/constants/query";
import { TRADE_LINK_BASE_PATHS } from "@/lib/constants/trade";
import type { TradeLinkRef } from "@/lib/interfaces/trade";
import { ApiResultError } from "@/lib/api/api-result-error";
import { API_RESULT_DEFAULT_MESSAGE } from "@/lib/constants/errors";

export const lookingForListQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: [LOOKING_FOR_LIST_QUERY_KEY, orgId] as const,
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

export const tradeLinkLookingForQueryOptions = (link: TradeLinkRef) =>
  queryOptions({
    queryKey: [TRADE_LINK_LOOKING_FOR_QUERY_KEY, link.kind, link.guid, link.token] as const,
    queryFn: async (): Promise<LookingForCard[]> => {
      const query = new URLSearchParams({ token: link.token }).toString();
      const response = await fetch(
        `${API_BASE}/api/public/${TRADE_LINK_BASE_PATHS[link.kind]}/trade-offers/looking-for?${query}`,
      );
      const result = (await response.json()) as Result<LookingForCard[]>;
      if (!result.success || !result.data) throw new ApiResultError(result.message ?? API_RESULT_DEFAULT_MESSAGE);
      return result.data;
    },
    staleTime: TRADE_LINK_LOOKING_FOR_STALE_MS,
    retry: false,
  });
