import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";

export function usePriceChangeHistoryEnabled(): boolean {
  const isMobile = useIsMobile();
  const isPriceChangeHistoryEnabled = useFeatureFlag("priceChangeHistory");
  const isAutoRepriceAlertsEnabled = useFeatureFlag("autoRepriceAlerts");
  return isPriceChangeHistoryEnabled && (!isMobile || isAutoRepriceAlertsEnabled);
}
