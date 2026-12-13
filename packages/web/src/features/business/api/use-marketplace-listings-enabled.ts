import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";

export function useMarketplaceListingsEnabled(): boolean {
  const hasBusinessTools = useHasBusinessTools();
  const isFlagOn = useFeatureFlag("marketplaceListings");
  return hasBusinessTools && isFlagOn;
}
