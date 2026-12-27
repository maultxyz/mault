import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { gamesQueryOptions } from "@/features/games/api/games";
import { usePriceSource } from "@/hooks/use-price-source";
import { describePricingRule, type PricingRule } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export function usePricingRuleDescription() {
  const { t } = useTranslation("business");
  const { format } = usePriceSource();
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const { data: collections } = useQuery(collectionsQueryOptions);
  return useCallback(
    (rule: PricingRule) =>
      describePricingRule(rule, {
        translate: (key, values) => t(`pricingRules.${key}`, values),
        formatPrice: format,
        gameName: (gameKey) => games.find((game) => game.key === gameKey)?.name ?? gameKey,
        collectionName: (guid) =>
          collections
            ? (collections.find((collection) => collection.guid === guid)?.name ??
              t("pricingRules.deletedCollection"))
            : "…",
      }),
    [t, format, games, collections],
  );
}
