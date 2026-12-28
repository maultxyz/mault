import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { pricedCollectionOptions } from "@magic-vault/shared";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { NO_PRICED_COLLECTIONS } from "@/lib/constants/business";

export function usePricedCollectionOptions(gameKey = "", selectedGuids = NO_PRICED_COLLECTIONS) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const { data: collections } = useQuery(collectionsQueryOptions(orgId));
  const options = useMemo(
    () =>
      collections
        ? pricedCollectionOptions(collections, gameKey, selectedGuids).map(({ guid, name }) => ({
            value: guid,
            label: name ?? t("business.pricingRules.deletedCollection"),
          }))
        : [],
    [collections, gameKey, selectedGuids, t],
  );
  return { isEnabled: billing?.featureFlags?.pricingByCollection === true, options };
}
