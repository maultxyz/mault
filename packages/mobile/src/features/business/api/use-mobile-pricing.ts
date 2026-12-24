import { useQuery } from "@tanstack/react-query";
import { setPricesTabsFor } from "@magic-vault/shared";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import type { MobilePricingAccess } from "@/lib/interfaces/business";

export function useMobilePricing(): MobilePricingAccess {
  const orgId = useActiveOrgId();
  const { data: access } = useQuery(businessAccessQueryOptions(orgId));
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const flags = billing?.featureFlags;
  const isFlagOn = flags?.mobilePricing === true;
  const isEnabled = isFlagOn && !!access && !access.isLocked && access.canManageSettings;
  const canTestCards = isEnabled && flags?.pricingPipeline === true;
  const canHoldPrices = isEnabled && flags?.priceChangeApprovals === true;
  return {
    isEnabled,
    canTestCards,
    canHoldPrices,
    canReviewPrices: canTestCards && canHoldPrices,
    canPriceMarketplaces: isEnabled && canListOnMarketplaces && flags?.marketplacePricing === true,
    setPricesTabs: isFlagOn ? setPricesTabsFor(access ?? null, true) : [],
  };
}
