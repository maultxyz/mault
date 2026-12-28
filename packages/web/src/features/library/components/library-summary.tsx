import { MobileIconBadge } from "@/components/mobile-icon-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { orgOverviewQueryOptions } from "@/features/collections/api/org-overview";
import { useOrg } from "@/features/companies/api/use-organization";
import { widgetSummaryWithCollectionsQueryOptions } from "@/features/home/api/widget-summary";
import { ValueChangeText } from "@/features/library/components/value-change-text";
import { usePriceSource } from "@/hooks/use-price-source";
import { MOBILE_LIST_CLASS, MOBILE_LIST_ROW_CLASS } from "@/lib/constants/nav";
import { collectionReviewPath } from "@/lib/constants/scanner";
import { cn } from "@/lib/utils";
import { isPreviousDayYesterday, valueChangeOf } from "@magic-vault/shared";
import { IconChevronRight, IconHelpCircle } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function LibrarySummary() {
  const { t, i18n } = useTranslation("home");
  const { t: tScanner } = useTranslation("scanner");
  const { activeOrg } = useOrg();
  const { format } = usePriceSource();
  const overview = useQuery(orgOverviewQueryOptions(activeOrg?.id));
  const summary = useQuery(widgetSummaryWithCollectionsQueryOptions(activeOrg?.id));
  const locale = i18n.language;

  if (overview.isPending) {
    return (
      <div className={cn(MOBILE_LIST_CLASS, "gap-1.5 py-3")} role="status" aria-busy="true">
        <span className="sr-only">{t("a11y.loading", { ns: "common" })}</span>
        <Skeleton className="h-5.5 w-32" />
        <Skeleton className="h-3.5 w-44" />
      </div>
    );
  }
  const overviewData = overview.data;
  if (!overviewData) return null;
  const summaryData = summary.data;
  const valueChange = summaryData ? valueChangeOf(summaryData.all, format, locale) : null;
  const change = valueChange?.direction === "flat" ? null : valueChange;
  const previousDay = summaryData?.all.previousDay;
  const changeCaption = !previousDay
    ? ""
    : isPreviousDayYesterday(previousDay)
      ? t("hero.sinceYesterday")
      : t("hero.sinceDate", {
          date: new Date(`${previousDay}T00:00:00Z`).toLocaleDateString(locale, {
            month: "short",
            day: "numeric",
            timeZone: "UTC",
          }),
        });
  const reviewCount = summaryData?.review.needsReviewCount ?? 0;
  const firstReviewCard = summaryData?.review.cards[0];
  const details = [
    tScanner("cardCount", { count: overviewData.cardCount }),
    overviewData.scansToday > 0 ? t("library.scannedToday", { count: overviewData.scansToday }) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className={MOBILE_LIST_CLASS}>
      <div className="flex min-h-12 flex-col justify-center gap-0.5 py-2">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <span className="text-lg font-semibold tabular-nums">
            {overviewData.isValuePending ? t("hero.valueCalculating") : format(overviewData.totalValue)}
          </span>
          <span className="text-xs text-foreground/70 tabular-nums">{details}</span>
        </p>
        {change && <ValueChangeText change={change} caption={changeCaption} />}
      </div>
      {reviewCount > 0 && firstReviewCard && (
        <Link to={collectionReviewPath(firstReviewCard.collectionGuid, true)} className={MOBILE_LIST_ROW_CLASS}>
          <MobileIconBadge tone="warning">
            <IconHelpCircle aria-hidden="true" />
          </MobileIconBadge>
          <span className="min-w-0 flex-1 truncate">{t("review.title", { count: reviewCount })}</span>
          <IconChevronRight aria-hidden="true" className="size-4 shrink-0 text-foreground/70" />
        </Link>
      )}
    </div>
  );
}
