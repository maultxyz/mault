import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { describePricingRule, type PricingRule } from "@magic-vault/shared";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { gamesQueryOptions } from "@/features/games/api/games";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";

export function usePricingRuleDescription() {
  const { t } = useTranslation();
  const { format } = usePricing();
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const { data: collections } = useQuery(collectionsQueryOptions(useActiveOrgId()));
  return useCallback(
    (rule: PricingRule) =>
      describePricingRule(rule, {
        translate: (key, values) => t(`business.pricingRules.${key}`, values),
        formatPrice: format,
        gameName: (gameKey) => games.find((game) => game.key === gameKey)?.name ?? gameKey,
        collectionName: (guid) =>
          collections
            ? (collections.find((collection) => collection.guid === guid)?.name ??
              t("business.pricingRules.deletedCollection"))
            : "…",
      }),
    [t, format, games, collections],
  );
}
