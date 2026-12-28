import { useQuery } from "@tanstack/react-query";
import { cardTagsFor, exportMarketplaceChoices, releasedMarketplaces, type CardTag, type Marketplace } from "@magic-vault/shared";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useMarketplaceListingsEnabled(): boolean {
  const hasBusinessTools = useHasBusinessTools();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return hasBusinessTools && billing.data?.featureFlags?.marketplaceListings === true;
}

export function useAvailableCardTags(): readonly CardTag[] {
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return cardTagsFor(canListOnMarketplaces, billing.data?.featureFlags);
}

export function useReleasedMarketplaces(): Marketplace[] {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return releasedMarketplaces(billing.data?.featureFlags);
}

export function useIsManapoolReleased(): boolean {
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return canListOnMarketplaces && billing.data?.featureFlags?.manapoolSync === true;
}

export function useMarketplacePriceUpdatesEnabled(): boolean {
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return canListOnMarketplaces && billing.data?.featureFlags?.marketplacePriceUpdates === true;
}

export function useExportMarketplaces(): Marketplace[] {
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return exportMarketplaceChoices({}, canListOnMarketplaces, billing.data?.featureFlags);
}
