import { canCreateTradeOfferCounters } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useTradeOfferCountersEnabled(): boolean {
  const featureFlags = useQuery(billingQueryOptions(useActiveOrgId())).data?.featureFlags;
  return canCreateTradeOfferCounters({
    tradeCounterOffers: featureFlags?.tradeCounterOffers === true,
    mobileShopTools: featureFlags?.mobileShopTools === true,
    isPhone: true,
  });
}
