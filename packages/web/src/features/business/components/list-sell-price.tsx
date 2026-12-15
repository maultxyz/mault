import { MissingPrice } from "@/components/missing-price";
import { Skeleton } from "@/components/ui/skeleton";
import { usePriceSource } from "@/hooks/use-price-source";
import type { ListSellPriceProps } from "@/lib/interfaces/business";

export function ListSellPrice({ sellPrice }: ListSellPriceProps) {
  const { format } = usePriceSource();
  if (sellPrice === undefined) return <Skeleton className="ml-auto h-3 w-10" />;
  if (sellPrice === null) return <MissingPrice />;
  return <>{format(sellPrice)}</>;
}
