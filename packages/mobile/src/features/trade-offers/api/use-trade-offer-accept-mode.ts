import { tradeOfferAcceptMode, type TradeOfferAcceptMode } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useTradeOfferAcceptMode(): TradeOfferAcceptMode {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return tradeOfferAcceptMode({
    tradePicksEnabled: billing.data?.featureFlags?.tradePicks === true,
    hasBusinessTools: billing.data?.businessTools === true,
  });
}
