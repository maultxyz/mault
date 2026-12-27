import { Button } from "@/components/ui/button";
import { usePriceSource } from "@/hooks/use-price-source";
import { publicCardPrice } from "@/features/public-cards/lib/public-card-price";
import type { PublicSelectionBarProps } from "@/lib/interfaces/public-cards";
import { IconChevronRight } from "@tabler/icons-react";

export function PublicSelectionBar({
  icon: SelectionIcon,
  label,
  cards,
  showsPrices,
  onOpen,
}: PublicSelectionBarProps) {
  const { priceOf, format } = usePriceSource();
  if (cards.length === 0) return null;
  const prices = cards.map((entry) => publicCardPrice(entry, priceOf));
  const pricedCards = prices.filter((price) => price != null);
  const total =
    showsPrices && pricedCards.length === cards.length
      ? pricedCards.reduce((sum, price) => sum + price, 0)
      : null;
  return (
    <div className="shrink-0 border-t bg-background px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
      <Button size="lg" className="w-full justify-start" onClick={onOpen}>
        <SelectionIcon />
        <span className="min-w-0 truncate">{label}</span>
        <span className="ml-auto flex items-center gap-1 tabular-nums">
          {total !== null && format(total)}
          <IconChevronRight />
        </span>
      </Button>
    </div>
  );
}
