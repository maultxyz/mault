import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { useActiveOrgId } from "@/hooks/use-org";
import type { PriceFormatter } from "@/lib/interfaces/pricing";
import { priceFormatterFor } from "@/lib/pricing";

export function usePricing(): PriceFormatter {
  const { data } = useQuery(orgSettingsQueryOptions(useActiveOrgId()));
  return useMemo(
    () => priceFormatterFor(data?.priceSource, data?.conditionMultipliers),
    [data?.priceSource, data?.conditionMultipliers],
  );
}
