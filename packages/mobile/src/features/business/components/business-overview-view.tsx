import {
  BUSINESS_OVERVIEW_SALES_DAYS,
  MANAPOOL_MARKETPLACE_KEY,
  MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
  STATS_DEFAULT_RANGE,
  marketplaceByKey,
  businessOverviewAttentionItems,
  formatCompactNumber,
  bulkJobLabel,
  bulkJobPercent,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { IconBadge } from "@/components/ui/icon-badge";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SectionHeader } from "@/components/ui/section-header";
import { Sheet } from "@/components/ui/sheet";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { Surface } from "@/components/ui/surface";
import {
  businessOverviewQueryOptions,
  inventoryMarginQueryOptions,
  marketplacePriceUpdatesQueryOptions,
} from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { statsQueryOptions } from "@/features/stats/api/stats";
import { useMobileSellingToolsEnabled } from "@/features/business/api/use-mobile-selling-tools-enabled";
import { useMobileCatchUpEnabled } from "@/features/org/api/use-mobile-catch-up-enabled";
import { shopCatalogsQueryOptions } from "@/features/business/api/shop-catalogs";
import { useMarketplacePriceUpdatesEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { BusinessOverviewSkeleton } from "@/features/business/components/business-overview-skeleton";
import { BusinessSalesChannelMix } from "@/features/business/components/business-sales-channel-mix";
import { useManapoolActions } from "@/features/integrations/api/use-manapool-actions";
import { AreaChart } from "@/features/stats/components/area-chart";
import { useCompactCount } from "@/hooks/use-compact-count";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import {
  BUSINESS_ATTENTION_ICONS,
  STOCK_VALUE_CHART_MIN_POINTS,
  BUSINESS_CATALOGS_VIEW,
  BUSINESS_OVERVIEW_BAND_GAP,
  BUSINESS_OVERVIEW_SECTION_GAP,
  BUSINESS_PRICING_PATH,
  BUSINESS_PRICING_SECTION,
  BUSINESS_SALES_VIEW,
  PRICING_UPDATES_TAB,
} from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { LIST_ROW_ICON_SIZE } from "@/lib/constants/ui";
import type { BusinessOverviewViewProps } from "@/lib/interfaces/business";

function formatSalesDay(day: string, locale: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function BusinessOverviewView({ onOpenView, onOpenReadyPicks }: BusinessOverviewViewProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const orgId = useActiveOrgId();
  const compactCount = useCompactCount();
  const { format, formatCompact } = usePricing();
  const overview = useQuery(businessOverviewQueryOptions(orgId));
  const access = useQuery(businessAccessQueryOptions(orgId));
  const canViewCosts = !!access.data?.canViewCosts;
  const margin = useQuery(inventoryMarginQueryOptions(orgId, canViewCosts));
  const isSellingToolsEnabled = useMobileSellingToolsEnabled();
  const stockStats = useQuery({
    ...statsQueryOptions(orgId, STATS_DEFAULT_RANGE, null),
    enabled: !!orgId && canViewCosts && isSellingToolsEnabled,
  });
  const valueHistory = isSellingToolsEnabled && canViewCosts ? (stockStats.data?.valueHistory ?? []) : [];
  const canManageCatalogs = !!access.data?.canManageSettings;
  const shopCatalogs = useQuery(shopCatalogsQueryOptions(orgId, canManageCatalogs));
  const isPriceUpdatesEnabled = useMarketplacePriceUpdatesEnabled() && canManageCatalogs;
  const priceUpdates = useQuery(marketplacePriceUpdatesQueryOptions(orgId, isPriceUpdatesEnabled));
  const isCatchUpEnabled = useMobileCatchUpEnabled();
  const [isListingSheetOpen, setIsListingSheetOpen] = useState(false);
  const data = overview.data;
  const formatPercent = (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);

  const manapool = useManapoolActions();
  const confirmManapoolListingCheck = () =>
    Alert.alert(t("settings.manapool.checkListings"), t("settings.manapool.checkListingsDescription"), [
      { text: t("settings.manapool.cancel"), style: "cancel" },
      { text: t("settings.manapool.checkListings"), onPress: () => manapool.checkListings.mutate() },
    ]);
  if (overview.isPending) return <BusinessOverviewSkeleton />;
  if (overview.isError || !data) {
    return (
      <QueryErrorState
        title={t("business.loadFailed")}
        error={overview.error}
        onRetry={() => void overview.refetch()}
        isRetrying={overview.isRefetching}
      />
    );
  }

  const { intake, picks, sales } = data;
  const attention = businessOverviewAttentionItems(data, priceUpdates.data?.totalUpdateCount ?? 0);
  const showsRevenue = sales.total != null;
  const costedMargin = canViewCosts && margin.data?.costedCount ? margin.data : null;
  const listedMarketplaces = (data.marketplaceListings ?? []).filter((listings) => listings.listedCardCount > 0);
  const stockTotals = isSellingToolsEnabled && canViewCosts ? stockStats.data?.totals : undefined;
  const stockTileCount = (stockTotals ? 1 : 0) + (costedMargin ? 2 : 0) + (data.listingReadiness ? 1 : 0) + listedMarketplaces.length;
  const listingCollections = data.listingReadiness?.collections ?? [];
  const catalogs = canManageCatalogs ? (shopCatalogs.data ?? []) : [];
  const showsSetup = listingCollections.length > 0 || catalogs.length > 0 || shopCatalogs.isError;

  return (
    <View style={{ gap: BUSINESS_OVERVIEW_BAND_GAP }}>
      <View style={{ gap: BUSINESS_OVERVIEW_SECTION_GAP }}>
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("business.overview.todo.heading")} />
          <ListGroup>
            {attention.length > 0 ? (
              attention.map((item) => (
                <ListRow
                  key={item.key}
                  leading={<IconBadge name={BUSINESS_ATTENTION_ICONS[item.key]} tone="warning" size={LIST_ROW_ICON_SIZE} />}
                  title={t(`business.overview.attention.${item.key}.title`, { count: item.count })}
                  subtitle={t(`business.overview.attention.${item.key}.detail`, { count: item.count })}
                  subtitleNumberOfLines={2}
                  onPress={() =>
                    item.section === BUSINESS_PRICING_SECTION
                      ? router.push({ pathname: BUSINESS_PRICING_PATH, params: { tab: PRICING_UPDATES_TAB } })
                      : item.key === "readyToComplete" && isCatchUpEnabled
                        ? onOpenReadyPicks()
                        : onOpenView(item.section)
                  }
                />
              ))
            ) : (
              <ListRow
                leading={<IconBadge name="check" tone="success" size={LIST_ROW_ICON_SIZE} />}
                title={t("business.overview.attention.allClear.title")}
                subtitle={t("business.overview.attention.allClear.detail")}
              />
            )}
          </ListGroup>
        </View>
        {intake.latestOpenLots.length > 0 ? (
          <View style={{ gap: SPACING.sm }}>
            <SectionHeader title={t("business.views.intake")} />
            <ListGroup>
              {intake.latestOpenLots.map((lot) => (
                <ListRow
                  key={lot.guid}
                  icon="coins"
                  title={lot.customerName}
                  subtitle={
                    lot.bulkJob
                      ? lot.bulkJob.hasFailed
                        ? t("bulkJobs.stoppedHint")
                        : t("bulkJobs.counts", {
                            processed: lot.bulkJob.processedCount,
                            total: lot.bulkJob.totalCount,
                          })
                      : undefined
                  }
                  value={
                    lot.bulkJob?.hasFailed
                      ? t("bulkJobs.stopped")
                      : lot.bulkJob
                        ? t(`bulkJobs.status.${bulkJobLabel(lot.bulkJob)}`, {
                            percent: bulkJobPercent(lot.bulkJob),
                          })
                        : t("business.overview.cards", { count: lot.cardCount })
                  }
                  onPress={() => router.push({ pathname: "/business/intake/[guid]", params: { guid: lot.guid } })}
                />
              ))}
            </ListGroup>
          </View>
        ) : null}
        {picks.latestOpenPicks.length > 0 ? (
          <View style={{ gap: SPACING.sm }}>
            <SectionHeader title={t("business.views.picks")} />
            <ListGroup>
              {picks.latestOpenPicks.map((pick) => (
                <ListRow
                  key={pick.guid}
                  icon="checkAll"
                  title={pick.name}
                  value={t("business.overview.picks.progress", { picked: pick.picked, total: pick.quantity })}
                  onPress={() => router.push({ pathname: "/business/order/[guid]", params: { guid: pick.guid } })}
                />
              ))}
            </ListGroup>
          </View>
        ) : null}
      </View>

      <View style={{ gap: BUSINESS_OVERVIEW_SECTION_GAP }}>
        <View style={{ gap: SPACING.md }}>
          <StatGroup heading={t("business.overview.sales.heading", { days: BUSINESS_OVERVIEW_SALES_DAYS })}>
            {sales.total != null ? (
              <StatTile
                icon="stats"
                label={t("business.overview.tiles.revenue")}
                onPress={() => onOpenView(BUSINESS_SALES_VIEW)}
                value={formatCompact(sales.total)}
                exactValue={format(sales.total)}
                hint={t("business.overview.tiles.soldCount", { cards: t("business.overview.cards", { count: sales.cardCount }) })}
              />
            ) : (
              <StatTile
                icon="stats"
                label={t("business.overview.tiles.soldCards")}
                onPress={() => onOpenView(BUSINESS_SALES_VIEW)}
                {...compactCount(sales.cardCount)}
                hint={t("business.overview.tiles.perDay", {
                  count: Math.round((sales.cardCount / BUSINESS_OVERVIEW_SALES_DAYS) * 10) / 10,
                })}
              />
            )}
            {canViewCosts && sales.profit != null ? (
              <StatTile
                icon="trophy"
                label={t("business.overview.tiles.profit")}
                onPress={() => onOpenView(BUSINESS_SALES_VIEW)}
                value={formatCompact(sales.profit)}
                exactValue={format(sales.profit)}
                hint={
                  sales.costOfSold != null
                    ? t("business.overview.tiles.costOfSold", { value: format(sales.costOfSold) })
                    : undefined
                }
              />
            ) : null}
          </StatGroup>
          <Surface>
            <AreaChart
              accessibilityLabel={t(`business.overview.sales.metrics.${showsRevenue ? "revenue" : "count"}`)}
              data={sales.history.map((day) => ({
                key: day.day,
                label: formatSalesDay(day.day, locale),
                value: showsRevenue ? (day.revenue ?? 0) : day.cardCount,
              }))}
              formatValue={(value) => (showsRevenue ? format(value) : t("business.overview.cards", { count: value }))}
              formatAxisValue={(value) => (showsRevenue ? formatCompact(value) : formatCompactNumber(value, locale))}
              endLabel={t("business.overview.sales.today")}
            />
          </Surface>
        </View>
        {data.salesChannels ? <BusinessSalesChannelMix channels={data.salesChannels} /> : null}
        {stockTileCount > 0 ? (
          <StatGroup heading={t("business.overview.stock.heading")}>
            {stockTotals ? (
              <StatTile
                icon="coins"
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
                  label={t("business.overview.margin.costBasis")}
                  value={formatCompact(costedMargin.costBasis)}
                  exactValue={format(costedMargin.costBasis)}
                  hint={t("business.overview.cards", { count: costedMargin.costedCount })}
                />
                <StatTile
                  icon="sparkles"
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
            {data.listingReadiness ? (
              <StatTile
                icon="flag"
                label={t("business.overview.tiles.readyToList")}
                {...compactCount(data.listingReadiness.readyCardCount)}
                hint={t("business.overview.tiles.notReadyToList", { count: data.listingReadiness.notReadyCardCount })}
              />
            ) : null}
            {listedMarketplaces.map((listings) => (
              <StatTile
                key={listings.marketplace}
                icon="send"
                label={t("business.overview.tiles.marketplaceListed", {
                  marketplace: marketplaceByKey(listings.marketplace)?.name ?? listings.marketplace,
                })}
                {...compactCount(listings.listedCardCount)}
                hint={t("business.overview.tiles.marketplaceRecentlyListed", {
                  count: listings.recentlyListedCardCount,
                  hours: MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
                })}
                onPress={
                  listings.marketplace === MANAPOOL_MARKETPLACE_KEY &&
                  manapool.canUpload &&
                  !manapool.checkListings.isPending
                    ? confirmManapoolListingCheck
                    : undefined
                }
              />
            ))}
          </StatGroup>
        ) : null}
        {valueHistory.length >= STOCK_VALUE_CHART_MIN_POINTS ? (
          <View style={{ gap: SPACING.sm }}>
            <SectionHeader title={t("business.overview.stock.chartTitle")} />
            <Surface>
              <AreaChart
                accessibilityLabel={t("business.overview.stock.chartTitle")}
                data={valueHistory.map((point) => ({
                  key: point.day,
                  label: formatSalesDay(point.day, locale),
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
      </View>


      {showsSetup ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("business.overview.setup.heading")} />
          <ListGroup>
            {data.listingReadiness && listingCollections.length > 0 ? (
              <ListRow
                icon="collections"
                title={t("business.overview.listing.heading")}
                subtitle={t("business.overview.listing.collectionCounts", {
                  ready: data.listingReadiness.readyCardCount,
                  notReady: data.listingReadiness.notReadyCardCount,
                  listed: listingCollections.reduce((sum, collection) => sum + collection.listedCardCount, 0),
                })}
                onPress={() => setIsListingSheetOpen(true)}
              />
            ) : null}
            {canManageCatalogs && shopCatalogs.isError ? (
              <ListRow
                leading={<IconBadge name="error" tone="destructive" size={LIST_ROW_ICON_SIZE} />}
                title={t("business.overview.catalogs.loadFailed")}
                actionLabel={t("recovery.retry")}
                disabled={shopCatalogs.isRefetching}
                onPress={() => void shopCatalogs.refetch()}
              />
            ) : null}
            {catalogs.length > 0 ? (
              <ListRow
                icon="store"
                title={t("business.views.catalogs")}
                subtitle={t("business.overview.catalogs.summary", { count: catalogs.length })}
                onPress={() => onOpenView(BUSINESS_CATALOGS_VIEW)}
              />
            ) : null}
          </ListGroup>
        </View>
      ) : null}

      <Sheet
        visible={isListingSheetOpen}
        onClose={() => setIsListingSheetOpen(false)}
        title={t("business.overview.listing.heading")}
        description={t("business.overview.listing.description")}
      >
        <ListGroup>
          {listingCollections.map((collection) => (
            <ListRow
              key={collection.guid}
              title={collection.name}
              subtitle={t("business.overview.listing.collectionCounts", {
                ready: collection.readyCardCount,
                notReady: collection.notReadyCardCount,
                listed: collection.listedCardCount,
              })}
              onPress={() => {
                setIsListingSheetOpen(false);
                router.push({ pathname: "/collection/[guid]", params: { guid: collection.guid } });
              }}
            />
          ))}
        </ListGroup>
      </Sheet>
    </View>
  );
}
