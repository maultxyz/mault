import { apiGet, apiPut, publicGet } from "@/lib/api/client";
import {
  LOOKING_FOR_CARD_SEARCH_QUERY_KEY,
  LOOKING_FOR_LIST_QUERY_KEY,
  LOOKING_FOR_SEARCH_MIN_LENGTH,
  LOOKING_FOR_SHOP_CATALOG_PATH,
  LOOKING_FOR_TRADE_LINK_PATH_SUFFIX,
  PUBLIC_LOOKING_FOR_QUERY_KEY,
} from "@/lib/constants/looking-for-list";
import type { PublicLookingForSource } from "@/lib/interfaces/looking-for-list";
import type { PublicCardsSource } from "@/lib/interfaces/public-cards";
import type { TradeOfferLink } from "@/lib/interfaces/trade-offers";
import {
  toLookingForCardRef,
  toTradeOfferCardOption,
  type CardSearchPage,
  type LookingForCard,
  type LookingForListSaveResult,
  type LookingForListSettings,
  type Result,
} from "@magic-vault/shared";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";

export const lookingForListKeys = {
  settings: (orgId: string | undefined) => [LOOKING_FOR_LIST_QUERY_KEY, orgId] as const,
};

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
    params: { token: link.token },
  };
}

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
