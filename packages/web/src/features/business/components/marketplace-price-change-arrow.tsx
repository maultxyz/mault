import type { MarketplacePriceChangeArrowProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { IconArrowDownRight, IconArrowRight, IconArrowUpRight } from "@tabler/icons-react";
import { PRICE_CHANGE_TEXT_CLASS } from "@/lib/constants/business";

export function MarketplacePriceChangeArrow({ direction }: MarketplacePriceChangeArrowProps) {
  const Icon = direction === "up" ? IconArrowUpRight : direction === "down" ? IconArrowDownRight : IconArrowRight;
  return <Icon aria-hidden className={cn("size-3.5", PRICE_CHANGE_TEXT_CLASS[direction])} />;
}
