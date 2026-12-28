import { CardImage } from "@/components/card-image";
import { ScanPhoto } from "@/components/scan-photo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useScanImage } from "@/features/cards/api/use-scan-image";
import { useReviewSwipe } from "@/features/cards/api/use-review-swipe";
import { CardImageViewer } from "@/features/cards/components/card-image-viewer";
import { CardTileCaption } from "@/features/cards/components/card-tile-caption";
import { usePriceSource } from "@/hooks/use-price-source";
import {
  CARD_SWIPE_SURFACE_CLASS,
  REVIEW_SWIPE_BADGE_CLASS,
  REVIEW_SWIPE_IMAGE_BUTTON_CLASS,
} from "@/lib/constants/cards";
import type {
  CardImageViewerView,
  ReviewSwipeCardProps,
  ReviewSwipeDeckProps,
  ReviewSwipeDirection,
  ReviewSwipeExit,
} from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { LANGUAGE_LABELS, orderReviewSwipeCards, reviewSwipeCardKey } from "@magic-vault/shared";
import { IconAlertTriangle, IconCheck, IconLoader2, IconPencil, IconPhotoOff } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useConditionGrades } from "@/hooks/use-condition-scale";

function ReviewSwipeCard({
  card,
  attributes,
  autoCheckOutcome,
  isAutoChecking,
  isTop,
  exitDirection,
  onSwipe,
}: ReviewSwipeCardProps) {
  const { t } = useTranslation("cards");
  const conditionGrades = useConditionGrades();
  const { priceOf } = usePriceSource();
  const { data: capturedImageUrl, isLoading: isCapturedImageLoading } = useScanImage(
    card.collectionGuid,
    card.scanId,
  );
  const [viewerView, setViewerView] = useState<CardImageViewerView | null>(null);
  const { surfaceRef, surfaceHandlers } = useReviewSwipe({ isEnabled: isTop, exitDirection, onSwipe });
  const matchedImageUrl = card.card.image?.normal || card.card.image?.small || null;
  const attributeSummary = [
    conditionGrades.labelOf(attributes),
    attributes.foilType ?? t("foilNone"),
    attributes.stamp,
    LANGUAGE_LABELS[attributes.language] ?? attributes.language,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      ref={surfaceRef}
      inert={!isTop}
      aria-busy={isAutoChecking}
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-card border bg-card p-3 select-none",
        CARD_SWIPE_SURFACE_CLASS,
        isTop ? "relative z-1" : "absolute inset-0 overflow-hidden",
      )}
      {...surfaceHandlers}
    >
      {isAutoChecking && (
        <p className="flex items-center gap-1 text-xs font-medium text-primary">
          <IconLoader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden />
          {t("reviewGrid.autoCheckCheckingCard")}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <figure className="flex min-w-0 flex-col gap-1">
          <figcaption className="text-xs text-foreground/70">{t("cardDetailPanel.capturedScan")}</figcaption>
          {capturedImageUrl ? (
            <button
              type="button"
              className={REVIEW_SWIPE_IMAGE_BUTTON_CLASS}
              onClick={() => setViewerView("scan")}
            >
              <ScanPhoto src={capturedImageUrl} alt={t("cardPicker.scannedAlt")} />
            </button>
          ) : (
            <div className="relative aspect-[2.5/3.5] overflow-hidden rounded-lg bg-muted">
              {isCapturedImageLoading ? (
                <Skeleton className="h-full w-full rounded-none" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1 p-2 text-center text-xs text-foreground/70">
                  <IconPhotoOff className="size-4" aria-hidden />
                  {t("reviewGrid.noPhoto")}
                </div>
              )}
            </div>
          )}
        </figure>
        <figure className="flex min-w-0 flex-col gap-1">
          <figcaption className="text-xs text-foreground/70">{t("cardDetailPanel.matchedCard")}</figcaption>
          {matchedImageUrl ? (
            <button
              type="button"
              className={REVIEW_SWIPE_IMAGE_BUTTON_CLASS}
              onClick={() => setViewerView("reference")}
            >
              <CardImage src={matchedImageUrl} placeholderSrc={card.card.image?.small} alt={card.card.name} />
            </button>
          ) : (
            <div className="aspect-[2.5/3.5] rounded-lg bg-muted" />
          )}
        </figure>
      </div>
      <CardTileCaption
        className="px-0 pt-0"
        card={card.card}
        language={attributes.language}
        price={priceOf(
          card.card,
          {
            isFoil: attributes.foilType !== null,
            foilType: attributes.foilType,
            stamp: attributes.stamp,
          },
          attributes.condition,
        )}
      />
      <p className="text-xs text-foreground/70">{attributeSummary}</p>
      {autoCheckOutcome && autoCheckOutcome.verdict !== "confirmed" && (
        <p className="flex items-start gap-1 text-xs text-warning-foreground">
          <IconAlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {autoCheckOutcome.suggestedCardName
            ? t("reviewGrid.autoCheckDifferent", { name: autoCheckOutcome.suggestedCardName })
            : t("reviewGrid.autoCheckUnsure")}
        </p>
      )}
      <span
        aria-hidden
        className={cn(
          REVIEW_SWIPE_BADGE_CLASS,
          "left-3 border-success-border bg-success-muted text-success-foreground opacity-(--swipe-approve,0)",
        )}
      >
        <IconCheck className="size-5" />
        {t("reviewGrid.accept")}
      </span>
      <span
        aria-hidden
        className={cn(
          REVIEW_SWIPE_BADGE_CLASS,
          "right-3 border-warning-border bg-warning-muted text-warning-foreground opacity-(--swipe-fix,0)",
        )}
      >
        <IconPencil className="size-5" />
        {t("reviewGrid.fix")}
      </span>
      <CardImageViewer
        open={viewerView !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setViewerView(null);
        }}
        view={viewerView ?? "scan"}
        onViewChange={setViewerView}
        capturedImageUrl={capturedImageUrl ?? null}
        referenceImageUrl={matchedImageUrl}
        referenceAlt={card.card.name}
        showOcrRegions={false}
      />
    </div>
  );
}

export function ReviewSwipeDeck({
  cards,
  attributesOf,
  autoCheckOutcomes,
  checkingScanIds,
  onApprove,
  onFix,
}: ReviewSwipeDeckProps) {
  const { t } = useTranslation("cards");
  const [exit, setExit] = useState<ReviewSwipeExit | null>(null);
  const [sentToBackScanIds, setSentToBackScanIds] = useState<string[]>([]);
  const [topCard, nextCard] = orderReviewSwipeCards(cards, sentToBackScanIds);
  if (!topCard) return null;
  const leaveTowards = (direction: ReviewSwipeDirection) => setExit({ scanId: topCard.scanId, direction });

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 overflow-x-clip p-2">
      <div className="relative">
        {(nextCard ? [nextCard, topCard] : [topCard]).map((card) => (
          <ReviewSwipeCard
            key={reviewSwipeCardKey(card, sentToBackScanIds)}
            card={card}
            attributes={attributesOf(card)}
            autoCheckOutcome={autoCheckOutcomes.get(card.scanId)}
            isAutoChecking={checkingScanIds.has(card.scanId)}
            isTop={card === topCard}
            exitDirection={exit?.scanId === card.scanId ? exit.direction : null}
            onSwipe={(direction) => {
              setExit(null);
              if (direction === "approve") onApprove(card);
              else {
                setSentToBackScanIds((previous) => [...previous, card.scanId]);
                onFix(card);
              }
            }}
          />
        ))}
      </div>
      <div className="flex gap-1.5">
        <Button variant="outline" className="flex-1" onClick={() => leaveTowards("fix")}>
          <IconPencil />
          {t("reviewGrid.fix")}
        </Button>
        <Button className="flex-1" onClick={() => leaveTowards("approve")}>
          <IconCheck />
          {t("reviewGrid.accept")}
        </Button>
      </div>
      <p className="text-center text-sm text-foreground/70">{t("reviewGrid.swipeHint")}</p>
    </div>
  );
}
