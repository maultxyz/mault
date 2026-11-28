import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { describePricingRule, type PricingRule } from "@magic-vault/shared";
import { gamesQueryOptions } from "@/features/games/api/games";
import { usePricing } from "@/hooks/use-pricing";

export function usePricingRuleDescription() {
  const { t } = useTranslation();
  const { format } = usePricing();
  const { data: games = [] } = useQuery(gamesQueryOptions);
  return useCallback(
    (rule: PricingRule) =>
      describePricingRule(rule, {
        translate: (key, values) => t(`business.pricingRules.${key}`, values),
        formatPrice: format,
        gameName: (gameKey) => games.find((game) => game.key === gameKey)?.name ?? gameKey,
      }),
    [t, format, games],
  );
}
