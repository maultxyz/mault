import { CardImage } from "@/components/card-image";
import { CardReservationQuickToggle } from "@/features/card-reservations/components/card-reservation-quick-toggle";
import { CardReservationTileBadge } from "@/features/card-reservations/components/card-reservation-tile-badge";
import { useCardReservationTileLabel } from "@/features/card-reservations/lib/use-card-reservation-tile-label";
import { PublicCardBadges } from "@/features/public-cards/components/public-card-badges";
import { usePublicCardPrice } from "@/features/public-cards/api/use-public-card-price";
import { CardTileCaption } from "@/features/cards/components/card-tile-caption";
import { CARD_TILE_OFFSCREEN_SKIP_CLASS } from "@/lib/constants/card-grid";
import { FOIL_FRAME_CLASS } from "@/lib/constants/ui";
import type { PublicCardTileProps } from "@/lib/interfaces/public-cards";
import { cn } from "@/lib/utils";
import { PublicCardTileAction } from "@/features/public-cards/components/public-card-tile-action";
import { useRarityGameKey } from "@/hooks/use-rarity-game-key";
import { RarityGameKeyContext } from "@/lib/rarity-game-key-context";
import { useTradeOfferContext } from "@/lib/trade-offer-context";
import { MISSING_PRICE_TEXT, rarityLabel, cardTileImageUrl } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function PublicCardTile({ entry, showsPrices, onOpen }: PublicCardTileProps) {
  const { t } = useTranslation("cards");
  const { formattedPrice } = usePublicCardPrice(entry);
  const finish = entry.isFoil ? (entry.foilType ?? t("foil")) : null;
  const pageRarityGameKey = useRarityGameKey();
  const tradeOffer = useTradeOfferContext();
  const isWanted = tradeOffer?.isWanted(entry.scanId) ?? false;
  const reservationLabel = useCardReservationTileLabel(entry.scanId);
  return (
    <div
      className={cn(
        "group/tile relative flex flex-col rounded-card border bg-card p-1.5 transition-shadow motion-reduce:transition-none hover:shadow-popover",
        CARD_TILE_OFFSCREEN_SKIP_CLASS,
        isWanted && "border-primary ring-1 ring-primary",
      )}
    >
      <button
        type="button"
        data-shop-card={entry.scanId}
        onClick={() => onOpen(entry.scanId)}
        aria-label={t("publicBrowse.openCard", {
          name: entry.card.name,
          details: [
            entry.card.setName,
            rarityLabel(entry.card.rarity),
            entry.condition,
            finish,
            formattedPrice,
            reservationLabel?.text,
          ]
            .filter(Boolean)
            .join(", "),
        })}
        className="flex flex-1 cursor-pointer flex-col rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          className={cn(
            "relative block aspect-[2.5/3.5] overflow-hidden rounded-lg",
            entry.isFoil && FOIL_FRAME_CLASS,
          )}
        >
          <PublicCardBadges entry={entry} className="absolute right-1 bottom-1 left-1 z-20">
            <CardReservationTileBadge scanId={entry.scanId} />
          </PublicCardBadges>
          <CardImage
            src={cardTileImageUrl(entry.card.image)}
            alt=""
            className={cn(entry.isFoil && "rounded-md")}
          />
        </span>
        <RarityGameKeyContext value={entry.gameKey ?? pageRarityGameKey}>
          <CardTileCaption card={entry.card} isRarityDecorative />
        </RarityGameKeyContext>
      </button>
      <div className="flex flex-wrap items-center gap-1.5 px-1 pt-1 pb-0.5 empty:hidden">
        {showsPrices && (
          <span aria-hidden className="text-sm font-semibold tabular-nums">
            {formattedPrice ?? MISSING_PRICE_TEXT}
          </span>
        )}
        {tradeOffer ? (
          <PublicCardTileAction
            isAdded={isWanted}
            label={t("publicBrowse.catalogModeTrade")}
            accessibleLabel={t(isWanted ? "tradeOffers.quickRemove" : "tradeOffers.quickAdd", {
              name: entry.card.name,
            })}
            onToggle={() => tradeOffer.toggleWanted(entry)}
          />
        ) : (
          <CardReservationQuickToggle entry={entry} />
        )}
      </div>
    </div>
  );
}
