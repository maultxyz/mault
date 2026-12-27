import { CompactPrice } from "@/components/compact-value";
import { StatGroup } from "@/components/stat-group";
import { BusinessSalesChart } from "@/features/business/components/business-overview-charts";
import { BusinessOverviewTileValue } from "@/features/business/components/business-overview-tile-value";
import { BusinessRecentSales } from "@/features/business/components/business-recent-sales";
import { BusinessSalesChannelMix } from "@/features/business/components/business-sales-channel-mix";
import { formatPercent } from "@/features/business/lib/format";
import { usePriceSource } from "@/hooks/use-price-source";
import {
  BUSINESS_OVERVIEW_PANEL_GRID_CLASS,
  BUSINESS_OVERVIEW_STAT_GRID_CLASS,
  SALES_PATH,
} from "@/lib/constants/business";
import type { BusinessOverviewSectionProps } from "@/lib/interfaces/business";
import type { StatGroupTile } from "@/lib/interfaces/stat-group";
import { cn } from "@/lib/utils";
import { BUSINESS_OVERVIEW_SALES_DAYS, salesMarginPercent } from "@magic-vault/shared";
import { IconCards, IconClock, IconCoins, IconPercentage, IconRepeat, IconTrendingUp } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function BusinessOverviewPerformance({ overview }: BusinessOverviewSectionProps) {
  const { t, i18n } = useTranslation("business");
  const { format } = usePriceSource();
  const { sales, salesChannels, workflow } = overview;
  const previous = workflow?.previousSales;
  const moneyText = (value: number | null | undefined) => (value == null ? "" : format(value));
  const hasCosts = sales.costedCount > 0 && sales.costOfSold !== null;

  const tiles: StatGroupTile[] = [
    ...(sales.total !== null
      ? [
          {
            key: "revenue",
            icon: IconCoins,
            tone: "value" as const,
            to: SALES_PATH,
            label: t("overview.tiles.revenue"),
            value: (
              <BusinessOverviewTileValue
                value={sales.total}
                previous={previous?.total}
                previousText={moneyText(previous?.total)}
              >
                <CompactPrice value={sales.total} />
              </BusinessOverviewTileValue>
            ),
          },
        ]
      : []),
    ...(sales.profit !== null
      ? [
          {
            key: "profit",
            icon: IconTrendingUp,
            tone: "value" as const,
            to: SALES_PATH,
            label: t("overview.tiles.profit"),
            value: hasCosts ? (
              <BusinessOverviewTileValue
                value={sales.profit}
                previous={previous?.profit}
                previousText={moneyText(previous?.profit)}
              >
                <CompactPrice value={sales.profit} />
              </BusinessOverviewTileValue>
            ) : (
              "-"
            ),
            detail:
              !hasCosts && sales.cardCount > 0 ? t("overview.tiles.profitNoCosts") : undefined,
          },
          {
            key: "margin",
            icon: IconPercentage,
            tone: "value" as const,
            label: t("overview.tiles.margin"),
            value: hasCosts
              ? formatPercent(salesMarginPercent(sales.profit, sales.costOfSold ?? 0) / 100)
              : "-",
            detail: hasCosts
              ? t("overview.tiles.marginCards", {
                  costed: sales.costedCount,
                  sold: sales.cardCount,
                })
              : undefined,
          },
        ]
      : []),
    {
      key: "soldCards",
      icon: IconCards,
      tone: "cards" as const,
      to: SALES_PATH,
      label: t("overview.tiles.soldCards"),
      value: (
        <BusinessOverviewTileValue
          value={sales.cardCount}
          previous={previous?.cardCount}
          previousText={previous?.cardCount.toLocaleString(i18n.language) ?? ""}
        >
          <span>{sales.cardCount.toLocaleString(i18n.language)}</span>
        </BusinessOverviewTileValue>
      ),
    },
    ...(workflow
      ? [
          {
            key: "sellThrough",
            icon: IconRepeat,
            tone: "activity" as const,
            label: t("overview.tiles.sellThrough"),
            value:
              workflow.sellThroughPercent === null
                ? "-"
                : formatPercent(workflow.sellThroughPercent / 100),
            detail: t("overview.tiles.sellThroughDetail"),
          },
          {
            key: "averageDaysToSell",
            icon: IconClock,
            tone: "activity" as const,
            label: t("overview.tiles.averageDaysToSell"),
            value:
              workflow.averageDaysToSell === null
                ? "-"
                : t("overview.tiles.days", {
                    count: workflow.averageDaysToSell,
                    value: workflow.averageDaysToSell.toLocaleString(i18n.language),
                  }),
            detail: t("overview.tiles.averageDaysToSellDetail"),
          },
        ]
      : []),
  ];
  const panelCount = 1 + (salesChannels ? 1 : 0) + (workflow ? 1 : 0);

  return (
    <div data-tour="business-sales" className="flex flex-col gap-3 md:gap-2">
      <StatGroup
        heading={t("overview.tiles.lastDays", { days: BUSINESS_OVERVIEW_SALES_DAYS })}
        prominent
        gridClassName={BUSINESS_OVERVIEW_STAT_GRID_CLASS[tiles.length]}
        tiles={tiles}
      />
      <div className={cn("grid gap-3 md:gap-2", BUSINESS_OVERVIEW_PANEL_GRID_CLASS[panelCount])}>
        <BusinessSalesChart sales={sales} />
        {salesChannels && <BusinessSalesChannelMix channels={salesChannels} />}
        {workflow && <BusinessRecentSales sales={workflow.recentSales} />}
      </div>
    </div>
  );
}
