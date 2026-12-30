import { CardImage } from "@/components/card-image";
import { RarityBadge } from "@/components/rarity-badge";
import { Badge } from "@/components/ui/badge";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { usePublicCardPrice } from "@/features/public-cards/api/use-public-card-price";
import {
  WATCH_DISPLAY_ART_BOX_CLASS,
  WATCH_DISPLAY_ART_CLASS,
  WATCH_DISPLAY_DETAILS_CLASS,
  WATCH_DISPLAY_HERO_BADGE_CLASS,
  WATCH_DISPLAY_LABEL_CLASS,
  WATCH_DISPLAY_VERY_SHORT_LABEL_CLASS,
  WATCH_DISPLAY_VERY_SHORT_NAME_CLASS,
} from "@/lib/constants/public-cards";
import { FOIL_FRAME_CLASS } from "@/lib/constants/ui";
import type { WatchDisplayCardProps } from "@/lib/interfaces/public-cards";
import { RarityGameKeyContext } from "@/lib/rarity-game-key-context";
import { cn } from "@/lib/utils";
import { DEFAULT_CARD_LANGUAGE, scanLanguage } from "@magic-vault/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function WatchDisplayHero({ entry, showsPrices }: WatchDisplayCardProps) {
  const { t } = useTranslation("scanner");
  const headingId = useId();
  const { formattedPrice } = usePublicCardPrice(entry);
  const language = scanLanguage(entry);
  const showsLanguage = language !== (entry.card.lang || DEFAULT_CARD_LANGUAGE);

  return (
    <section aria-labelledby={headingId} className="contents">
      <div className={WATCH_DISPLAY_ART_BOX_CLASS}>
        <div
          className={cn(
            WATCH_DISPLAY_ART_CLASS,
            "overflow-hidden shadow-popover animate-in fade-in zoom-in-95 duration-500 motion-reduce:animate-none",
            entry.isFoil && cn(FOIL_FRAME_CLASS, "p-1"),
          )}
        >
          <CardImage
            src={entry.card.image?.normal || entry.card.image?.small}
            placeholderSrc={entry.card.image?.small}
            alt={entry.card.name}
            loading="eager"
            className={cn(entry.isFoil && "rounded-lg")}
          />
        </div>
      </div>
      <div
        className={cn(
          WATCH_DISPLAY_DETAILS_CLASS,
          "animate-in fade-in duration-500 motion-reduce:animate-none",
        )}
      >
        <h2 id={headingId} className={cn(WATCH_DISPLAY_LABEL_CLASS, WATCH_DISPLAY_VERY_SHORT_LABEL_CLASS)}>
          {t("watchDisplay.latest")}
        </h2>
        <p
          className={cn(
            "line-clamp-2 shrink-0 font-heading font-bold tracking-tight text-balance text-display-title",
            WATCH_DISPLAY_VERY_SHORT_NAME_CLASS,
          )}
        >
          {entry.card.name}
        </p>
        <p className="flex max-w-full min-w-0 items-center gap-2 text-lg text-foreground/70 display-short:text-sm">
          <RarityGameKeyContext value={entry.gameKey ?? null}>
            <RarityBadge
              rarity={entry.card.rarity}
              decorative
              className="px-1.5 text-xs leading-5"
            />
          </RarityGameKeyContext>
          <span className="truncate">{entry.card.setName}</span>
          {entry.card.collectorNumber && (
            <span className="shrink-0 tabular-nums">#{entry.card.collectorNumber}</span>
          )}
        </p>
        <div className="flex max-w-full shrink-0 flex-col items-center gap-2.5 display-wide:flex-row display-wide:flex-wrap display-wide:items-center display-wide:gap-x-4 display-wide:gap-y-1.5">
          <div className="flex max-w-full shrink-0 flex-wrap items-center gap-1.5 max-md:justify-center display-tall:justify-center display-wide:justify-start">
            <Badge variant="secondary" className={WATCH_DISPLAY_HERO_BADGE_CLASS}>
              {entry.condition}
            </Badge>
            {entry.isFoil && (
              <FoilFinishBadge
                foilType={entry.foilType}
                className={WATCH_DISPLAY_HERO_BADGE_CLASS}
              />
            )}
            {showsLanguage && (
              <Badge variant="secondary" className={WATCH_DISPLAY_HERO_BADGE_CLASS}>
                {language.toUpperCase()}
              </Badge>
            )}
          </div>
          {showsPrices && formattedPrice && (
            <p className="shrink-0 font-heading font-bold tracking-tight tabular-nums text-display-title">
              {formattedPrice}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
