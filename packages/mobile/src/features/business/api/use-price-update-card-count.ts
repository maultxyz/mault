import { usePriceUpdatesQuery } from "@/features/business/api/use-price-updates-query";

export function usePriceUpdateCardCount(): number {
  const { isAvailable, data } = usePriceUpdatesQuery();
  return isAvailable ? (data?.totalUpdateCount ?? 0) : 0;
}
