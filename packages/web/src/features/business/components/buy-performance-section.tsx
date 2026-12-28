import { CompactPrice } from "@/components/compact-value";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { StatGroup } from "@/components/stat-group";
import { SkeletonStatus } from "@/components/skeleton-status";
import { StatGroupSkeleton } from "@/components/stat-group-skeleton";
import { buyPerformanceQueryOptions } from "@/features/business/api/business";
import { usePriceSource } from "@/hooks/use-price-source";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { INTAKE_PERFORMANCE_GRID_CLASS, salesPath } from "@/lib/constants/business";
import type { BuyPerformanceSectionProps } from "@/lib/interfaces/business";
import { formatCompactNumber } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function BuyPerformanceSection({ lot }: BuyPerformanceSectionProps) {
  const { t, i18n } = useTranslation("business");
  const { format } = usePriceSource();
  const isMobile = useIsMobile();
  const performance = useQuery(buyPerformanceQueryOptions(lot.guid, true));

  if (performance.isPending) {
    return (
      <SkeletonStatus>
        <StatGroupSkeleton tiles={6} gridClassName={INTAKE_PERFORMANCE_GRID_CLASS} hasDetails />
      </SkeletonStatus>
    );
  }
  if (performance.isError || !performance.data) {
    return (
      <LoadErrorCallout
        message={t("errors.loadFailed")}
        onRetry={() => void performance.refetch()}
      />
    );
  }
  const data = performance.data;
  if (isMobile && data.soldCount === 0) return null;
  const toSales = data.soldCount > 0 ? salesPath(lot.guid) : undefined;

  return (
    <StatGroup
      heading={t("intake.performance.heading")}
      dataTour="intake-performance"
      gridClassName={INTAKE_PERFORMANCE_GRID_CLASS}
      isCompactOnPhones
      tiles={[
        {
          key: "paid",
          label:
            lot.sourceType === "customer" && lot.payoutMethod
              ? t(`intake.performance.paidIn.${lot.payoutMethod}`)
              : t("intake.performance.paid"),
          value: data.paidTotal == null ? null : <CompactPrice value={data.paidTotal} />,
          detail:
            lot.marketTotal == null
              ? undefined
              : t("intake.performance.paidDetail", { value: format(lot.marketTotal) }),
        },
        {
          key: "sold",
          to: toSales,
          label: t("intake.performance.sold"),
          value: t("intake.performance.soldOf", {
            sold: formatCompactNumber(data.soldCount, i18n.language),
            total: formatCompactNumber(data.cardCount, i18n.language),
          }),
        },
        {
          key: "revenue",
          to: toSales,
          label: t("intake.performance.revenue"),
          value: <CompactPrice value={data.revenue} />,
        },
        {
          key: "profit",
          label: t("intake.performance.profit"),
          value: <CompactPrice value={data.profit} />,
          detail: t("intake.performance.profitDetail", { cost: format(data.costOfSold) }),
        },
        {
          key: "paidBack",
          label: t("intake.performance.paidBack"),
          value:
            data.returnPercent == null
              ? null
              : t("intake.performance.percent", { value: data.returnPercent }),
          detail: t("intake.performance.paidBackDetail"),
        },
        {
          key: "remaining",
          label: t("intake.performance.remaining"),
          value: data.remainingCount,
          detail: t("intake.performance.remainingDetail", {
            value: format(data.remainingSellValue),
          }),
        },
      ]}
    />
  );
}
