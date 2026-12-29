import { CardImage } from "@/components/card-image";
import { Badge } from "@/components/ui/badge";
import { CardTileCaption } from "@/features/cards/components/card-tile-caption";
import { SetCardPlaces } from "@/features/set-completion/components/set-card-places";
import { CARD_TILE_OFFSCREEN_SKIP_CLASS } from "@/lib/constants/card-grid";
import { SET_COMPLETION_MISSING_CARD_CLASS } from "@/lib/constants/set-completion";
import type { SetCardTileProps } from "@/lib/interfaces/set-completion";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function SetCardTile({
  card,
  copiesPerCard,
  setCode,
  setName,
  showsCollectionPlaces,
  linkTo,
  linkState,
}: SetCardTileProps) {
  const { t } = useTranslation("collections");
  const isOwned = card.copies > 0;
  const isPartialPlayset = isOwned && card.copies < copiesPerCard;
  const shownPlaces = showsCollectionPlaces ? card.places : card.places.filter(({ kind }) => kind === "storage");
  return (
    <li
      className={cn(
        "relative rounded-card border-2 border-transparent bg-card p-1 transition-shadow",
        CARD_TILE_OFFSCREEN_SKIP_CLASS,
      )}
    >
      <Link
        to={linkTo}
        state={linkState}
        className="block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="relative block aspect-[2.5/3.5] overflow-hidden rounded-lg">
          {card.imageSmall ? (
            <CardImage
              src={card.imageSmall}
              alt={card.name}
              className={cn("bg-transparent", !isOwned && SET_COMPLETION_MISSING_CARD_CLASS)}
            />
          ) : (
            <span className="block size-full bg-muted">
              <span className="sr-only">{card.name}</span>
            </span>
          )}
          <span className="absolute right-1 bottom-1 left-1 z-20 flex flex-wrap-reverse items-center justify-between gap-1">
            {!isOwned && (
              <Badge variant="secondary" className="shadow-md">
                {t("setCompletion.ownership.missing")}
              </Badge>
            )}
            {isOwned && (
              <span className="sr-only">
                {isPartialPlayset
                  ? t("setCompletion.progress", { owned: card.copies, total: copiesPerCard })
                  : t("setCompletion.copies", { count: card.copies })}
              </span>
            )}
            {isPartialPlayset && (
              <Badge variant="secondary" aria-hidden className="shadow-md tabular-nums">
                {t("setCompletion.progress", { owned: card.copies, total: copiesPerCard })}
              </Badge>
            )}
            {card.copies > 1 && !isPartialPlayset && (
              <Badge variant="default" aria-hidden className="shadow-md">
                ×{card.copies}
              </Badge>
            )}
            <SetCardPlaces places={shownPlaces} />
          </span>
        </span>
      </Link>
      <CardTileCaption
        card={{
          name: card.name,
          rarity: card.rarity,
          set: setCode,
          setName,
          collectorNumber: card.collectorNumber,
        }}
        price={card.marketPrice}
      />
    </li>
  );
}
