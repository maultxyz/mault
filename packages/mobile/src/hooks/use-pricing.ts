import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  cardPriceAtScanFor,
  cardPriceFor,
  DEFAULT_ORG_PRICING,
  formatCompactPriceInCurrency,
  formatPrice,
  PRICE_SOURCE_FIELDS,
  toConditionMultipliers,
  type CardCondition,
  type CardFinish,
  type PlayingCard,
} from "@magic-vault/shared";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { useActiveOrgId } from "@/hooks/use-org";
import type { PriceFormatter } from "@/lib/interfaces/pricing";

export function usePricing(): PriceFormatter {
  const { data } = useQuery(orgSettingsQueryOptions(useActiveOrgId()));
  return useMemo(() => {
    const source = data?.priceSource ?? DEFAULT_ORG_PRICING.source;
    const multipliers = toConditionMultipliers(data?.conditionMultipliers);
    return {
      source,
      priceOf: (
        card: PlayingCard,
        finish?: boolean | CardFinish,
        condition?: CardCondition | null,
      ) => cardPriceFor(card, finish, source, condition, multipliers),
      priceAtScanOf: (
        card: PlayingCard,
        finish?: boolean | CardFinish,
        condition?: CardCondition | null,
      ) => cardPriceAtScanFor(card, finish, source, condition, multipliers),
      format: (value: number) => formatPrice(value, source),
      formatCompact: (value: number) => formatCompactPriceInCurrency(value, PRICE_SOURCE_FIELDS[source].currency),
    };
  }, [data?.priceSource, data?.conditionMultipliers]);
}
