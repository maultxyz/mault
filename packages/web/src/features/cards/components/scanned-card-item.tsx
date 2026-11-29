import { FOIL_GRADIENT_CLASS } from "@/lib/constants/ui";
import { CardImage } from "@/components/card-image";
import { NEW_CARD_ANIMATION_WINDOW_MS } from "@/lib/constants/card-grid";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ScanGiftWrap } from "@/features/scanner/components/scan-gift-wrap";
import { useWrappedScanGiftReveal } from "@/features/scanner/lib/scan-gift-reveal-store";
import { BinLocationDiagram } from "@/features/bins/components/bin-location-diagram";
import type { ScannedCardItemProps } from "@/lib/interfaces/cards";
import { reviewStatusLabel } from "@/features/cards/lib/review-tooltip";
import { CARD_REVIEW_STATUS_BORDER_CLASS } from "@/lib/constants/cards";
import { StorageLocationBadge } from "@/features/cards/components/storage-location-badge";
import { MarketplaceListedBadges } from "@/features/cards/components/marketplace-listed-badge";
import { useShiftClick } from "@/hooks/use-shift-click";
import { usePriceSource } from "@/hooks/use-price-source";
import { modifierClickSelectHandlers } from "@/lib/modifier-click-select";
import { cn, matchPercent as getMatchPercent } from "@/lib/utils";
import { IconDownload, IconSparkles } from "@tabler/icons-react";
import {
  cardMarketplaceListings,
  cardReviewStatus,
  DEFAULT_CARD_CONDITION,
} from "@magic-vault/shared";
import { memo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RarityBadge } from "@/components/rarity-badge";

export const ScannedCardItem = memo(function ScannedCardItem({
  card,
  scannedAt,
  onOpen,
  binNumber,
  isSelected = false,
  onToggleSelect,
  hasAlternatives = false,
  lowConfidenceMatch = false,
  wasCorrected = false,
  isReviewed = false,
  isFoil = false,
  foilType,
  condition,
  isDownloaded = false,
  marketplaceListings,
  isReadyToList = false,
  quantity = 1,
  showBinLocation = true,
  storageLocation,
  scanIds,
}: ScannedCardItemProps) {
  const { t } = useTranslation("cards");
  const giftReveal = useWrappedScanGiftReveal(scanIds);
  const [isNew] = useState(
    () =>
      scannedAt != null &&
      Date.now() - scannedAt < NEW_CARD_ANIMATION_WINDOW_MS,
  );
  const matchPercent = card.distance != null ? getMatchPercent(card) : 0;
  const { priceOf, format } = usePriceSource();
  const { onMouseDown: onSelectMouseDown, consumeShift } = useShiftClick();
  const displayPrice = priceOf(card, { isFoil, foilType }, condition);
  const hasMarketplaceListings =
    isReadyToList || cardMarketplaceListings(marketplaceListings).length > 0;
  const reviewStatusInput = {
    hasAlternatives,
    lowConfidenceMatch,
    wasCorrected,
    isReviewed,
  };
  const reviewStatus = cardReviewStatus(reviewStatusInput);
  const reviewLabel = reviewStatusLabel(t, reviewStatus, reviewStatusInput);
  return (
    <div
      {...modifierClickSelectHandlers(
        onToggleSelect && ((shiftKey) => onToggleSelect({ shiftKey })),
      )}
      className={cn(
        "relative rounded-card border-2 bg-card p-1 transition-shadow",
        reviewStatus
          ? CARD_REVIEW_STATUS_BORDER_CLASS[reviewStatus]
          : "border-transparent",
        isNew &&
          "animate-in fade-in-0 zoom-in-90 slide-in-from-top-2 duration-500 motion-reduce:animate-none",
        isSelected && "ring-2 ring-primary ring-offset-1",
      )}
    >
      <button
        type="button"
        className="w-full cursor-pointer"
        title={reviewLabel ?? undefined}
        onClick={onOpen}
      >
        {reviewLabel && <span className="sr-only">{reviewLabel}</span>}
        <div className="aspect-[2.5/3.5] rounded-lg overflow-hidden relative">
          {(isFoil || hasMarketplaceListings) && (
            <div className="absolute top-1 left-1 z-20 flex items-center gap-1">
              {isFoil && (
                <div
                  className={cn("rounded-full p-0.5 shadow-md", FOIL_GRADIENT_CLASS)}
                  title={foilType ?? t("foil")}
                  role="img"
                  aria-label={foilType ?? t("foil")}
                >
                  <IconSparkles className="size-3 text-white" />
                </div>
              )}
              <MarketplaceListedBadges
                listings={marketplaceListings}
                isReadyToList={isReadyToList}
                isCompact
                className="shadow-md"
              />
            </div>
          )}
          <div className="absolute bottom-1 left-1 right-1 z-20 flex flex-wrap-reverse items-center justify-between gap-1">
            <div className="flex min-w-0 flex-wrap items-center gap-1">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Badge
                      variant={matchPercent >= 80 ? "default" : "destructive"}
                      className={
                        matchPercent >= 80
                          ? undefined
                          : "bg-destructive-strong text-white"
                      }
                    >
                      {matchPercent.toFixed(2)}%
                    </Badge>
                  }
                />
                <TooltipContent>
                  {t("scannedCardItem.matchTooltip")}
                </TooltipContent>
              </Tooltip>
              {quantity > 1 && (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Badge variant="default" className="shadow-md">
                        ×{quantity}
                      </Badge>
                    }
                  />
                  <TooltipContent>
                    {t("scannedCardItem.quantityTooltip", {
                      count: quantity,
                    })}
                  </TooltipContent>
                </Tooltip>
              )}
              {condition && condition !== DEFAULT_CARD_CONDITION && (
                <Badge variant="secondary" className="shadow-md">
                  {condition}
                </Badge>
              )}
            </div>
            {storageLocation ? (
              <StorageLocationBadge
                location={storageLocation}
                className="ml-auto shadow-md"
              />
            ) : binNumber == null ? null : showBinLocation ? (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Badge variant="secondary" className="ml-auto shadow-md">
                      {t("scannedCardItem.bin", { number: binNumber })}
                    </Badge>
                  }
                />
                <TooltipContent side="top" className="p-0">
                  <BinLocationDiagram binNumber={binNumber} />
                </TooltipContent>
              </Tooltip>
            ) : (
              <Badge variant="secondary" className="ml-auto shadow-md">
                {t("scannedCardItem.bin", { number: binNumber })}
              </Badge>
            )}
          </div>
          <CardImage
            src={card.image?.normal || card.image?.small}
            placeholderSrc={card.image?.small}
            alt={card.name}
            className="bg-transparent"
          />
          {giftReveal && (
            <ScanGiftWrap key={giftReveal.scanId} reveal={giftReveal} variant="tile" />
          )}
        </div>
      </button>
      {onToggleSelect && (
        <span
          role="presentation"
          className="absolute top-2 right-2 z-30 flex size-6 items-center justify-center rounded-md bg-background/80 shadow-sm backdrop-blur-sm"
          onMouseDown={onSelectMouseDown}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleSelect({ shiftKey: consumeShift() || e.shiftKey });
          }}
        >
          <Checkbox
            checked={isSelected}
            aria-label={t("scannedCardTable.selectRow", { name: card.name })}
            onClick={(e) => e.stopPropagation()}
            onCheckedChange={() => onToggleSelect({ shiftKey: consumeShift() })}
          />
        </span>
      )}
      <div className="flex flex-row flex-wrap items-center justify-between gap-x-2 gap-y-0.5 px-1 pb-1">
        <div className="flex min-w-0 flex-row items-center gap-1.5">
          <RarityBadge rarity={card.rarity} />
          <p
            className="truncate text-xs font-semibold uppercase"
            title={card.set}
          >
            {card.set}
          </p>
          <p className="min-w-0 truncate text-xs text-foreground/70">
            #{card.collectorNumber}
          </p>
          {isDownloaded && (
            <span
              className="shrink-0"
              title={t("downloaded")}
              role="img"
              aria-label={t("downloaded")}
            >
              <IconDownload className="size-3 text-foreground/70 shrink-0" />
            </span>
          )}
        </div>
        {displayPrice != null && (
          <p className="shrink-0 text-xs font-medium text-foreground/70">
            {format(displayPrice)}
          </p>
        )}
      </div>
    </div>
  );
});
