import {
  TRADE_OFFER_COUNTER_QUOTE_API_PATH,
  tradeOfferCounterPath,
  type CreatedTradeOfferCounter,
  type Result,
  type TradeOfferCounterRequest,
  type TradeOfferQuote,
  type TradeOfferQuoteRequest,
} from "@magic-vault/shared";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { apiPost, unwrap } from "@/lib/api/client";
import { TRADE_OFFER_COUNTER_QUOTE_QUERY_KEY } from "@/lib/constants/trade-offers";

export const tradeOfferCounterQuoteQueryOptions = (orgId: string | null, request: TradeOfferQuoteRequest) =>
  queryOptions({
    queryKey: [TRADE_OFFER_COUNTER_QUOTE_QUERY_KEY, orgId, request] as const,
    queryFn: () => unwrap(apiPost<Result<TradeOfferQuote>>(TRADE_OFFER_COUNTER_QUOTE_API_PATH, request)),
    enabled: !!orgId && (request.wantedScanIds.length > 0 || request.offered.length > 0),
    placeholderData: keepPreviousData,
  });

export function sendTradeOfferCounter(guid: string, request: TradeOfferCounterRequest): Promise<CreatedTradeOfferCounter> {
  return unwrap(apiPost<Result<CreatedTradeOfferCounter>>(tradeOfferCounterPath(guid), request));
}
