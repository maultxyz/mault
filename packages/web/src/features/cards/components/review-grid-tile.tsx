import { CardImage } from "@/components/card-image";
import { ScanPhoto } from "@/components/scan-photo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useScanImage } from "@/features/cards/api/use-scan-image";
import { CardTileCaption } from "@/features/cards/components/card-tile-caption";
import { ReviewGridAttributeFields } from "@/features/cards/components/review-grid-attribute-fields";
import { ReviewStatusIcon } from "@/features/cards/components/review-status-icon";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useConditionGrades } from "@/hooks/use-condition-scale";
import { usePriceSource } from "@/hooks/use-price-source";
import { cn } from "@/lib/utils";
import { REVIEW_GRID_TILE_OFFSCREEN_SKIP_CLASS } from "@/lib/constants/card-grid";
import type { ReviewGridTileProps } from "@/lib/interfaces/cards";
import {
  IconAdjustments,
  IconAlertTriangle,
  IconCheck,
  IconChevronUp,
  IconLoader2,
  IconPencil,
  IconPhotoOff,
} from "@tabler/icons-react";
import { useEffect, useId, useRef, useState } from "react";
import { LANGUAGE_LABELS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function ReviewGridTile({
  card,
  attributes,
  onAttributesChange,
  onAccept,
  onCorrect,
  autoCheckOutcome,
  isAutoChecking = false,
  followsAutoCheck = false,
}: ReviewGridTileProps) {
  const { t } = useTranslation("cards");
  const conditionGrades = useConditionGrades();
  const { priceOf } = usePriceSource();
  const { data: capturedImageUrl, isLoading: isCapturedImageLoading } =
    useScanImage(card.collectionGuid, card.scanId);
  const matchedImageUrl = card.card.image?.normal || card.card.image?.small;
  const tileRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const detailsId = useId();
  const attributeSummary = [
    conditionGrades.labelOf(attributes),
    attributes.foilType ?? t("foilNone"),
    attributes.stamp,
    LANGUAGE_LABELS[attributes.language] ?? attributes.language,
  ]
    .filter(Boolean)
    .join(" · ");
  useEffect(() => {
    if (!followsAutoCheck) return;
    tileRef.current?.scrollIntoView({
      block: "center",
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [followsAutoCheck, prefersReducedMotion]);

  return (
    <div
      ref={tileRef}
      aria-busy={isAutoChecking}
      className={cn(
        "flex min-w-0 flex-col gap-2 rounded-card border bg-card p-2 animate-in fade-in-0 motion-reduce:animate-none",
        REVIEW_GRID_TILE_OFFSCREEN_SKIP_CLASS,
      )}
    >
      {isAutoChecking && (
        <p className="flex items-center gap-1 px-0.5 text-xs font-medium text-primary">
          <IconLoader2
            className="size-3.5 animate-spin motion-reduce:animate-none"
            aria-hidden
          />
          {t("reviewGrid.autoCheckCheckingCard")}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <figure className="flex min-w-0 flex-col gap-1">
          <figcaption className="text-2xs text-foreground/70">
            {t("cardDetailPanel.capturedScan")}
          </figcaption>
          <div className="relative aspect-[2.5/3.5] overflow-hidden rounded-lg bg-muted">
            {capturedImageUrl ? (
              <ScanPhoto
                src={capturedImageUrl}
                alt={t("cardPicker.scannedAlt")}
              />
            ) : isCapturedImageLoading ? (
              <Skeleton className="h-full w-full rounded-none" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-1 p-2 text-center text-2xs text-foreground/70">
                <IconPhotoOff className="size-4" />
                {t("reviewGrid.noPhoto")}
              </div>
            )}
          </div>
        </figure>
        <figure className="flex min-w-0 flex-col gap-1">
          <figcaption className="text-2xs text-foreground/70">
            {t("cardDetailPanel.matchedCard")}
          </figcaption>
          <div className="relative aspect-[2.5/3.5] overflow-hidden rounded-lg bg-muted">
            {matchedImageUrl && (
              <CardImage
                src={matchedImageUrl}
                placeholderSrc={card.card.image?.small}
                alt={card.card.name}
              />
            )}
          </div>
        </figure>
      </div>
      <CardTileCaption
        className="px-0.5 pt-0"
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
        nameAddon={
          <ReviewStatusIcon
            hasAlternatives={card.hasAlternatives}
            lowConfidenceMatch={card.lowConfidenceMatch}
            wasCorrected={card.corrected}
          />
        }
      />
      {autoCheckOutcome && autoCheckOutcome.verdict !== "confirmed" && (
        <p className="flex items-start gap-1 px-0.5 text-xs text-warning-foreground animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none">
          <IconAlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {autoCheckOutcome.suggestedCardName
            ? t("reviewGrid.autoCheckDifferent", {
                name: autoCheckOutcome.suggestedCardName,
              })
            : t("reviewGrid.autoCheckUnsure")}
        </p>
      )}
      <div className="flex items-center gap-1.5 px-0.5">
        <p className="min-w-0 flex-1 truncate text-xs text-foreground/70">
          {attributeSummary}
        </p>
        <Button
          variant="ghost"
          aria-expanded={isEditingDetails}
          aria-controls={detailsId}
          onClick={() => setIsEditingDetails((isOpen) => !isOpen)}
        >
          {isEditingDetails ? <IconChevronUp /> : <IconAdjustments />}
          {isEditingDetails
            ? t("reviewGrid.hideDetails")
            : t("reviewGrid.editDetails")}
        </Button>
      </div>
      {isEditingDetails && (
        <div id={detailsId}>
          <ReviewGridAttributeFields
            card={card}
            attributes={attributes}
            onChange={onAttributesChange}
          />
        </div>
      )}
      <div className="flex gap-1.5">
        <Button variant="outline" className="flex-1" onClick={onAccept}>
          <IconCheck />
          {t("reviewGrid.accept")}
        </Button>
        <Button variant="ghost" className="flex-1" onClick={onCorrect}>
          <IconPencil />
          {t("reviewGrid.correct")}
        </Button>
      </div>
    </div>
  );
}
