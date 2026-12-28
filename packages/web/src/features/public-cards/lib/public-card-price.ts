import type { PriceFormatter } from "@/lib/interfaces/pricing";
import type { PublicCard } from "@magic-vault/shared";

export function publicCardPrice(
  entry: PublicCard,
  priceOf: PriceFormatter["priceOf"],
): number | null {
  if (entry.sellPrice !== undefined) return entry.sellPrice;
  return (
    priceOf(
      entry.card,
      { isFoil: entry.isFoil, foilType: entry.foilType ?? undefined, stamp: entry.stamp },
      entry.condition,
    ) ?? null
  );
}
