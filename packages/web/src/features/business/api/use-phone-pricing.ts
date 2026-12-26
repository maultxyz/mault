import { useBusinessAccess } from "@/features/business/api/use-business";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { PhonePricingAccess } from "@/lib/interfaces/business";

export function usePhonePricing(): PhonePricingAccess {
  const isMobile = useIsMobile();
  const { access } = useBusinessAccess();
  const isPhonePricingEnabled = useFeatureFlag("mobilePricing");
  const isPipelineEnabled = useFeatureFlag("pricingPipeline");
  const areApprovalsEnabled = useFeatureFlag("priceChangeApprovals");
  const isMarketplacePricingEnabled = useFeatureFlag("marketplacePricing");
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const isEnabled =
    isMobile && isPhonePricingEnabled && !!access && !access.isLocked && access.canManageSettings;
  return {
    isEnabled,
    canTestCards: isEnabled && isPipelineEnabled,
    canHoldPrices: isEnabled && areApprovalsEnabled,
    canReviewPrices: isEnabled && isPipelineEnabled && areApprovalsEnabled,
    canPriceMarketplaces: isEnabled && isMarketplacePricingEnabled && canListOnMarketplaces,
  };
}
