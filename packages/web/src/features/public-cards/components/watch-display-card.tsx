import { CardImage } from "@/components/card-image";
import { RarityBadge } from "@/components/rarity-badge";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { usePublicCardPrice } from "@/features/public-cards/api/use-public-card-price";
import { FOIL_FRAME_CLASS } from "@/lib/constants/ui";
import type { WatchDisplayCardProps } from "@/lib/interfaces/public-cards";
import { RarityGameKeyContext } from "@/lib/rarity-game-key-context";
import { cn } from "@/lib/utils";
import { DEFAULT_CARD_LANGUAGE, scanLanguage } from "@magic-vault/shared";

export function WatchDisplayCard({ entry, showsPrices }: WatchDisplayCardProps) {
  const { formattedPrice } = usePublicCardPrice(entry);
  const language = scanLanguage(entry);
  const showsLanguage = language !== (entry.card.lang || DEFAULT_CARD_LANGUAGE);

  return (
    <li className="flex min-h-0 min-w-0 flex-col gap-1.5 overflow-hidden animate-in fade-in duration-500 motion-reduce:animate-none">
      <div
        className={cn(
          "relative aspect-[5/7] w-full shrink-0 overflow-hidden rounded-lg",
          entry.isFoil && FOIL_FRAME_CLASS,
        )}
      >
        {entry.isFoil && (
          <FoilFinishBadge
            foilType={entry.foilType}
            className="absolute bottom-1 left-1 z-20 max-w-[calc(100%-0.5rem)] shadow-md"
          />
        )}
        <CardImage
          src={entry.card.image?.normal || entry.card.image?.small}
          placeholderSrc={entry.card.image?.small}
          alt=""
          className={cn(entry.isFoil && "rounded-md")}
        />
      </div>
      <div className="flex min-w-0 flex-col display-short:sr-only">
        <p className="truncate text-xs font-semibold">{entry.card.name}</p>
        <p className="flex min-w-0 items-center gap-1 text-xs text-foreground/70">
          <RarityGameKeyContext value={entry.gameKey ?? null}>
            <RarityBadge rarity={entry.card.rarity} decorative />
          </RarityGameKeyContext>
          <span className="truncate">
            {entry.card.set.toUpperCase()}
            {entry.card.collectorNumber && ` #${entry.card.collectorNumber}`}
          </span>
        </p>
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-foreground/70">
          <span className="truncate">
            {[entry.condition, showsLanguage && language.toUpperCase()].filter(Boolean).join(" · ")}
          </span>
          {showsPrices && formattedPrice && (
            <span className="ml-auto shrink-0 font-semibold text-foreground tabular-nums">
              {formattedPrice}
            </span>
          )}
        </p>
      </div>
    </li>
  );
}
