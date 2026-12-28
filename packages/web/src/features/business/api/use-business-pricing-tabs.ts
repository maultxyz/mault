import { usePriceChangeHistoryEnabled } from "@/features/business/api/use-price-change-history-enabled";
import { useMarketplacePriceUpdatesEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { usePriceWarningsEnabled } from "@/features/business/api/use-price-warnings";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BUSINESS_PRICING_CHANGES_TAB,
  BUSINESS_PRICING_TABS,
  BUSINESS_PRICING_UPDATES_TAB,
} from "@/lib/constants/business";
import type { BusinessPricingTab } from "@/lib/interfaces/business";

export function useBusinessPricingTabs(): BusinessPricingTab[] {
  const isMobile = useIsMobile();
  const isPriceChangeHistoryEnabled = usePriceChangeHistoryEnabled();
  const isPriceWarningsEnabled = usePriceWarningsEnabled();
  const isPriceUpdatesEnabled = useMarketplacePriceUpdatesEnabled();
  return BUSINESS_PRICING_TABS.filter((tab) => {
    if (tab === BUSINESS_PRICING_CHANGES_TAB) {
      return isPriceChangeHistoryEnabled || (isPriceWarningsEnabled && !isMobile);
    }
    if (tab === BUSINESS_PRICING_UPDATES_TAB) return isPriceUpdatesEnabled && !isMobile;
    return true;
  });
}
