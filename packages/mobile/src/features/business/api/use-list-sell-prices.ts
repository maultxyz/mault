import { useQueries, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useCallback } from "react";
import type { CardSellPrices } from "@magic-vault/shared";
import { cardSellPricesQueryOptions } from "@/features/business/api/card-pricing";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import type { ListSellPrices } from "@/lib/interfaces/business";

function mergedSellPrices(results: UseQueryResult<CardSellPrices["sellPrices"]>[]): CardSellPrices["sellPrices"] {
  return Object.assign({}, ...results.map((result) => result.data ?? {}));
}

export function useListSellPrices(scanIdPages: string[][], isListVisible: boolean): ListSellPrices {
  const orgId = useActiveOrgId();
  const hasBusinessTools = useHasBusinessTools();
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const flags = billing?.featureFlags;
  const showsSellPrices =
    isListVisible && hasBusinessTools && flags?.mobilePricing === true && flags.listSellPrices === true;
  const sellPrices = useQueries({
    queries: showsSellPrices ? scanIdPages.map((scanIds) => cardSellPricesQueryOptions(orgId, scanIds)) : [],
    combine: mergedSellPrices,
  });
  const sellPriceOf = useCallback((scanId: string) => sellPrices[scanId], [sellPrices]);
  return { sellPriceOf };
}
