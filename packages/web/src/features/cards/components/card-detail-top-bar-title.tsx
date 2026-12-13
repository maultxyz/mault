import { CardImage } from "@/components/card-image";
import { usePriceSource } from "@/hooks/use-price-source";
import { CARD_DETAIL_TOP_BAR_TITLE_CLASS } from "@/lib/constants/cards";
import type { CardDetailTopBarTitleProps } from "@/lib/interfaces/cards";
import { cardTileImageUrl, rarityLabel } from "@magic-vault/shared";

export function CardDetailTopBarTitle({ card, name, price }: CardDetailTopBarTitleProps) {
  const { format } = usePriceSource();
  const details = [
    card.set.toUpperCase(),
    card.collectorNumber ? `#${card.collectorNumber}` : null,
    card.rarity ? rarityLabel(card.rarity) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div aria-hidden className={CARD_DETAIL_TOP_BAR_TITLE_CLASS}>
      <span className="relative block aspect-[5/7] w-6 shrink-0 overflow-hidden rounded-sm">
        <CardImage src={cardTileImageUrl(card.image)} alt="" className="absolute inset-0" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="truncate font-heading text-sm font-semibold text-foreground">{name}</span>
          {price != null && (
            <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{format(price)}</span>
          )}
        </span>
        <span className="block truncate text-xs text-foreground/70">{details}</span>
      </span>
    </div>
  );
}
