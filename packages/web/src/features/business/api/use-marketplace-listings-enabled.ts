import { useBilling } from "@/features/billing/api/use-billing";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  cardTagsFor,
  exportMarketplaceChoices,
  releasedMarketplaces,
  type CardTag,
  type Marketplace,
} from "@magic-vault/shared";

export function useMarketplacePriceUpdatesEnabled(): boolean {
  const isFlagOn = useFeatureFlag("marketplacePriceUpdates");
  return useMarketplaceListingsEnabled() && isFlagOn;
}

export function useMarketplaceListingsEnabled(): boolean {
  const hasBusinessTools = useHasBusinessTools();
  const isFlagOn = useFeatureFlag("marketplaceListings");
  return hasBusinessTools && isFlagOn;
}

export function useAvailableCardTags(): readonly CardTag[] {
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const { billing } = useBilling();
  return cardTagsFor(canListOnMarketplaces, billing?.featureFlags);
}

export function useExportMarketplaces(): Marketplace[] {
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const { billing } = useBilling();
  return exportMarketplaceChoices({}, canListOnMarketplaces, billing?.featureFlags);
}

export function useReleasedMarketplaces(): Marketplace[] {
  const { billing } = useBilling();
  return releasedMarketplaces(billing?.featureFlags);
}
