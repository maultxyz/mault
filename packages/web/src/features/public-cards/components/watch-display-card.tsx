import { CardImage } from "@/components/card-image";
import { usePublicCardPrice } from "@/features/public-cards/api/use-public-card-price";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { FOIL_FRAME_CLASS } from "@/lib/constants/ui";
import type { WatchDisplayCardProps } from "@/lib/interfaces/public-cards";
import { cn } from "@/lib/utils";

export function WatchDisplayCard({ entry, showsPrices }: WatchDisplayCardProps) {
  const { formattedPrice } = usePublicCardPrice(entry);

  return (
    <li className="flex min-h-0 min-w-0 flex-col gap-1.5 animate-in fade-in slide-in-from-top-4 duration-500 motion-reduce:animate-none">
      <div className="flex min-h-0 flex-1 justify-center">
        <div
          className={cn(
            "relative aspect-[2.5/3.5] w-full max-w-full overflow-hidden rounded-lg md:h-full md:w-auto",
            entry.isFoil && FOIL_FRAME_CLASS,
          )}
        >
          {entry.isFoil && (
            <FoilFinishBadge
              foilType={entry.foilType}
              className="absolute top-1.5 left-1.5 z-20 max-w-[calc(100%-0.75rem)] shadow-md 2xl:h-6 2xl:text-xs"
            />
          )}
          <CardImage
            src={entry.card.image?.normal || entry.card.image?.small}
            placeholderSrc={entry.card.image?.small}
            alt={entry.card.name}
            className={cn(entry.isFoil && "rounded-md")}
          />
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-0.5">
        <p className="truncate text-sm font-semibold 2xl:text-lg">
          {entry.card.name}
        </p>
        <p className="flex items-center justify-between gap-2 text-xs text-foreground/70 2xl:text-base">
          <span className="truncate">
            {entry.card.set.toUpperCase()}
            {entry.card.collectorNumber && ` #${entry.card.collectorNumber}`}
          </span>
          {showsPrices && formattedPrice && (
            <span className="shrink-0 font-semibold text-foreground tabular-nums">
              {formattedPrice}
            </span>
          )}
        </p>
      </div>
    </li>
  );
}
