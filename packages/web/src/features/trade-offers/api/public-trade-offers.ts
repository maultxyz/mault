import { guestRequestHeaders } from "@/features/trade-offers/lib/guest-identity";
import { publicGet } from "@/lib/api/client";
import { API_BASE } from "@/lib/constants/api";
import {
  PUBLIC_GAMES_QUERY_KEY,
  PUBLIC_TRADE_OFFERS_QUERY_KEY,
  TRADE_OFFER_SEARCH_MIN_LENGTH,
} from "@/lib/constants/trade-offers";
import type { TradeOfferLink } from "@/lib/interfaces/trade-offers";
import {
  type CardSetOption,
  type PublicGame,
  type PublicTradeOffer,
  type Result,
  CATALOG_SEARCH_GROUP_BY_NAME,
  CATALOG_SEARCH_GROUP_BY_PARAM,
  type TradeOfferCardNamePage,
  type TradeOfferCardPrintingsPage,
  type TradeOfferQuote,
  type TradeOfferQuoteRequest,
  type TradeOfferRequest,
} from "@magic-vault/shared";
import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";

function tradeOffersUrl(link: TradeOfferLink, path: string, params: Record<string, string> = {}) {
  const query = new URLSearchParams({ ...link.linkParams, ...params });
  return `${API_BASE}/api/public/${link.basePath}/trade-offers${path}?${query}`;
}

async function readResult<T>(response: Response): Promise<T> {
  const result: Result<T> = await response.json();
  if (!result.success || result.data === undefined) throw new Error(result.message);
  return result.data;
}

export const publicTradeOffersKeys = {
  root: (link: TradeOfferLink) => [PUBLIC_TRADE_OFFERS_QUERY_KEY, link.basePath, link.draftKey] as const,
  mine: (link: TradeOfferLink) => [...publicTradeOffersKeys.root(link), "mine"] as const,
  search: (link: TradeOfferLink, gameKey: string, query: string, setCode: string) =>
    [...publicTradeOffersKeys.root(link), "search", gameKey, query, setCode] as const,
  printings: (link: TradeOfferLink, gameKey: string, cardName: string) =>
    [...publicTradeOffersKeys.root(link), "printings", gameKey, cardName] as const,
  searchSets: (link: TradeOfferLink, gameKey: string, query: string) =>
    [...publicTradeOffersKeys.root(link), "search-sets", gameKey, query] as const,
  quote: (link: TradeOfferLink, request: TradeOfferQuoteRequest) =>
    [...publicTradeOffersKeys.root(link), "quote", request] as const,
};

export const tradeOfferQuoteQueryOptions = (
  link: TradeOfferLink,
  request: TradeOfferQuoteRequest,
  showsPrices: boolean,
) =>
  queryOptions({
    queryKey: publicTradeOffersKeys.quote(link, request),
    queryFn: async () =>
      readResult<TradeOfferQuote>(
        await fetch(tradeOffersUrl(link, "/quote"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request),
        }),
      ),
    enabled: showsPrices && (request.wantedScanIds.length > 0 || request.offered.length > 0),
    placeholderData: keepPreviousData,
  });

export const guestTradeOffersQueryOptions = (link: TradeOfferLink, accountId: string | null) =>
  queryOptions({
    queryKey: [...publicTradeOffersKeys.mine(link), accountId],
    queryFn: async () =>
      readResult<PublicTradeOffer[]>(
        await fetch(tradeOffersUrl(link, ""), { headers: await guestRequestHeaders() }),
      ),
  });

export const tradeOfferCardNameSearchQueryOptions = (
  link: TradeOfferLink,
  gameKey: string,
  query: string,
  setCode: string,
) =>
  infiniteQueryOptions({
    queryKey: publicTradeOffersKeys.search(link, gameKey, query, setCode),
    queryFn: async ({ pageParam }) =>
      readResult<TradeOfferCardNamePage>(
        await fetch(
          tradeOffersUrl(link, "/card-search", {
            game: gameKey,
            q: query,
            offset: String(pageParam),
            [CATALOG_SEARCH_GROUP_BY_PARAM]: CATALOG_SEARCH_GROUP_BY_NAME,
            ...(setCode ? { set: setCode } : {}),
          }),
        ),
      ),
    initialPageParam: 0,
    getNextPageParam: (page) => page.nextOffset ?? undefined,
    enabled: !!gameKey && query.length >= TRADE_OFFER_SEARCH_MIN_LENGTH,
    placeholderData: keepPreviousData,
  });

export const tradeOfferCardPrintingsQueryOptions = (link: TradeOfferLink, gameKey: string, cardName: string) =>
  infiniteQueryOptions({
    queryKey: publicTradeOffersKeys.printings(link, gameKey, cardName),
    queryFn: async ({ pageParam }) =>
      readResult<TradeOfferCardPrintingsPage>(
        await fetch(
          tradeOffersUrl(link, "/card-printings", { game: gameKey, name: cardName, offset: String(pageParam) }),
        ),
      ),
    initialPageParam: 0,
    getNextPageParam: (page) => page.nextOffset ?? undefined,
    enabled: !!gameKey && cardName.length > 0,
  });

export const tradeOfferCardSearchSetsQueryOptions = (
  link: TradeOfferLink,
  gameKey: string,
  query: string,
) =>
  queryOptions({
    queryKey: publicTradeOffersKeys.searchSets(link, gameKey, query),
    queryFn: async () =>
      readResult<CardSetOption[]>(await fetch(tradeOffersUrl(link, "/card-search/sets", { game: gameKey, q: query }))),
    enabled: !!gameKey && query.length >= TRADE_OFFER_SEARCH_MIN_LENGTH,
    placeholderData: keepPreviousData,
  });

export async function submitTradeOffer(
  link: TradeOfferLink,
  request: TradeOfferRequest,
): Promise<{ guid: string }> {
  return readResult<{ guid: string }>(
    await fetch(tradeOffersUrl(link, ""), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await guestRequestHeaders()) },
      body: JSON.stringify(request),
    }),
  );
}

export const publicGamesQueryOptions = queryOptions({
  queryKey: [PUBLIC_GAMES_QUERY_KEY],
  queryFn: () =>
    publicGet<Result<PublicGame[]>>("/api/public/games").then((result) => result.data ?? []),
  staleTime: Infinity,
});
