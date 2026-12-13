import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { BUSINESS_PRICING_CHANGES_TAB, BUSINESS_PRICING_TABS } from "@/lib/constants/business";
import type { BusinessPricingTab } from "@/lib/interfaces/business";

export function useBusinessPricingTabs(): BusinessPricingTab[] {
  const isMobile = useIsMobile();
  const isPriceChangeHistoryEnabled = useFeatureFlag("priceChangeHistory");
  return BUSINESS_PRICING_TABS.filter(
    (tab) => tab !== BUSINESS_PRICING_CHANGES_TAB || (isPriceChangeHistoryEnabled && !isMobile),
  );
}
