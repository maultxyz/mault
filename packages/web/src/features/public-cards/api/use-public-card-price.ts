import { publicCardPrice } from "@/features/public-cards/lib/public-card-price";
import { usePriceSource } from "@/hooks/use-price-source";
import type { PublicCard } from "@magic-vault/shared";

export function usePublicCardPrice(entry: PublicCard) {
  const { priceOf, format } = usePriceSource();
  const price = publicCardPrice(entry, priceOf);
  return { price, formattedPrice: price != null ? format(price) : null };
}
