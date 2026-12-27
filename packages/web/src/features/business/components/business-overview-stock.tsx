import { CompactPrice } from "@/components/compact-value";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { StatGroup } from "@/components/stat-group";
import { Skeleton } from "@/components/ui/skeleton";
import { inventoryMarginQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { BusinessInventoryValueChart } from "@/features/business/components/business-overview-charts";
import { BusinessOverviewListedPanel } from "@/features/business/components/business-overview-listed-panel";
import { statsReportQueryOptions } from "@/features/stats/api/stats";
import { usePriceSource } from "@/hooks/use-price-source";
import {
  BUSINESS_OVERVIEW_PANEL_GRID_CLASS,
  BUSINESS_OVERVIEW_STAT_GRID_CLASS,
  INTAKE_PATH,
} from "@/lib/constants/business";
import { STATS_PATH } from "@/lib/constants/stats";
import type { BusinessOverviewSectionProps } from "@/lib/interfaces/business";
import type { StatGroupTile } from "@/lib/interfaces/stat-group";
import { cn } from "@/lib/utils";
import {
  BUSINESS_AGING_STOCK_DAYS,
  BUSINESS_OVERVIEW_SALES_DAYS,
  STATS_DEFAULT_RANGE,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { IconCards, IconCoins, IconHourglass, IconShoppingBag, IconTrendingUp } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function BusinessOverviewStock({ overview }: BusinessOverviewSectionProps) {
  const { t } = useTranslation("business");
  const { format } = usePriceSource();
  const { orgId, access } = useBusinessAccess();
  const canViewCosts = access?.canViewCosts ?? false;
  const costReport = useQuery(
    statsReportQueryOptions(canViewCosts ? orgId : undefined, STATS_DEFAULT_RANGE, null),
  );
  const inventoryMargin = useQuery(inventoryMarginQueryOptions(orgId, canViewCosts));
  const { workflow } = overview;
  const { openCardCount } = overview.intake;
  const report =
    costReport.data?.costsVisible && costReport.data.totals.cardCount > 0 ? costReport.data : null;
  const isReportLoading = canViewCosts && costReport.isPending;
  const margin = inventoryMargin.data?.costedCount ? inventoryMargin.data : null;
  const isMarginLoading = isReportLoading || inventoryMargin.isPending;
  const stockCardCount = workflow?.stockCardCount ?? report?.totals.cardCount;
  const showsListed = !!overview.marketplaceListings || !!overview.listingReadiness;

  const tiles: StatGroupTile[] = [
    ...(isReportLoading || report
      ? [
          {
            key: "stockValue",
            icon: IconCoins,
            tone: "value" as const,
            to: STATS_PATH,
            label: t("overview.stock.value"),
            value: report ? (
              <CompactPrice value={report.totals.totalValue} />
            ) : (
              <Skeleton className="my-1 h-5 w-20" />
            ),
          },
          {
            key: "profitIfSold",
            icon: IconTrendingUp,
            tone: "value" as const,
            label: t("overview.stock.profitIfSold"),
            value: margin ? (
              <CompactPrice value={margin.unrealizedProfit} />
            ) : isMarginLoading ? (
              <Skeleton className="my-1 h-5 w-20" />
            ) : (
              "-"
            ),
            detail:
              margin?.marginPercent != null
                ? t("overview.stock.profitIfSoldMargin", { percent: margin.marginPercent })
                : margin || isMarginLoading
                  ? undefined
                  : t("overview.tiles.profitNoCosts"),
          },
        ]
      : []),
    ...(stockCardCount !== undefined || isReportLoading
      ? [
          {
            key: "inStock",
            icon: IconCards,
            tone: "cards" as const,
            to: STATS_PATH,
            label: t("overview.stock.inStock"),
            value: stockCardCount ?? <Skeleton className="my-1 h-5 w-20" />,
            detail:
              openCardCount > 0
                ? t("overview.stock.inStockIntake", { count: openCardCount })
                : undefined,
          },
        ]
      : []),
    ...(workflow
      ? [
          {
            key: "aging",
            icon: IconHourglass,
            tone: workflow.agingCardCount > 0 ? ("attention" as const) : undefined,
            label: t("overview.stock.aging"),
            value: workflow.agingCardCount,
            detail: t("overview.stock.agingDetail", { days: BUSINESS_AGING_STOCK_DAYS }),
          },
          {
            key: "bought",
            icon: IconShoppingBag,
            tone: "activity" as const,
            to: INTAKE_PATH,
            label: t("overview.stock.bought", { days: BUSINESS_OVERVIEW_SALES_DAYS }),
            value: workflow.bought.cardCount,
            detail: [
              workflow.bought.paidTotal === null
                ? null
                : t("overview.stock.boughtPaid", { paid: format(workflow.bought.paidTotal) }),
              t("overview.stock.boughtIntakes", { count: workflow.bought.intakeCount }),
            ]
              .filter(Boolean)
              .join(" · "),
          },
        ]
      : []),
  ];
  const panelCount = (report ? 1 : 0) + (showsListed ? 1 : 0);
  const hasFailed = canViewCosts && (inventoryMargin.isError || costReport.isError);
  if (tiles.length === 0 && panelCount === 0 && !hasFailed) return null;

  return (
    <div data-tour="business-stock" className="flex flex-col gap-3 md:gap-2">
      {tiles.length > 0 && (
        <StatGroup
          heading={t("overview.stock.heading")}
          prominent
          gridClassName={BUSINESS_OVERVIEW_STAT_GRID_CLASS[tiles.length]}
          tiles={tiles}
        />
      )}
      {hasFailed && (
        <LoadErrorCallout
          message={t("overview.stock.loadFailed")}
          onRetry={() => {
            if (inventoryMargin.isError) void inventoryMargin.refetch();
            if (costReport.isError) void costReport.refetch();
          }}
        />
      )}
      {panelCount > 0 && (
        <div className={cn("grid gap-3 md:gap-2", BUSINESS_OVERVIEW_PANEL_GRID_CLASS[panelCount])}>
          {report && <BusinessInventoryValueChart report={report} />}
          {showsListed && <BusinessOverviewListedPanel overview={overview} />}
        </div>
      )}
    </div>
  );
}
