import {
  useMarketplaceListingsEnabled,
  useMarketplacePriceUpdatesEnabled,
} from "@/features/business/api/use-marketplace-listings-enabled";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { usePriceChangeHistoryEnabled } from "@/features/business/api/use-price-change-history-enabled";
import { usePriceWarningsEnabled } from "@/features/business/api/use-price-warnings";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { PRICING_WORKSPACE_VIEWS } from "@/lib/constants/business";
import type { PricingWorkspaceView } from "@/lib/interfaces/business";

export function usePricingWorkspaceViews(): PricingWorkspaceView[] {
  const arePriceApprovalsEnabled = useFeatureFlag("priceChangeApprovals");
  const isMarketplacePricingEnabled = useFeatureFlag("marketplacePricing");
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const canSendPrices = useMarketplacePriceUpdatesEnabled();
  const { access } = useBusinessAccess();
  const isEnabledByView: Partial<Record<PricingWorkspaceView, boolean>> = {
    review: usePriceWarningsEnabled(),
    updates: canSendPrices && (!access || access.canManageListings),
    held: arePriceApprovalsEnabled,
    atLimit: arePriceApprovalsEnabled,
    noPrice: arePriceApprovalsEnabled,
    marketplaces: isMarketplacePricingEnabled && canListOnMarketplaces,
    history: usePriceChangeHistoryEnabled(),
  };
  return PRICING_WORKSPACE_VIEWS.filter((view) => isEnabledByView[view] ?? true);
}
