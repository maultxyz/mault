import { apiPost } from "@/lib/api/client";
import {
  OUTGOING_TRADE_OFFERS_QUERY_KEY,
  TRADE_OFFER_COUNTER_QUOTE_QUERY_KEY,
  TRADE_OFFERS_QUERY_KEY,
} from "@/lib/constants/trade-offers";
import type { SendTradeOfferCounterInput } from "@/lib/interfaces/trade-offers";
import {
  TRADE_OFFER_COUNTER_QUOTE_API_PATH,
  outgoingTradeOfferCounterAnswerPath,
  tradeOfferCounterPath,
  type CreatedTradeOfferCounter,
  type Result,
  type TradeOfferCounterAnswer,
  type TradeOfferCounterAnswerResult,
  type TradeOfferQuote,
  type TradeOfferQuoteRequest,
} from "@magic-vault/shared";
import { keepPreviousData, queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";

async function unwrapResult<T>(request: Promise<Result<T>>): Promise<T> {
  const result = await request;
  if (!result.success || result.data === undefined) throw new Error(result.message);
  return result.data;
}

export const tradeOfferCounterQuoteQueryOptions = (orgId: string | undefined, request: TradeOfferQuoteRequest) =>
  queryOptions({
    queryKey: [TRADE_OFFER_COUNTER_QUOTE_QUERY_KEY, orgId, request] as const,
    queryFn: () => unwrapResult(apiPost<Result<TradeOfferQuote>>(TRADE_OFFER_COUNTER_QUOTE_API_PATH, request)),
    enabled: !!orgId && (request.wantedScanIds.length > 0 || request.offered.length > 0),
    placeholderData: keepPreviousData,
  });

export function useSendTradeOfferCounter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ guid, request }: SendTradeOfferCounterInput) =>
      unwrapResult(apiPost<Result<CreatedTradeOfferCounter>>(tradeOfferCounterPath(guid), request)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] }),
  });
}

export function useAnswerTradeOfferCounter(guid: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answer: TradeOfferCounterAnswer) =>
      unwrapResult(
        apiPost<Result<TradeOfferCounterAnswerResult>>(outgoingTradeOfferCounterAnswerPath(guid, answer), {}),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [OUTGOING_TRADE_OFFERS_QUERY_KEY] }),
  });
}
