import { queryOptions } from "@tanstack/react-query";
import type { CardPricesUpdateResult, CardPricing, CardSellPriceRequest, CardSellPrices, Result } from "@magic-vault/shared";
import { apiGet, apiPost, apiPut, unwrap } from "@/lib/api/client";
import { BUSINESS_CARD_PRICING_QUERY_KEY, CARD_SELL_PRICES_QUERY_KEY } from "@/lib/constants/business";
import { QUERY_STALE_MS } from "@/lib/constants/query";

export const cardPricingQueryOptions = (orgId: string | null | undefined, scanId: string, enabled: boolean) =>
  queryOptions({
    queryKey: [...BUSINESS_CARD_PRICING_QUERY_KEY, orgId, scanId] as const,
    queryFn: () => unwrap(apiGet<Result<CardPricing>>(`/api/business/cards/${scanId}/pricing`)),
    enabled: enabled && !!orgId && !!scanId,
    staleTime: QUERY_STALE_MS,
  });

export const cardSellPricesQueryOptions = (orgId: string | null, scanIds: string[]) =>
  queryOptions({
    queryKey: [...CARD_SELL_PRICES_QUERY_KEY, orgId, scanIds] as const,
    queryFn: async () => {
      const { sellPrices } = await unwrap(
        apiPost<Result<CardSellPrices>>("/api/business/cards/sell-prices", { scanIds }),
      );
      return sellPrices;
    },
    enabled: !!orgId && scanIds.length > 0,
    staleTime: QUERY_STALE_MS,
  });

export function setCardSellPrice(request: CardSellPriceRequest): Promise<CardPricesUpdateResult> {
  return unwrap(apiPut<Result<CardPricesUpdateResult>>("/api/business/cards/sell-price", request));
}
