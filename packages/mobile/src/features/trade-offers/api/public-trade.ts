import {
  PRICE_SOURCE_FIELDS,
  SHARE_LINK_GUEST_KEY_HEADER,
  type MonitorLinkInfo,
  type PublicCardBrowseInfo,
  type PublicCardFacets,
  type PublicCardPage,
  type Result,
  type StorageShareLinkInfo,
  type TradeOfferQuote,
  type TradeOfferQuoteRequest,
  type TradeOfferRequest,
} from "@magic-vault/shared";
import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";
import { tradeGuestKey } from "@/features/trade-offers/lib/guest-key";
import { TradeLinkUnavailableError } from "@/features/trade-offers/lib/link-errors";
import { getAccessToken } from "@/lib/auth/session";
import { API_BASE } from "@/lib/constants/config";
import {
  TRADE_LINK_BASE_PATHS,
  TRADE_LINK_CARDS_PAGE_SIZE,
  TRADE_LINK_CARDS_QUERY_KEY,
  TRADE_LINK_INFO_QUERY_KEY,
  TRADE_OFFER_QUOTE_QUERY_KEY,
} from "@/lib/constants/trade";
import type { TradeLinkCardsQueryOptions } from "@/lib/interfaces/share-links";
import type { TradeLinkInfo, TradeLinkRef } from "@/lib/interfaces/trade";
import { ApiResultError } from "@/lib/api/api-result-error";
import { API_RESULT_DEFAULT_MESSAGE } from "@/lib/constants/errors";
import { KNOWN_PRICE_SOURCES_HEADERS } from "@/lib/constants/known-price-sources";

function publicUrl(link: TradeLinkRef, path: string, params: Record<string, string> = {}): string {
  const query = new URLSearchParams({ token: link.token, ...params }).toString();
  return `${API_BASE}/api/public/${TRADE_LINK_BASE_PATHS[link.kind]}${path}?${query}`;
}

async function readResult<T>(response: Response): Promise<T> {
  const result = (await response.json()) as Result<T>;
  if (!result.success || result.data === undefined) throw new ApiResultError(result.message ?? API_RESULT_DEFAULT_MESSAGE);
  return result.data;
}

async function readLinkInfo<T>(response: Response): Promise<T> {
  const isRetryableStatus = response.status >= 500 || response.status === 429;
  const result = (await response.json().catch(() => null)) as Result<T> | null;
  if (isRetryableStatus || (!result && response.ok)) throw new Error("Request failed.");
  if (!result?.success || result.data === undefined) throw new TradeLinkUnavailableError();
  return result.data;
}

export const tradeLinkInfoQueryOptions = (link: TradeLinkRef) =>
  queryOptions({
    queryKey: [TRADE_LINK_INFO_QUERY_KEY, link.kind, link.guid, link.token] as const,
    queryFn: async (): Promise<TradeLinkInfo> => {
      if (link.kind === "collection") {
        const info = await readLinkInfo<MonitorLinkInfo>(await fetch(publicUrl(link, ""), { headers: KNOWN_PRICE_SOURCES_HEADERS }));
        return {
          name: info.collectionName,
          purpose: info.purpose,
          cashCurrency: PRICE_SOURCE_FIELDS[info.priceSource].currency,
          priceSource: info.priceSource,
          showsPrices: info.showsPrices,
          requiresGuestContact: info.requiresGuestContact !== false,
        };
      }
      const info = await readLinkInfo<StorageShareLinkInfo>(await fetch(publicUrl(link, ""), { headers: KNOWN_PRICE_SOURCES_HEADERS }));
      return {
        name: info.locationName,
        purpose: info.purpose,
        cashCurrency: PRICE_SOURCE_FIELDS[info.priceSource].currency,
        priceSource: info.priceSource,
        showsPrices: info.showsPrices,
        requiresGuestContact: info.requiresGuestContact !== false,
      };
    },
    retry: false,
  });

export const tradeLinkGamesQueryOptions = (link: TradeLinkRef) =>
  queryOptions({
    queryKey: [TRADE_LINK_CARDS_QUERY_KEY, link.kind, link.guid, link.token, "games"] as const,
    queryFn: async () => (await readResult<PublicCardBrowseInfo>(await fetch(publicUrl(link, "/browse"), { headers: KNOWN_PRICE_SOURCES_HEADERS }))).games,
  });

export const tradeLinkFacetsQueryOptions = (link: TradeLinkRef, gameKey: string | null = null) =>
  queryOptions({
    queryKey: [TRADE_LINK_CARDS_QUERY_KEY, link.kind, link.guid, link.token, "facets", gameKey] as const,
    queryFn: async () => readResult<PublicCardFacets>(await fetch(publicUrl(link, "/browse/facets", gameKey ? { game: gameKey } : {}))),
  });

export const tradeLinkCardsQueryOptions = (
  link: TradeLinkRef,
  search: string,
  { sort, filters, gameKey }: TradeLinkCardsQueryOptions = {},
) =>
  infiniteQueryOptions({
    queryKey: [TRADE_LINK_CARDS_QUERY_KEY, link.kind, link.guid, link.token, search, sort ?? null, filters ?? null, gameKey ?? null] as const,
    queryFn: async ({ pageParam }) =>
      readResult<PublicCardPage>(
        await fetch(
          publicUrl(link, "/browse/cards", {
            page: String(pageParam),
            limit: String(TRADE_LINK_CARDS_PAGE_SIZE),
            ...(search ? { search } : {}),
            ...(gameKey ? { game: gameKey } : {}),
            ...(sort ? { sort } : {}),
            ...(filters ? { filters: JSON.stringify(filters) } : {}),
          }),
        ),
      ),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
  });

export const tradeOfferQuoteQueryOptions = (
  link: TradeLinkRef,
  request: TradeOfferQuoteRequest,
  showsPrices: boolean,
) =>
  queryOptions({
    queryKey: [TRADE_OFFER_QUOTE_QUERY_KEY, link.kind, link.guid, link.token, request] as const,
    queryFn: async () =>
      readResult<TradeOfferQuote>(
        await fetch(publicUrl(link, "/trade-offers/quote"), {
          method: "POST",
          headers: { ...KNOWN_PRICE_SOURCES_HEADERS, "Content-Type": "application/json" },
          body: JSON.stringify(request),
        }),
      ),
    enabled: showsPrices && (request.wantedScanIds.length > 0 || request.offered.length > 0),
    placeholderData: keepPreviousData,
  });

export async function submitTradeOffer(link: TradeLinkRef, request: TradeOfferRequest): Promise<void> {
  const accessToken = await getAccessToken().catch(() => null);
  await readResult<{ guid: string }>(
    await fetch(publicUrl(link, "/trade-offers"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        [SHARE_LINK_GUEST_KEY_HEADER]: tradeGuestKey(),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(request),
    }),
  );
}
