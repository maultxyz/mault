import {
  BUSINESS_OVERVIEW_SALES_DAYS,
  formatCompactNumber,
  MISSING_PRICE_TEXT,
  percentChange,
  salesMarginPercent,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { Surface } from "@/components/ui/surface";
import { BusinessSalesChannelMix } from "@/features/business/components/business-sales-channel-mix";
import { formatOverviewDay } from "@/features/business/lib/format-overview-day";
import { AreaChart } from "@/features/stats/components/area-chart";
import { useCompactCount } from "@/hooks/use-compact-count";
import { usePricing } from "@/hooks/use-pricing";
import { SPACING } from "@/lib/constants/theme";
import type { BusinessOverviewSalesProps } from "@/lib/interfaces/business";

export function BusinessOverviewSales({ overview, canViewCosts, onOpenSales }: BusinessOverviewSalesProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const compactCount = useCompactCount();
  const { format, formatCompact } = usePricing();
  const { sales, workflow } = overview;
  const showsRevenue = sales.total != null;
  const formatDecimal = (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
  const previous = workflow?.previousSales;
  const showsSoldCards = !!workflow || !showsRevenue;
  const hasCosts = sales.costedCount > 0 && sales.costOfSold !== null;
  const notAvailable = { value: MISSING_PRICE_TEXT, exactValue: t("business.buy.performance.notAvailable") };
  const money = (value: number) => ({ value: formatCompact(value), exactValue: format(value) });
  const comparison = (current: number, before: number | null | undefined, formatValue: (value: number) => string) => {
    if (before == null) return null;
    const change = percentChange(current, before);
    const beforeText = t("business.overview.tiles.before", { value: formatValue(before) });
    if (change === null) return { hint: beforeText };
    const direction = change > 0 ? "up" : change < 0 ? "down" : "flat";
    return {
      hint: t(`business.overview.tiles.${direction}`, { percent: `${formatDecimal(Math.abs(change))}%` }),
      secondaryHint: beforeText,
    };
  };

  return (
    <>
      <View style={{ gap: SPACING.md }}>
        <StatGroup heading={t("business.overview.sales.heading", { days: BUSINESS_OVERVIEW_SALES_DAYS })}>
          {sales.total != null ? (
            <StatTile
              icon="stats"
              tone="value"
              label={t("business.overview.tiles.revenue")}
              onPress={onOpenSales}
              {...money(sales.total)}
              {...(comparison(sales.total, previous?.total, format) ?? {
                hint: t("business.overview.tiles.soldCount", {
                  cards: t("business.overview.cards", { count: sales.cardCount }),
                }),
              })}
            />
          ) : null}
          {canViewCosts && sales.profit != null ? (
            <>
              <StatTile
                icon="trophy"
                tone="value"
                label={t("business.overview.tiles.profit")}
                onPress={onOpenSales}
                {...(hasCosts ? money(sales.profit) : notAvailable)}
                {...(hasCosts
                  ? (comparison(sales.profit, previous?.profit, format) ?? {
                      hint: t("business.overview.tiles.costOfSold", { value: format(sales.costOfSold ?? 0) }),
                    })
                  : { secondaryHint: t("business.overview.tiles.profitNoCosts") })}
              />
              {hasCosts ? (
                <StatTile
                  icon="coins"
                  tone="value"
                  label={t("business.overview.tiles.margin")}
                  value={`${formatDecimal(salesMarginPercent(sales.profit, sales.costOfSold ?? 0))}%`}
                  secondaryHint={t("business.overview.tiles.marginCards", {
                    costed: sales.costedCount,
                    sold: sales.cardCount,
                  })}
                />
              ) : null}
            </>
          ) : null}
          {showsSoldCards ? (
            <StatTile
              icon="store"
              tone="cards"
              label={t("business.overview.tiles.soldCards")}
              onPress={onOpenSales}
              {...compactCount(sales.cardCount)}
              {...(comparison(sales.cardCount, previous?.cardCount, (value) => value.toLocaleString(locale)) ?? {
                hint: t("business.overview.tiles.perDay", {
                  count: Math.round((sales.cardCount / BUSINESS_OVERVIEW_SALES_DAYS) * 10) / 10,
                }),
              })}
            />
          ) : null}
          {workflow ? (
            <>
              <StatTile
                icon="transfer"
                tone="activity"
                label={t("business.overview.tiles.sellThrough")}
                {...(workflow.sellThroughPercent === null
                  ? notAvailable
                  : { value: `${formatDecimal(workflow.sellThroughPercent)}%` })}
                secondaryHint={t("business.overview.tiles.sellThroughDetail")}
              />
              <StatTile
                icon="clock"
                tone="activity"
                label={t("business.overview.tiles.averageDaysToSell")}
                {...(workflow.averageDaysToSell === null
                  ? notAvailable
                  : {
                      value: t("business.overview.tiles.days", {
                        count: workflow.averageDaysToSell,
                        value: formatDecimal(workflow.averageDaysToSell),
                      }),
                    })}
                secondaryHint={t("business.overview.tiles.averageDaysToSellDetail")}
              />
            </>
          ) : null}
        </StatGroup>
        <Surface>
          <AreaChart
            tone={showsRevenue ? "value" : "cards"}
            accessibilityLabel={t(`business.overview.sales.metrics.${showsRevenue ? "revenue" : "count"}`)}
            data={sales.history.map((day) => ({
              key: day.day,
              label: formatOverviewDay(day.day, locale),
              value: showsRevenue ? (day.revenue ?? 0) : day.cardCount,
            }))}
            formatValue={(value) => (showsRevenue ? format(value) : t("business.overview.cards", { count: value }))}
            formatAxisValue={(value) => (showsRevenue ? formatCompact(value) : formatCompactNumber(value, locale))}
            endLabel={t("business.overview.sales.today")}
          />
        </Surface>
      </View>
      {overview.salesChannels ? <BusinessSalesChannelMix channels={overview.salesChannels} /> : null}
    </>
  );
}
