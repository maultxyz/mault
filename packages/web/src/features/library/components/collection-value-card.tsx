import { Skeleton } from "@/components/ui/skeleton";
import { PriceHistorySparkline } from "@/features/cards/components/price-history-sparkline";
import { formatPriceHistoryDay } from "@/features/cards/lib/price-history-day";
import { useOrg } from "@/features/companies/api/use-organization";
import { widgetSummaryWithCollectionsQueryOptions } from "@/features/home/api/widget-summary";
import { ValueChangeText } from "@/features/library/components/value-change-text";
import { usePriceSource } from "@/hooks/use-price-source";
import { COLLECTION_HEADER_VALUE_SPARKLINE } from "@/lib/constants/library";
import type { CollectionValueCardProps } from "@/lib/interfaces/library";
import { utcDayOf, valueChangeOf } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

export function CollectionValueCard({ collectionGuid }: CollectionValueCardProps) {
  const { t, i18n } = useTranslation("home");
  const { t: tCommon } = useTranslation("common");
  const { activeOrg } = useOrg();
  const { format } = usePriceSource();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const titleId = useId();
  const summary = useQuery(widgetSummaryWithCollectionsQueryOptions(activeOrg?.id));
  const title = t("library.valueCard.title");
  const { width, height } = COLLECTION_HEADER_VALUE_SPARKLINE;

  if (summary.isPending) {
    return (
      <div role="status" aria-busy="true" className="flex items-center gap-2 rounded-lg bg-card px-2 py-1 max-md:hidden">
        <span className="sr-only">{tCommon("a11y.loading")}</span>
        <div className="flex flex-col gap-1">
          <Skeleton className="h-4 w-16 rounded-sm" />
          <Skeleton className="h-3 w-12 rounded-sm" />
        </div>
        <Skeleton className="rounded-sm" style={{ width, height }} />
      </div>
    );
  }

  const trend = summary.data?.collections.find((collection) => collection.guid === collectionGuid);
  if (!trend) return null;

  const today = utcDayOf(new Date());
  const points = [
    ...trend.valueHistory.filter((point) => point.day < today),
    { day: today, totalValue: trend.totalValue },
  ];
  const lastIndex = points.length - 1;
  const shownIndex = Math.min(selectedIndex ?? lastIndex, lastIndex);
  const shownPoint = points[shownIndex];
  const shownDayLabel = formatPriceHistoryDay(shownPoint.day, i18n.language);
  const change = valueChangeOf(trend, format, i18n.language);
  const isScrubbing = shownIndex !== lastIndex;

  return (
    <section aria-labelledby={titleId} className="flex items-center gap-2 rounded-lg bg-card px-2 py-1 max-md:hidden">
      <h2 id={titleId} className="sr-only">
        {title}
      </h2>
      <div className="flex min-w-0 flex-col">
        <span className="text-sm font-semibold tabular-nums">{format(shownPoint.totalValue)}</span>
        {isScrubbing ? (
          <span className="text-xs text-foreground/70">{shownDayLabel}</span>
        ) : change && change.direction !== "flat" ? (
          <ValueChangeText change={change} />
        ) : (
          <span className="text-xs text-foreground/70">{t("library.noChange")}</span>
        )}
      </div>
      {points.length > 1 && (
        <PriceHistorySparkline
          values={points.map((point) => point.totalValue)}
          selectedIndex={shownIndex}
          onSelectedIndexChange={setSelectedIndex}
          ariaLabel={title}
          ariaValueText={`${shownDayLabel}: ${format(shownPoint.totalValue)}`}
          dimensions={COLLECTION_HEADER_VALUE_SPARKLINE}
        />
      )}
    </section>
  );
}
