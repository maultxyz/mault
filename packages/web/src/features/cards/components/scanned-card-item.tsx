import { CardImage } from "@/components/card-image";
import { useShowsMatchConfidence } from "@/features/cards/api/use-shows-match-confidence";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import {
  CARD_TILE_OFFSCREEN_SKIP_CLASS,
  CARD_TILE_SELECT_CHECKBOX_VISIBILITY_CLASS,
  NEW_CARD_ANIMATION_WINDOW_MS,
} from "@/lib/constants/card-grid";
import { FOIL_FRAME_CLASS } from "@/lib/constants/ui";
import { formatMatchPercent, isConfidentMatchPercent } from "@/lib/match-percent";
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
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { modifierClickSelectHandlers } from "@/lib/modifier-click-select";
import { cn, matchPercent as getMatchPercent } from "@/lib/utils";
import { IconArrowsSplit, IconCards, IconDownload, IconHelpCircle, IconSparkles } from "@tabler/icons-react";
import {
  cardMarketplaceListings,
  cardReviewStatus,
  needsTokenBackChoice,
  DEFAULT_CARD_CONDITION,
  isUnexpectedScanRoute,
  scanRouteReasonMessage,
  cardTileImageUrl,
  unresolvedFinishOptions,
} from "@magic-vault/shared";
import { memo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CardTileCaption } from "@/features/cards/components/card-tile-caption";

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
  stamp,
  condition,
  language,
  isDownloaded = false,
  marketplaceListings,
  isReadyToList = false,
  quantity = 1,
  showBinLocation = true,
  storageLocation,
  scanIds,
  routeReason,
}: ScannedCardItemProps) {
  const { t } = useTranslation("cards");
  const giftReveal = useWrappedScanGiftReveal(scanIds);
  const [isNew] = useState(
    () =>
      scannedAt != null &&
      Date.now() - scannedAt < NEW_CARD_ANIMATION_WINDOW_MS,
  );
  const showsMatchConfidence = useShowsMatchConfidence();
  const matchPercent = showsMatchConfidence && card.distance != null ? getMatchPercent(card) : null;
  const { priceOf, priceAtScanOf } = usePriceSource();
  const showsPriceChangeSinceScan = useFeatureFlag("gridPriceChange");
  const needsFinishChoice =
    useFeatureFlag("finishChoicePrompts") &&
    unresolvedFinishOptions(card, { isFoil, foilType }).length > 0;
  const needsTokenBack =
    useFeatureFlag("tokenBackChoices") &&
    needsTokenBackChoice({ card, stamp, reviewed: isReviewed });
  const { onMouseDown: onSelectMouseDown, consumeShift } = useShiftClick();
  const displayPrice = priceOf(card, { isFoil, foilType, stamp }, condition);
  const displayPriceAtScan = showsPriceChangeSinceScan
    ? priceAtScanOf(card, { isFoil, foilType, stamp }, condition)
    : null;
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
  const reroutedMessage =
    routeReason && isUnexpectedScanRoute(routeReason)
      ? scanRouteReasonMessage(routeReason, binNumber)
      : null;
  const reroutedLabel = reroutedMessage
    ? t(`routeReason.${reroutedMessage.key}`, reroutedMessage.values)
    : null;
  return (
    <div
      {...modifierClickSelectHandlers(
        onToggleSelect && ((shiftKey) => onToggleSelect({ shiftKey })),
      )}
      className={cn(
        "group/tile relative rounded-card border-2 bg-card p-1 transition-shadow",
        CARD_TILE_OFFSCREEN_SKIP_CLASS,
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
        {reroutedLabel && <span className="sr-only">{reroutedLabel}</span>}
        {needsFinishChoice && (
          <span className="sr-only">{t("finishChoice.badge")}</span>
        )}
        {needsTokenBack && (
          <span className="sr-only">{t("tokenBack.badge")}</span>
        )}
        <div
          className={cn(
            "aspect-[2.5/3.5] rounded-lg overflow-hidden relative",
            isFoil && FOIL_FRAME_CLASS,
          )}
        >
          {(isFoil || hasMarketplaceListings) && (
            <div className="absolute top-1 left-1 z-20 flex items-center gap-1">
              {isFoil && (
                <FoilFinishBadge foilType={foilType} className="shadow-md" />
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
              {reviewStatus === "needsAttention" && (
                <Badge variant="warning" aria-hidden className="shadow-md">
                  <IconHelpCircle data-icon="inline-start" />
                  {t("scannedCardItem.needsCheck")}
                </Badge>
              )}
              {needsFinishChoice && (
                <Badge variant="warning" aria-hidden className="shadow-md">
                  <IconSparkles data-icon="inline-start" />
                  {t("finishChoice.badge")}
                </Badge>
              )}
              {needsTokenBack && (
                <Badge variant="warning" aria-hidden className="shadow-md">
                  <IconCards data-icon="inline-start" />
                  {t("tokenBack.badge")}
                </Badge>
              )}
              {reroutedLabel && (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Badge variant="warning" aria-hidden className="shadow-md">
                        <IconArrowsSplit data-icon="inline-start" />
                        {t("scannedCardItem.rerouted")}
                      </Badge>
                    }
                  />
                  <TooltipContent>{reroutedLabel}</TooltipContent>
                </Tooltip>
              )}
              {matchPercent != null && !isConfidentMatchPercent(matchPercent) && (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Badge
                        variant="destructive"
                        className="bg-destructive-strong text-white tabular-nums"
                      >
                        {formatMatchPercent(matchPercent)}
                      </Badge>
                    }
                  />
                  <TooltipContent>
                    {t("scannedCardItem.matchTooltip")}
                  </TooltipContent>
                </Tooltip>
              )}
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
            src={cardTileImageUrl(card.image)}
            alt={card.name}
            className={cn("bg-transparent", isFoil && "rounded-md")}
          />
          {giftReveal && (
            <ScanGiftWrap key={giftReveal.scanId} reveal={giftReveal} variant="tile" />
          )}
        </div>
      </button>
      {onToggleSelect && (
        <span
          role="presentation"
          className={cn(
            "absolute top-2 right-2 z-30 flex size-6 items-center justify-center rounded-md bg-background/90 shadow-sm",
            CARD_TILE_SELECT_CHECKBOX_VISIBILITY_CLASS,
          )}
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
      <CardTileCaption
        card={card}
        language={language}
        price={displayPrice}
        priceAtScan={displayPriceAtScan}
        metaAddon={
          isDownloaded && (
            <span
              className="shrink-0"
              title={t("downloaded")}
              role="img"
              aria-label={t("downloaded")}
            >
              <IconDownload className="size-3 text-foreground/70" />
            </span>
          )
        }
      />
    </div>
  );
});
