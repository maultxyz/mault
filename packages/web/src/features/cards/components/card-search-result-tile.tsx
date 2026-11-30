import { CardImage } from "@/components/card-image";
import { Badge } from "@/components/ui/badge";
import { usePriceSource } from "@/hooks/use-price-source";
import { CardTileCaption } from "@/features/cards/components/card-tile-caption";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import type { CardSearchResultTileProps } from "@/lib/interfaces/cards";
import { cn, matchPercent as getMatchPercent } from "@/lib/utils";
import { cardFinishPricesFor, savedCardFinish } from "@magic-vault/shared";

export function CardSearchResultTile({
  card,
  disabled = false,
  isSelected = false,
  className,
  onClick,
  onKeyDown,
}: CardSearchResultTileProps) {
  const { source } = usePriceSource();
  const finish = savedCardFinish(card);
  const prices = cardFinishPricesFor(card, source);
  const matchPercent =
    "distance" in card && card.distance != null ? getMatchPercent(card) : null;
  const content = (
    <>
      <div className="relative aspect-[2.5/3.5] w-full overflow-hidden rounded-lg">
        {card.image?.small ? (
          <CardImage
            src={card.image.normal || card.image.small}
            placeholderSrc={card.image.small}
            alt={card.name}
          />
        ) : (
          <div className="h-full w-full bg-background" />
        )}
        {finish.isFoil && (
          <FoilFinishBadge
            foilType={finish.foilType}
            className="absolute top-1 left-1 z-10"
          />
        )}
      </div>
      <CardTileCaption
        card={card}
        price={prices.regular}
        foilPrice={prices.foil ?? undefined}
        nameAddon={
          matchPercent != null && (
            <Badge
              variant={matchPercent >= 80 ? "default" : "destructive"}
              className="shrink-0 tabular-nums"
            >
              {matchPercent.toFixed(2)}%
            </Badge>
          )
        }
      />
    </>
  );
  const tileClassName =
    "flex min-w-0 flex-col rounded-lg bg-foreground/6 p-1.5 text-left";
  if (!onClick) {
    return <div className={cn(tileClassName, className)}>{content}</div>;
  }
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      onKeyDown={onKeyDown}
      aria-pressed={isSelected}
      className={cn(
        tileClassName,
        "cursor-pointer transition-[box-shadow,transform] outline-none hover:ring-2 hover:ring-primary/50 focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
        isSelected && "ring-2 ring-primary ring-offset-1 hover:ring-primary",
        className,
      )}
    >
      {content}
    </button>
  );
}
