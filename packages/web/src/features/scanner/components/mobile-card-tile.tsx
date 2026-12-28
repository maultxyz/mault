import { hasAlternativeMatches, MISSING_PRICE_TEXT, priceChangeSinceScan, cardTileImageUrl, needsTokenBackChoice, unresolvedFinishOptions } from "@magic-vault/shared";
import { CardImage } from "@/components/card-image";
import { useLongPress } from "@/hooks/use-long-press";
import { usePriceSource } from "@/hooks/use-price-source";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { MobileCardTileProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import { IconCards, IconCheck, IconHelpCircle, IconSparkles } from "@tabler/icons-react";
import { memo } from "react";
import { useTranslation } from "react-i18next";

export const MobileCardTile = memo(function MobileCardTile({
  entry,
  hasPricing = true,
  onOpen,
  onLongPress,
}: MobileCardTileProps) {
  const { t } = useTranslation("scanner");
  const { handlers, consumeLongPress } = useLongPress(onLongPress);
  const { priceOf, priceAtScanOf, format } = usePriceSource();
  const showsPriceChangeSinceScan = useFeatureFlag("gridPriceChange");
  const finish = { isFoil: entry.isFoil, foilType: entry.foilType, stamp: entry.stamp };
  const price = priceOf(entry.card, finish, entry.condition);
  const priceAtScan = showsPriceChangeSinceScan
    ? priceAtScanOf(entry.card, finish, entry.condition)
    : null;
  const changeSinceScan = priceChangeSinceScan(priceAtScan, price);
  const flagged = entry.lowConfidenceMatch || hasAlternativeMatches(entry);
  const needsFinishChoice =
    useFeatureFlag("finishChoicePrompts") &&
    unresolvedFinishOptions(entry.card, finish).length > 0;
  const needsTokenBack = useFeatureFlag("tokenBackChoices") && needsTokenBackChoice(entry);
  const awaitingReview = flagged && !entry.corrected;

  return (
    <button
      type="button"
      {...handlers}
      onClick={() => {
        if (consumeLongPress()) return;
        onOpen?.();
      }}
      disabled={!onOpen}
      className="flex min-w-0 select-none flex-col gap-1.5 text-left transition-transform [-webkit-touch-callout:none] active:scale-[0.97] disabled:active:scale-100"
    >
      <div
        className={cn(
          "relative aspect-[2.5/3.5] w-full overflow-hidden rounded-lg bg-muted",
          awaitingReview &&
            "ring-2 ring-warning ring-offset-2 ring-offset-background",
        )}
      >
        <CardImage
          src={cardTileImageUrl(entry.card.image)}
          alt=""
        />
        {flagged && (
          <span
            role="img"
            aria-label={
              entry.corrected
                ? t("a11y.corrected")
                : t("mobileMonitor.needsReview")
            }
            className={cn(
              "absolute top-1 left-1 rounded-sm p-0.5",
              entry.corrected ? "bg-success-strong" : "bg-warning-strong",
            )}
          >
            {entry.corrected ? (
              <IconCheck className="size-3 text-white" />
            ) : (
              <IconHelpCircle className="size-3 text-white" />
            )}
          </span>
        )}
        {needsFinishChoice && (
          <span className="absolute inset-x-1 bottom-1 flex items-center gap-0.5 rounded-sm bg-warning-strong px-1 py-0.5 text-2xs font-medium text-white">
            <IconSparkles className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{t("cards:finishChoice.badge")}</span>
          </span>
        )}
        {needsTokenBack && (
          <span className="absolute inset-x-1 bottom-1 flex items-center gap-0.5 rounded-sm bg-warning-strong px-1 py-0.5 text-2xs font-medium text-white">
            <IconCards className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{t("cards:tokenBack.badge")}</span>
          </span>
        )}
        {entry.quantity > 1 && (
          <span className="absolute top-1 right-1 rounded-sm bg-background/90 px-1 text-2xs font-semibold leading-4 text-foreground shadow backdrop-blur">
            ×{entry.quantity}
          </span>
        )}
      </div>
      <div className="min-w-0 px-0.5">
        <p className="truncate text-xs font-medium text-foreground">
          {entry.card.name}
        </p>
        <p className="truncate text-xs text-foreground/70 tabular-nums">
          {changeSinceScan && priceAtScan != null && (
            <>
              <span
                className={cn(
                  "font-semibold",
                  changeSinceScan.direction === "up"
                    ? "text-success-foreground"
                    : "text-destructive-strong dark:text-destructive",
                )}
              >
                <span className="sr-only">
                  {t("cards:priceTable.priceChangeSinceScan", {
                    change: changeSinceScan.percentLabel,
                    price: format(priceAtScan),
                  })}
                </span>
                <span aria-hidden="true">{changeSinceScan.percentLabel}</span>
              </span>
              {" · "}
            </>
          )}
          {price != null
            ? format(price)
            : hasPricing
              ? MISSING_PRICE_TEXT
              : `${entry.card.set.toUpperCase()} #${entry.card.collectorNumber}`}
        </p>
      </div>
    </button>
  );
});
