import { CardImage } from "@/components/card-image";
import { Badge } from "@/components/ui/badge";
import { usePriceSource } from "@/hooks/use-price-source";
import { useShowsMatchConfidence } from "@/features/cards/api/use-shows-match-confidence";
import { CardTileCaption } from "@/features/cards/components/card-tile-caption";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { FOIL_FRAME_CLASS } from "@/lib/constants/ui";
import type { CardSearchResultTileProps } from "@/lib/interfaces/cards";
import { cn, matchPercent as getMatchPercent } from "@/lib/utils";
import { formatMatchPercent, isConfidentMatchPercent } from "@/lib/match-percent";
import { cardFinishPricesFor, cardTileImageUrl, savedCardFinish } from "@magic-vault/shared";

export function CardSearchResultTile({
  card,
  condition,
  disabled = false,
  isSelected = false,
  selectedLabel,
  isCompact = false,
  className,
  onClick,
  onKeyDown,
}: CardSearchResultTileProps) {
  const { source, conditionMultipliers } = usePriceSource();
  const showsMatchConfidence = useShowsMatchConfidence();
  const finish = savedCardFinish(card);
  const prices = cardFinishPricesFor(card, source, condition, conditionMultipliers);
  const matchPercent =
    showsMatchConfidence && "distance" in card && card.distance != null ? getMatchPercent(card) : null;
  const matchBadge = matchPercent != null && (
    <Badge
      variant={isConfidentMatchPercent(matchPercent) ? "outline" : "destructive"}
      className="shrink-0 tabular-nums"
    >
      {formatMatchPercent(matchPercent)}
    </Badge>
  );
  const selectedBadge = isSelected && selectedLabel && (
    <Badge
      className={cn(
        "shrink-0",
        !isCompact && "absolute right-1 bottom-1 z-10 shadow-popover",
      )}
    >
      {selectedLabel}
    </Badge>
  );
  const caption = (
    <CardTileCaption
      card={card}
      price={prices.regular}
      foilPrice={prices.foil ?? undefined}
      nameAddon={!isCompact && matchBadge}
      stacksPrices={isCompact}
    />
  );
  const content = (
    <>
      <div
        className={cn(
          "relative aspect-[2.5/3.5] overflow-hidden rounded-lg",
          isCompact ? "w-20 shrink-0 max-md:w-16" : "w-full",
          finish.isFoil && FOIL_FRAME_CLASS,
        )}
      >
        {card.image?.small ? (
          <CardImage
            src={cardTileImageUrl(card.image)}
            alt={card.name}
            className={cn(finish.isFoil && "rounded-md")}
          />
        ) : (
          <div className="h-full w-full bg-background" />
        )}
        {finish.isFoil && (
          <FoilFinishBadge
            foilType={finish.foilType}
            className="absolute top-1 left-1 z-10 max-w-[calc(100%-0.5rem)] shadow-md"
          />
        )}
        {!isCompact && selectedBadge}
      </div>
      {isCompact ? (
        <span className="flex min-w-0 flex-1 flex-col">
          {caption}
          {(matchBadge || selectedBadge) && (
            <span className="flex flex-wrap gap-1 px-1 pt-0.5">
              {matchBadge}
              {selectedBadge}
            </span>
          )}
        </span>
      ) : (
        caption
      )}
    </>
  );
  const tileClassName = cn(
    "flex min-w-0 rounded-lg bg-foreground/6 p-1.5 text-left",
    isCompact ? "flex-row items-start gap-1" : "flex-col",
  );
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
