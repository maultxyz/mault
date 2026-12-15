import { cardSellPricesQueryOptions } from "@/features/business/api/business";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { ListSellPrices } from "@/lib/interfaces/business";
import { useQuery } from "@tanstack/react-query";

export function useListSellPrices(scanIds: string[]): ListSellPrices {
  const hasBusinessTools = useHasBusinessTools();
  const isFlagOn = useFeatureFlag("listSellPrices");
  const { activeOrg } = useOrg();
  const showsSellPrices = hasBusinessTools && isFlagOn;
  const queryOptions = cardSellPricesQueryOptions(activeOrg?.id, scanIds);
  const { data, isPlaceholderData } = useQuery({ ...queryOptions, enabled: showsSellPrices && queryOptions.enabled });
  return {
    showsSellPrices,
    sellPriceOf: (scanId) => {
      if (!data) return undefined;
      return isPlaceholderData ? data[scanId] : (data[scanId] ?? null);
    },
  };
}
