import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useMarketplacePriceUpdatesEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import {
  BUSINESS_PRICING_CHANGES_TAB,
  BUSINESS_PRICING_TABS,
  BUSINESS_PRICING_UPDATES_TAB,
} from "@/lib/constants/business";
import type { BusinessPricingTab } from "@/lib/interfaces/business";

export function useBusinessPricingTabs(): BusinessPricingTab[] {
  const isMobile = useIsMobile();
  const isPriceChangeHistoryEnabled = useFeatureFlag("priceChangeHistory");
  const isAutoRepriceAlertsEnabled = useFeatureFlag("autoRepriceAlerts");
  const isPriceUpdatesEnabled = useMarketplacePriceUpdatesEnabled();
  return BUSINESS_PRICING_TABS.filter((tab) => {
    if (tab === BUSINESS_PRICING_CHANGES_TAB) {
      return isPriceChangeHistoryEnabled && (!isMobile || isAutoRepriceAlertsEnabled);
    }
    if (tab === BUSINESS_PRICING_UPDATES_TAB) return isPriceUpdatesEnabled;
    return true;
  });
}
