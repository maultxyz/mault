import { CardImage } from "@/components/card-image";
import { CARD_TILE_OFFSCREEN_SKIP_CLASS } from "@/lib/constants/card-grid";
import { FOIL_FRAME_CLASS } from "@/lib/constants/ui";
import type { PublicOrgProfileShowcaseTileProps } from "@/lib/interfaces/org-profile";
import { cn } from "@/lib/utils";
import { cardTileImageUrl } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function PublicOrgProfileShowcaseTile({ entry, onOpen }: PublicOrgProfileShowcaseTileProps) {
  const { t } = useTranslation("cards");
  return (
    <button
      type="button"
      data-shop-card={entry.scanId}
      onClick={() => onOpen(entry.scanId)}
      aria-label={t("publicBrowse.openCard", {
        name: entry.card.name,
        details: [entry.card.setName, entry.isFoil ? (entry.foilType ?? t("foil")) : null]
          .filter(Boolean)
          .join(", "),
      })}
      className={cn(
        "block w-full cursor-pointer rounded-lg outline-none transition hover:-translate-y-1 hover:shadow-popover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transform-none motion-reduce:transition-none",
        CARD_TILE_OFFSCREEN_SKIP_CLASS,
      )}
    >
      <span
        className={cn(
          "relative block aspect-[2.5/3.5] overflow-hidden rounded-lg",
          entry.isFoil && FOIL_FRAME_CLASS,
        )}
      >
        <CardImage
          src={entry.card.image?.normal || cardTileImageUrl(entry.card.image)}
          placeholderSrc={cardTileImageUrl(entry.card.image)}
          alt=""
          className={cn(entry.isFoil && "rounded-md")}
        />
      </span>
    </button>
  );
}
