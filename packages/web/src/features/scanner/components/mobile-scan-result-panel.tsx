import { CardImage } from "@/components/card-image";
import { ScanPhoto } from "@/components/scan-photo";
import { MobileScanMarkRow } from "@/features/scanner/components/mobile-scan-mark-row";
import { MobileScanAlternatives } from "@/features/scanner/components/mobile-scan-alternatives";
import { ScanGiftWrap } from "@/features/scanner/components/scan-gift-wrap";
import { useSwipeToDismiss } from "@/features/scanner/api/use-swipe-to-dismiss";
import { useWrappedScanGiftReveal } from "@/features/scanner/lib/scan-gift-reveal-store";
import { useFoilOptions } from "@/features/cards/api/use-foil-options";
import { usePriceSource } from "@/hooks/use-price-source";
import {
  MOBILE_SCAN_ACTION_CLASS,
  MOBILE_SCAN_PANEL_CLASS,
  MOBILE_SCAN_PANEL_ROW_CLASS,
  SCAN_SAVE_STATE_ICONS,
} from "@/lib/constants/scanner";
import type { MobileScanResultPanelProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import { MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function MobileScanResultPanel({
  entry,
  canRetry,
  canChange,
  showsAlternatives,
  isSwapping,
  onFix,
  onUndo,
  onRetry,
  onPickAlternative,
  onDismiss,
  gameFoilTypes,
  cardDetailsPath,
  marking,
}: MobileScanResultPanelProps) {
  const { t } = useTranslation("scanner");
  const { t: tCards } = useTranslation("cards");
  const { priceOf, format } = usePriceSource();
  const foilOptions = useFoilOptions(gameFoilTypes);
  const giftReveal = useWrappedScanGiftReveal(entry.scanId);
  const card = entry.card;
  const isUnsure = !!card && entry.lowConfidence;
  const canEdit = canChange && !isSwapping;
  const price = card
    ? priceOf(card, { isFoil: entry.isFoil, foilType: entry.foilType, stamp: entry.stamp }, entry.condition)
    : null;
  const printingText = card
    ? [
        card.set.toUpperCase(),
        card.collectorNumber
          ? t("mobileScan.panel.collectorNumber", { number: card.collectorNumber })
          : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : t("mobileScan.panel.unmatchedDescription");
  const finishText = entry.isFoil
    ? (entry.foilType ?? tCards("foil"))
    : tCards("foilNone");
  const detailText = card
    ? [
        price != null ? format(price) : MISSING_PRICE_TEXT,
        entry.condition ?? null,
        foilOptions.length > 0 ? finishText : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;
  const SaveStateIcon = SCAN_SAVE_STATE_ICONS[entry.saveState];
  const swipe = useSwipeToDismiss(onDismiss);
  const rowContent = (
    <>
      <span className="relative block aspect-[5/7] w-13 shrink-0 overflow-hidden rounded-sm">
        {card ? (
          <CardImage
            src={card.image?.small ?? card.image?.normal}
            alt={card.name}
            className="absolute inset-0"
            loading="eager"
          />
        ) : (
          <ScanPhoto
            src={entry.capturedImageUrl}
            alt={t("mobileScan.panel.unmatchedTitle")}
            className="absolute inset-0"
            loading="eager"
          />
        )}
        {giftReveal && (
          <ScanGiftWrap key={giftReveal.scanId} reveal={giftReveal} variant="thumbnail" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        {card && <p className="truncate text-base font-semibold">{card.name}</p>}
        <p className={cn("text-xs text-white/90", card ? "truncate" : "line-clamp-2")}>
          {printingText}
        </p>
        {detailText && <p className="truncate text-xs tabular-nums text-white/90">{detailText}</p>}
        <p className="flex items-center gap-1 text-xs font-medium">
          <SaveStateIcon aria-hidden className="size-3.5 shrink-0" />
          {t(`mobileScan.panel.saveState.${entry.saveState}`)}
        </p>
      </div>
      {entry.binNumber != null && (
        <span className="shrink-0 rounded-sm bg-primary px-3 py-1 text-xl font-bold tabular-nums text-primary-foreground">
          {t("mobileScan.panel.bin", { number: entry.binNumber })}
        </span>
      )}
    </>
  );

  return (
    <div
      className={cn(
        MOBILE_SCAN_PANEL_CLASS,
        "flex flex-col gap-2 border-2 border-transparent",
        (isUnsure || !card) && "border-warning",
        !swipe.isDragging && "transition-[translate,opacity] duration-200 motion-reduce:transition-none",
      )}
      style={{
        translate: `${swipe.offset}px 0`,
        opacity: 1 - Math.min(Math.abs(swipe.offset) / window.innerWidth, 1),
      }}
      onTransitionEnd={swipe.onTransitionEnd}
    >
      {(isUnsure || !card) && (
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <IconAlertTriangle aria-hidden className="size-4 shrink-0 text-warning" />
          {card ? t("mobileScan.result.checkMatch") : t("mobileScan.panel.unmatchedTitle")}
        </p>
      )}
      {cardDetailsPath ? (
        <Link
          to={cardDetailsPath}
          draggable={false}
          className={cn(
            MOBILE_SCAN_PANEL_ROW_CLASS,
            "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
          )}
          {...swipe.surfaceHandlers}
        >
          {rowContent}
        </Link>
      ) : (
        <div className={MOBILE_SCAN_PANEL_ROW_CLASS} {...swipe.surfaceHandlers}>
          {rowContent}
        </div>
      )}
      {card && showsAlternatives && entry.alternatives.length > 0 && (
        <MobileScanAlternatives
          alternatives={entry.alternatives}
          disabled={!canEdit}
          onPick={onPickAlternative}
          onSearch={onFix}
        />
      )}
      {card && marking?.isOpen && (
        <MobileScanMarkRow
          entry={{ ...entry, card }}
          foilOptions={foilOptions}
          onMark={marking.onMark}
        />
      )}
      <div className="flex flex-wrap gap-1.5">
        {card ? (
          <>
            <button
              type="button"
              disabled={!canEdit}
              title={canEdit ? t("mobileScan.panel.fixHint") : t("mobileScan.panel.waitForSave")}
              onClick={onFix}
              className={MOBILE_SCAN_ACTION_CLASS}
            >
              {t("mobileScan.panel.fix")}
            </button>
            <button
              type="button"
              disabled={!canEdit}
              title={canEdit ? undefined : t("mobileScan.panel.waitForSave")}
              onClick={onUndo}
              className={MOBILE_SCAN_ACTION_CLASS}
            >
              {t("mobileScan.panel.undo")}
            </button>
            {marking && (
              <button
                type="button"
                aria-expanded={marking.isOpen}
                title={t("mobileScan.panel.markHint")}
                onClick={() => marking.onOpenChange(!marking.isOpen)}
                className={MOBILE_SCAN_ACTION_CLASS}
              >
                {t("mobileScan.panel.mark")}
              </button>
            )}
          </>
        ) : (
          <>
            {canRetry && (
              <button type="button" onClick={onRetry} className={MOBILE_SCAN_ACTION_CLASS}>
                {t("mobileScan.panel.retry")}
              </button>
            )}
            <button
              type="button"
              disabled={!canChange}
              onClick={onFix}
              className={MOBILE_SCAN_ACTION_CLASS}
            >
              {t("mobileScan.panel.searchByName")}
            </button>
          </>
        )}
        <button
          type="button"
          title={t("mobileScan.panel.hideHint")}
          onClick={onDismiss}
          className={MOBILE_SCAN_ACTION_CLASS}
        >
          {t("mobileScan.panel.hide")}
        </button>
      </div>
    </div>
  );
}
