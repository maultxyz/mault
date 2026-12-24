import { CardImage } from "@/components/card-image";
import { CardReservationQuickToggle } from "@/features/card-reservations/components/card-reservation-quick-toggle";
import { CardReservationTileBadge } from "@/features/card-reservations/components/card-reservation-tile-badge";
import { useCardReservationTileLabel } from "@/features/card-reservations/lib/use-card-reservation-tile-label";
import { PublicCardBadges } from "@/features/public-cards/components/public-card-badges";
import { usePublicCardPrice } from "@/features/public-cards/api/use-public-card-price";
import { CardTileCaption } from "@/features/cards/components/card-tile-caption";
import { FOIL_FRAME_CLASS } from "@/lib/constants/ui";
import type { PublicCardTileProps } from "@/lib/interfaces/public-cards";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useRarityGameKey } from "@/hooks/use-rarity-game-key";
import { RarityGameKeyContext } from "@/lib/rarity-game-key-context";
import { useTradeOfferContext } from "@/lib/trade-offer-context";
import { rarityLabel, cardTileImageUrl } from "@magic-vault/shared";
import { IconCheck, IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PublicCardTile({ entry, showsPrices, gameName, onOpen }: PublicCardTileProps) {
  const { t } = useTranslation("cards");
  const { price, formattedPrice } = usePublicCardPrice(entry);
  const finish = entry.isFoil ? (entry.foilType ?? t("foil")) : null;
  const pageRarityGameKey = useRarityGameKey();
  const tradeOffer = useTradeOfferContext();
  const isWanted = tradeOffer?.isWanted(entry.scanId) ?? false;
  const reservationLabel = useCardReservationTileLabel(entry.scanId);
  return (
    <div className="relative flex flex-col">
      <button
        type="button"
        data-shop-card={entry.scanId}
        onClick={() => onOpen(entry.scanId)}
        aria-label={t("publicBrowse.openCard", {
          name: entry.card.name,
          details: [
            gameName,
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
        className={cn(
          "flex flex-1 cursor-pointer flex-col rounded-card bg-card p-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isWanted && "ring-2 ring-primary",
        )}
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
          <CardTileCaption
            card={entry.card}
            price={showsPrices ? price : undefined}
            isRarityDecorative
          />
        </RarityGameKeyContext>
        {gameName && (
          <span className="truncate px-1 pb-0.5 text-2xs text-foreground/70" title={gameName}>
            {gameName}
          </span>
        )}
      </button>
      {tradeOffer && (
        <Button
          type="button"
          size="icon"
          variant={isWanted ? "default" : "outline"}
          className={cn("absolute top-2.5 right-2.5 z-30 shadow-popover", !isWanted && "dark:bg-card")}
          aria-pressed={isWanted}
          aria-label={t(isWanted ? "tradeOffers.quickRemove" : "tradeOffers.quickAdd", {
            name: entry.card.name,
          })}
          onClick={() => tradeOffer.toggleWanted(entry)}
        >
          {isWanted ? <IconCheck /> : <IconPlus />}
        </Button>
      )}
      {!tradeOffer && <CardReservationQuickToggle entry={entry} />}
    </div>
  );
}
