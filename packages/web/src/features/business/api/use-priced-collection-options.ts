import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { NO_PRICED_COLLECTIONS } from "@/lib/constants/business";
import { pricedCollectionOptions } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function usePricedCollectionOptions(gameKey = "", selectedGuids = NO_PRICED_COLLECTIONS) {
  const { t } = useTranslation("business");
  const isEnabled = useFeatureFlag("pricingByCollection");
  const { data: collections } = useQuery({ ...collectionsQueryOptions, enabled: isEnabled });
  const options = useMemo(
    () =>
      collections
        ? pricedCollectionOptions(collections, gameKey, selectedGuids).map(({ guid, name }) => ({
            guid,
            name: name ?? t("pricingRules.deletedCollection"),
          }))
        : [],
    [collections, gameKey, selectedGuids, t],
  );
  return { isEnabled, options };
}
