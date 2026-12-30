import { StatCell } from "@/components/stat-cell";
import { Button } from "@/components/ui/button";
import { WrappedStoryDialog } from "@/features/cards/components/wrapped-story-dialog";
import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import { usePriceSource } from "@/hooks/use-price-source";
import { formatElapsed } from "@/lib/format";
import type { MobileSessionStatsProps } from "@/lib/interfaces/scanner";
import {
  buildWrappedSlides,
  hasWrappedStory,
  MISSING_PRICE_TEXT,
  rarityHexColor,
  rarityLabel,
  summarizeScanSessionRecap,
} from "@magic-vault/shared";
import { IconSparkles } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function MobileSessionStats({ entries, gameKey, collectionName }: MobileSessionStatsProps) {
  const { t } = useTranslation("scanner");
  const { priceOf, format } = usePriceSource();
  const { activeOrg } = useOrg();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(activeOrg?.id));
  const [summaryOpen, setSummaryOpen] = useState(false);
  const recap = useMemo(
    () =>
      summarizeScanSessionRecap(
        entries,
        ({ card, isFoil, foilType, stamp, condition }) =>
          card ? priceOf(card, { isFoil, foilType, stamp }, condition) : null,
        (rarity) => ({ label: rarityLabel(rarity), bg: rarityHexColor(rarity, gameKey) }),
        gameKey,
      ),
    [entries, priceOf, gameKey],
  );
  const slides = useMemo(
    () =>
      buildWrappedSlides(
        recap.stats,
        recap.activeMs,
        Math.max(0, recap.scanCount - 1),
        orgSettings?.sessionWrappedEnabled ?? true,
      ),
    [recap, orgSettings?.sessionWrappedEnabled],
  );
  const { stats } = recap;
  const cells = [
    {
      label: t("mobileScan.stats.value"),
      value: stats?.hasPricing ? format(stats.totalValue) : MISSING_PRICE_TEXT,
    },
    {
      label: t("mobileScan.stats.pace"),
      value: recap.cardsPerHour != null ? String(recap.cardsPerHour) : MISSING_PRICE_TEXT,
    },
    { label: t("mobileScan.stats.unique"), value: String(stats?.uniqueCount ?? 0) },
    { label: t("mobileScan.stats.unmatched"), value: String(recap.unmatchedCount) },
  ];

  return (
    <section aria-label={t("mobileScan.stats.title")} className="flex shrink-0 flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        {cells.map((cell) => (
          <StatCell key={cell.label} {...cell} className="rounded-lg bg-foreground/6" />
        ))}
      </div>
      {recap.topCards.length > 0 && (
        <div className="rounded-lg bg-foreground/6 p-3">
          <h3 className="mb-1 text-xs text-foreground/70">{t("mobileScan.stats.topCards")}</h3>
          <ol className="flex flex-col gap-1">
            {recap.topCards.map(({ scanIndex, card, price }) => (
              <li key={scanIndex} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate">{card.name}</span>
                <span className="shrink-0 font-semibold tabular-nums">{format(price)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {hasWrappedStory(slides) && (
        <Button variant="secondary" onClick={() => setSummaryOpen(true)}>
          <IconSparkles />
          {t("mobileScan.stats.openSummary")}
        </Button>
      )}
      <WrappedStoryDialog
        open={summaryOpen}
        onOpenChange={setSummaryOpen}
        slides={slides}
        collectionName={collectionName}
        outroTitle={t("mobileScan.stats.openSummary")}
        outro={
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: t("mobileScan.stats.cards"), value: String(recap.scanCount) },
                { label: t("mobileScan.stats.duration"), value: formatElapsed(recap.activeMs) },
                ...cells,
              ].map((cell) => (
                <StatCell key={cell.label} {...cell} className="rounded-lg bg-foreground/6" />
              ))}
            </div>
            <Button onClick={() => setSummaryOpen(false)}>{t("mobileScan.stats.done")}</Button>
          </div>
        }
      />
    </section>
  );
}
