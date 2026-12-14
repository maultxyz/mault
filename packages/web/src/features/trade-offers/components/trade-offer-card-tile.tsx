import { CardImage } from "@/components/card-image";
import { MissingPrice } from "@/components/missing-price";
import { Badge } from "@/components/ui/badge";
import { CardTileCaption } from "@/features/cards/components/card-tile-caption";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { tradeOfferPlacementLines } from "@/features/trade-offers/lib/placement-lines";
import { FOIL_FRAME_CLASS } from "@/lib/constants/ui";
import type { TradeOfferCardTileProps } from "@/lib/interfaces/trade-offers";
import { cn } from "@/lib/utils";
import { formatPrice } from "@magic-vault/shared";
import { IconAlertTriangle, IconMapPin } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function TradeOfferCardTile({ row, priceSource, showsPlacement, showsPrice = true }: TradeOfferCardTileProps) {
  const { t } = useTranslation("common");
  const { card } = row;
  const placementLines = showsPlacement ? tradeOfferPlacementLines(row.placements, t) : [];

  return (
    <li className="flex min-w-0 flex-col rounded-card bg-card p-1.5 ring-1 ring-border">
      <span
        className={cn(
          "relative block aspect-[2.5/3.5] overflow-hidden rounded-lg",
          card.isFoil && FOIL_FRAME_CLASS,
        )}
      >
        <span className="absolute right-1 bottom-1 left-1 z-20 flex flex-wrap gap-1">
          <Badge variant="secondary" className="shadow-md">
            {card.condition}
          </Badge>
          {card.isFoil && <FoilFinishBadge foilType={"foilType" in card ? card.foilType : null} className="shadow-md" />}
        </span>
        {row.quantity > 1 && (
          <Badge className="absolute top-1 right-1 z-20 shadow-md tabular-nums">×{row.quantity}</Badge>
        )}
        <CardImage src={card.imageUrl ?? undefined} alt="" className={cn(card.isFoil && "rounded-md")} />
      </span>
      <CardTileCaption
        card={{
          name: card.name,
          rarity: "",
          set: card.setCode,
          setName: card.setName,
          collectorNumber: card.collectorNumber,
          lang: "lang" in card ? card.lang : undefined,
        }}
        metaAddon={
          showsPrice ? (
            <span className="ml-auto shrink-0 pl-1 font-medium">
              {row.totalPrice == null ? <MissingPrice /> : formatPrice(row.totalPrice, priceSource)}
            </span>
          ) : undefined
        }
      />
      {placementLines.map((line, index) => (
        <span
          key={`${line.text}-${index}`}
          className={cn(
            "flex items-start gap-1 px-1 pb-0.5 text-2xs",
            line.isMissing ? "text-warning-foreground" : "text-foreground/70",
          )}
        >
          {line.isMissing ? (
            <IconAlertTriangle className="mt-px size-3 shrink-0" aria-hidden />
          ) : (
            <IconMapPin className="mt-px size-3 shrink-0" aria-hidden />
          )}
          <span className="min-w-0 break-words">{line.text}</span>
        </span>
      ))}
    </li>
  );
}
