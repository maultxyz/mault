import { BUSINESS_AGING_STOCK_DAYS, BUSINESS_OVERVIEW_SALES_DAYS, STATS_DEFAULT_RANGE } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { IconBadge } from "@/components/ui/icon-badge";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { Surface } from "@/components/ui/surface";
import { inventoryMarginQueryOptions } from "@/features/business/api/business";
import { useMobileSellingToolsEnabled } from "@/features/business/api/use-mobile-selling-tools-enabled";
import { MarketplaceListingTiles } from "@/features/business/components/marketplace-listing-tiles";
import { formatOverviewDay } from "@/features/business/lib/format-overview-day";
import { statsQueryOptions } from "@/features/stats/api/stats";
import { AreaChart } from "@/features/stats/components/area-chart";
import { useCompactCount } from "@/hooks/use-compact-count";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import { STOCK_VALUE_CHART_MIN_POINTS } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { LIST_ROW_ICON_SIZE } from "@/lib/constants/ui";
import type { BusinessOverviewStockProps } from "@/lib/interfaces/business";

export function BusinessOverviewStock({ overview, canViewCosts, onOpenIntakes }: BusinessOverviewStockProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const orgId = useActiveOrgId();
  const compactCount = useCompactCount();
  const { format, formatCompact } = usePricing();
  const showsStockStats = useMobileSellingToolsEnabled() && canViewCosts;
  const margin = useQuery(inventoryMarginQueryOptions(orgId, canViewCosts));
  const stockStats = useQuery({
    ...statsQueryOptions(orgId, STATS_DEFAULT_RANGE, null),
    enabled: !!orgId && showsStockStats,
  });
  const { workflow } = overview;
  const { openCardCount } = overview.intake;
  const formatPercent = (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
  const stockTotals = showsStockStats ? stockStats.data?.totals : undefined;
  const valueHistory = showsStockStats ? (stockStats.data?.valueHistory ?? []) : [];
  const costedMargin = canViewCosts && margin.data?.costedCount ? margin.data : null;
  const listingReadiness = workflow ? undefined : overview.listingReadiness;
  const listedMarketplaces = workflow
    ? []
    : (overview.marketplaceListings ?? []).filter((listings) => listings.listedCardCount > 0);
  const hasTiles =
    !!stockTotals || !!costedMargin || !!workflow || !!listingReadiness || listedMarketplaces.length > 0;

  return (
    <>
      {hasTiles ? (
        <StatGroup heading={t("business.overview.stock.heading")}>
          {stockTotals ? (
            <StatTile
              icon="coins"
              tone="value"
              label={t("business.overview.stock.value")}
              value={formatCompact(stockTotals.totalValue)}
              exactValue={format(stockTotals.totalValue)}
              hint={t("business.overview.cards", { count: stockTotals.cardCount })}
              onPress={() => router.push("/stats")}
            />
          ) : null}
          {costedMargin ? (
            <>
              <StatTile
                icon="storage"
                tone="activity"
                label={t("business.overview.margin.costBasis")}
                value={formatCompact(costedMargin.costBasis)}
                exactValue={format(costedMargin.costBasis)}
                hint={t("business.overview.cards", { count: costedMargin.costedCount })}
              />
              <StatTile
                icon="sparkles"
                tone="value"
                label={t("business.overview.margin.unrealizedProfit")}
                value={formatCompact(costedMargin.unrealizedProfit)}
                exactValue={format(costedMargin.unrealizedProfit)}
                hint={
                  costedMargin.marginPercent != null
                    ? t("business.overview.stock.profitIfSoldMargin", { percent: formatPercent(costedMargin.marginPercent) })
                    : t("business.overview.margin.sellValueHint", { value: format(costedMargin.sellValueOfCosted) })
                }
              />
            </>
          ) : null}
          {workflow ? (
            <>
              <StatTile
                icon="collections"
                tone="cards"
                label={t("business.overview.stock.inStock")}
                {...compactCount(workflow.stockCardCount)}
                secondaryHint={
                  openCardCount > 0 ? t("business.overview.stock.inStockIntake", { count: openCardCount }) : undefined
                }
              />
              <StatTile
                icon="clock"
                tone={workflow.agingCardCount > 0 ? "attention" : undefined}
                label={t("business.overview.stock.aging")}
                {...compactCount(workflow.agingCardCount)}
                secondaryHint={t("business.overview.stock.agingDetail", { days: BUSINESS_AGING_STOCK_DAYS })}
              />
              <StatTile
                icon="download"
                tone="activity"
                label={t("business.overview.stock.bought", { days: BUSINESS_OVERVIEW_SALES_DAYS })}
                {...compactCount(workflow.bought.cardCount)}
                onPress={onOpenIntakes}
                secondaryHint={[
                  workflow.bought.paidTotal === null
                    ? null
                    : t("business.overview.stock.boughtPaid", { paid: format(workflow.bought.paidTotal) }),
                  t("business.overview.stock.boughtIntakes", { count: workflow.bought.intakeCount }),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              />
            </>
          ) : null}
          {listingReadiness ? (
            <StatTile
              icon="flag"
              tone="cards"
              label={t("business.overview.tiles.readyToList")}
              {...compactCount(listingReadiness.readyCardCount)}
              hint={t("business.overview.tiles.notReadyToList", { count: listingReadiness.notReadyCardCount })}
            />
          ) : null}
          <MarketplaceListingTiles listings={listedMarketplaces} />
        </StatGroup>
      ) : null}
      {valueHistory.length >= STOCK_VALUE_CHART_MIN_POINTS ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("business.overview.stock.chartTitle")} />
          <Surface>
            <AreaChart
              tone="value"
              accessibilityLabel={t("business.overview.stock.chartTitle")}
              data={valueHistory.map((point) => ({
                key: point.day,
                label: formatOverviewDay(point.day, locale),
                value: point.marketValue,
              }))}
              formatValue={format}
              formatAxisValue={formatCompact}
            />
          </Surface>
        </View>
      ) : null}
      {canViewCosts && margin.isError ? (
        <ListGroup>
          <ListRow
            leading={<IconBadge name="error" tone="destructive" size={LIST_ROW_ICON_SIZE} />}
            title={t("business.overview.stock.loadFailed")}
            actionLabel={t("recovery.retry")}
            disabled={margin.isRefetching}
            onPress={() => void margin.refetch()}
          />
        </ListGroup>
      ) : null}
    </>
  );
}
