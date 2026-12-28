import { useQuery } from "@tanstack/react-query";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useBinEmptyIntoCollection(gameGuid: string | undefined) {
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  const isEnabled = billing.data?.featureFlags?.binEmptyIntoCollection === true && !!gameGuid;
  const collections = useQuery({ ...collectionsQueryOptions(orgId), enabled: !!orgId && isEnabled });
  return {
    isEnabled,
    collections: (collections.data ?? []).filter(
      (collection) => !collection.sortsByGame && collection.game?.guid === gameGuid,
    ),
  };
}
