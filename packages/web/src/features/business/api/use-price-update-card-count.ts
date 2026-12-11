import { businessSettingsQueryOptions, marketplacePriceUpdatesQueryOptions } from "@/features/business/api/business";
import { useMarketplacePriceUpdatesEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { useOrg } from "@/features/companies/api/use-organization";
import { useSecondaryRequestsEnabled } from "@/lib/initial-load-context";
import { useQuery } from "@tanstack/react-query";

export function usePriceUpdateCardCount(): number {
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const isPriceUpdatesEnabled = useMarketplacePriceUpdatesEnabled();
  const secondaryRequestsEnabled = useSecondaryRequestsEnabled();
  const loadsBusinessData = !!orgId && isPriceUpdatesEnabled && secondaryRequestsEnabled;
  const { data: business } = useQuery({
    ...businessSettingsQueryOptions(orgId),
    enabled: loadsBusinessData,
  });
  const { data } = useQuery(
    marketplacePriceUpdatesQueryOptions(orgId, loadsBusinessData && business?.access.canManageSettings === true),
  );
  return data?.totalUpdateCount ?? 0;
}
