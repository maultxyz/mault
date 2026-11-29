import type { PriceChangeDelta } from "@/lib/interfaces/business";

export function priceChangeDelta(
  previousPrice: number | null,
  nextPrice: number | null,
): PriceChangeDelta | null {
  if (previousPrice == null || nextPrice == null) return null;
  const amount = Math.round((nextPrice - previousPrice) * 100) / 100;
  return {
    amount,
    ratio: previousPrice > 0 ? amount / previousPrice : null,
  };
}
