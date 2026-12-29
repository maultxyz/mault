import { CardImage } from "@/components/card-image";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { SetRarityProgress } from "@/features/set-completion/components/set-rarity-progress";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePersistedFlag } from "@/hooks/use-persisted-state";
import { usePriceSource } from "@/hooks/use-price-source";
import {
  SET_STATS_DETAILS_ID,
  SET_STATS_DETAILS_OPEN_STORAGE_KEY,
  SET_STATS_FIGURE_BUTTON_CLASS,
  SET_STATS_FIGURE_CLASS,
  SET_STATS_ROW_CLASS,
} from "@/lib/constants/set-completion";
import type { SetCardsStatsProps } from "@/lib/interfaces/set-completion";
import { cn } from "@/lib/utils";
import { formatCompletionPercent, MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function SetCardsStats({ stats, gameKey, cardLink, onShowMissing }: SetCardsStatsProps) {
  const { t, i18n } = useTranslation("collections");
  const { format } = usePriceSource();
  const isComplete = stats.missingCount === 0;
  const [showsDetails, setShowsDetails] = usePersistedFlag(SET_STATS_DETAILS_OPEN_STORAGE_KEY);
  const isMobile = useIsMobile();
  const DetailsIcon = showsDetails ? IconChevronUp : IconChevronDown;
  const detailsButton = (
    <Button
      variant="ghost"
      aria-expanded={showsDetails}
      aria-controls={SET_STATS_DETAILS_ID}
      className="ml-auto"
      onClick={() => setShowsDetails(!showsDetails)}
    >
      {t("setCompletion.stats.details")}
      <DetailsIcon aria-hidden />
    </Button>
  );
  const missingFigure = (
    <>
      <span className="font-semibold">{stats.missingCount}</span>
      <span className="text-foreground/70">{t("setCompletion.ownership.missing")}</span>
    </>
  );
  const missingPrice = stats.missingPrice === null ? MISSING_PRICE_TEXT : format(stats.missingPrice);

  return (
    <section aria-labelledby="set-completion-stats" className="rounded-card border bg-card">
      <h2 id="set-completion-stats" className="sr-only">
        {t("setCompletion.title")}
      </h2>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2 md:px-2.5 md:py-1.5">
        <p className="flex items-baseline gap-x-2 tabular-nums">
          <span className="text-lg font-semibold md:text-base">
            {t("setCompletion.percent", { percent: formatCompletionPercent(stats.percent, i18n.language) })}
          </span>
          <span className="text-xs text-foreground/70">
            {t("setCompletion.cardsProgress", { owned: stats.ownedCount, total: stats.cardCount })}
          </span>
        </p>
        {isMobile && detailsButton}
        <div className="min-w-32 flex-1 max-md:basis-full">
          <Progress value={stats.ownedCount} max={stats.cardCount} decorative />
        </div>
        <ul className="grid grid-cols-3 gap-x-3 text-xs tabular-nums max-md:w-full md:flex md:items-center md:gap-x-4">
          <li className="flex min-w-0">
            {isComplete ? (
              <span className={SET_STATS_FIGURE_CLASS}>{missingFigure}</span>
            ) : (
              <button
                type="button"
                className={cn(SET_STATS_FIGURE_CLASS, SET_STATS_FIGURE_BUTTON_CLASS)}
                onClick={() => onShowMissing()}
              >
                {missingFigure}
                <span className="sr-only">{t("setCompletion.stats.showMissing")}</span>
              </button>
            )}
          </li>
          <li className={SET_STATS_FIGURE_CLASS}>
            <span className="font-semibold">
              {missingPrice}
              {stats.missingPrice !== null && stats.unpricedMissingCount > 0 && "+"}
            </span>
            <span className="text-foreground/70">{t("setCompletion.stats.cost")}</span>
          </li>
          <li className={SET_STATS_FIGURE_CLASS}>
            <span className="font-semibold">
              {stats.totalPrice > 0 ? format(stats.ownedPrice) : MISSING_PRICE_TEXT}
            </span>
            <span className="text-foreground/70">{t("setCompletion.stats.ownedValue")}</span>
          </li>
        </ul>
        {!isMobile && detailsButton}
      </div>
      <div
        id={SET_STATS_DETAILS_ID}
        hidden={!showsDetails}
        className="border-t px-3 py-2 md:px-2.5"
      >
        <ul className="flex flex-wrap gap-x-4 gap-y-1 pb-2 text-xs text-foreground/70 tabular-nums">
          {stats.totalPrice > 0 && (
            <li>
              {t("setCompletion.stats.wholeSet")}: {format(stats.totalPrice)}
            </li>
          )}
          <li>
            {t("setCompletion.stats.extraCopies")}: {stats.extraCopyCount}
          </li>
          {stats.unpricedMissingCount > 0 && (
            <li>{t("setCompletion.stats.unpriced", { count: stats.unpricedMissingCount })}</li>
          )}
        </ul>
        <div className="grid gap-x-6 gap-y-3 lg:auto-cols-fr lg:grid-flow-col">
          {stats.rarities.length > 1 && (
            <section aria-labelledby="set-completion-rarities" className="min-w-0">
              <h2 id="set-completion-rarities" className="font-heading text-sm font-semibold">
                {t("setCompletion.byRarity")}
              </h2>
              <ul>
                {stats.rarities.map((completion) => (
                  <li key={completion.rarity}>
                    <SetRarityProgress completion={completion} gameKey={gameKey} onShowMissing={onShowMissing} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {stats.mostValuableMissing.length > 0 && (
            <section aria-labelledby="set-completion-valuable" className="min-w-0">
              <h2 id="set-completion-valuable" className="font-heading text-sm font-semibold">
                {t("setCompletion.stats.mostValuableMissing")}
              </h2>
              <ul>
                {stats.mostValuableMissing.map(({ cardId, name, collectorNumber, imageSmall, marketPrice, copies }) => {
                  const { to, state } = cardLink(cardId);
                  return (
                    <li key={cardId}>
                      <Link to={to} state={state} className={cn(SET_STATS_ROW_CLASS, "items-center gap-2 text-xs")}>
                        <span className="aspect-[2.5/3.5] w-6 shrink-0 overflow-hidden rounded-sm bg-muted">
                          {imageSmall && <CardImage src={imageSmall} alt="" />}
                        </span>
                        <span className="min-w-0 truncate font-medium">{name}</span>
                        {collectorNumber && (
                          <span className="shrink-0 text-foreground/70 tabular-nums">#{collectorNumber}</span>
                        )}
                        {stats.copiesPerCard > 1 && (
                          <span className="shrink-0 text-foreground/70 tabular-nums">
                            {t("setCompletion.stats.copiesNeeded", { count: stats.copiesPerCard - copies })}
                          </span>
                        )}
                        <span className="ml-auto shrink-0 font-medium tabular-nums">
                          {marketPrice === null ? MISSING_PRICE_TEXT : format(marketPrice)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
