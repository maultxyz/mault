import { useQuery } from "@tanstack/react-query";
import { marketplacePriceUpdatesQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useMarketplacePriceUpdatesEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { useActiveOrgId } from "@/hooks/use-org";
import type { PriceUpdatesQueryState } from "@/lib/interfaces/business";

export function usePriceUpdatesQuery(): PriceUpdatesQueryState {
  const orgId = useActiveOrgId();
  const isPriceUpdatesEnabled = useMarketplacePriceUpdatesEnabled();
  const { data: access } = useQuery(businessAccessQueryOptions(orgId));
  const isAvailable = isPriceUpdatesEnabled && !!access && !access.isLocked && access.canManageSettings;
  const { data } = useQuery(marketplacePriceUpdatesQueryOptions(orgId, isAvailable));
  return { isAvailable, data };
}
