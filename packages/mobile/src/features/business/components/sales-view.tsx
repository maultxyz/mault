import { copyConditionLanguageLabel, MISSING_PRICE_TEXT, SALES_REPORT_BUY_PARAM, type SaleRow } from "@magic-vault/shared";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { DayField } from "@/components/ui/day-field";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { IconButton } from "@/components/ui/icon-button";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { StatTileSkeleton } from "@/components/ui/stat-tile-skeleton";
import { TabStrip } from "@/components/ui/tab-strip";
import { fetchSalesReportCsv, intakeLotQueryOptions, salesReportQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { useMobileSellingToolsEnabled } from "@/features/business/api/use-mobile-selling-tools-enabled";
import { shareCsv } from "@/features/cards/lib/share-csv";
import { BusinessListSearch } from "@/features/business/components/business-list-search";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useCompactCount } from "@/hooks/use-compact-count";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import {
  BUSINESS_LIST_SEARCH_DEBOUNCE_MS,
  BUSINESS_LIST_SKELETON_ROWS,
  SALE_ACTION_CARD,
  SALE_ACTION_INTAKE,
  SALE_ACTION_PICK,
  SALES_CUSTOM_RANGE,
  SALES_CUSTOM_RANGE_INITIAL_DAYS,
  SALES_DEFAULT_RANGE,
  SALES_RANGE_DAYS,
  SALES_RANGES,
  SALES_RANGES_WITH_CUSTOM,
} from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import { isoDayFromDate } from "@/lib/dates";
import type { SaleRowItemProps, SalesRange, SalesReportFilter, SalesViewProps } from "@/lib/interfaces/business";

function localDayDaysAgo(days: number): string {
  const day = new Date();
  day.setDate(day.getDate() - (days - 1));
  return isoDayFromDate(day);
}

function SaleRowItem({ sale, showProfit, onOpenOptions }: SaleRowItemProps) {
  const { t, i18n } = useTranslation();
  const { format } = usePricing();
  const printing = [
    sale.setCode ? sale.setCode.toUpperCase() : null,
    sale.collectorNumber ? `#${sale.collectorNumber}` : null,
    copyConditionLanguageLabel(sale),
    sale.isFoil ? t("business.picks.walk.foil") : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const details = [
    new Date(sale.soldAt).toLocaleDateString(i18n.language, { dateStyle: "medium" }),
    sale.buyName ? t("business.sales.fromBuy", { name: sale.buyName }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const price = sale.salePrice != null ? format(sale.salePrice) : MISSING_PRICE_TEXT;
  const profit = showProfit && sale.profit != null ? t("business.sales.rowProfit", { amount: format(sale.profit) }) : null;
  const gameKey = sale.gameKey;
  return (
    <ListRow
      leading={<CardThumbnail imageUrl={sale.imageUrl} />}
      title={sale.cardName}
      subtitle={printing ? `${printing}\n${details}` : details}
      subtitleNumberOfLines={2}
      onPress={
        sale.buyGuid || sale.orderGuid
          ? onOpenOptions
          : gameKey
            ? () => router.push({ pathname: "/catalog-card", params: { id: sale.cardId, gameKey } })
            : undefined
      }
      right={
        <View
          accessible
          accessibilityLabel={[sale.salePrice != null ? price : t("trade.noPrice"), profit].filter(Boolean).join(", ")}
          style={{ alignItems: "flex-end", gap: SPACING.xs, flexShrink: 0 }}
        >
          <AppText weight="semibold" numberOfLines={1}>
            {price}
          </AppText>
          {profit ? (
            <AppText size="xs" tone="secondary" numberOfLines={1}>
              {profit}
            </AppText>
          ) : null}
        </View>
      }
    />
  );
}

export function SalesView({ buyGuid, onOpenPicks }: SalesViewProps) {
  const { t, i18n } = useTranslation();
  const orgId = useActiveOrgId();
  const compactCount = useCompactCount();
  const { format, formatCompact } = usePricing();
  const [range, setRange] = useState<SalesRange>(buyGuid ? "all" : SALES_DEFAULT_RANGE);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), BUSINESS_LIST_SEARCH_DEBOUNCE_MS);
  const isSellingToolsEnabled = useMobileSellingToolsEnabled();
  const { announce } = useBusinessAction();
  const [customFromDay, setCustomFromDay] = useState(() => localDayDaysAgo(SALES_CUSTOM_RANGE_INITIAL_DAYS));
  const [customToDay, setCustomToDay] = useState(() => localDayDaysAgo(1));
  const [optionsFor, setOptionsFor] = useState<SaleRow | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const isCustomRange = range === SALES_CUSTOM_RANGE;
  const days = isCustomRange ? null : SALES_RANGE_DAYS[range];
  const presetFromDay = useMemo(() => (days == null ? null : localDayDaysAgo(days)), [days]);
  const filter: SalesReportFilter = {
    fromDay: isCustomRange ? customFromDay : presetFromDay,
    toDay: isCustomRange ? customToDay : null,
    buyGuid,
    search: debouncedSearch,
  };
  const exportSales = async () => {
    setIsExporting(true);
    try {
      await shareCsv(await fetchSalesReportCsv(filter), `sales-${filter.fromDay ?? "all"}-${filter.toDay ?? localDayDaysAgo(1)}.csv`);
    } catch {
      announce(t("business.sales.exportFailed"), "destructive");
    } finally {
      setIsExporting(false);
    }
  };
  const access = useQuery(businessAccessQueryOptions(orgId));
  const showProfit = !!access.data?.canViewCosts;
  const buy = useQuery(intakeLotQueryOptions(buyGuid ?? undefined));
  const sales = useInfiniteQuery(salesReportQueryOptions(orgId, filter));
  const firstPage = sales.data?.pages[0];
  const items = sales.data?.pages.flatMap((page) => page.items) ?? [];
  const totals = firstPage?.totals;
  const money = (value: number) => ({ value: formatCompact(value), exactValue: format(value) });
  const percent = (value: number) =>
    `${new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(value)}%`;

  const openIntake = (guid: string) => router.push({ pathname: "/business/intake/[guid]", params: { guid } });
  const chooseSaleAction = (action: string) => {
    const sale = optionsFor;
    setOptionsFor(null);
    if (action === SALE_ACTION_INTAKE && sale?.buyGuid) openIntake(sale.buyGuid);
    if (action === SALE_ACTION_PICK && sale?.orderGuid) {
      router.push({ pathname: "/business/order/[guid]", params: { guid: sale.orderGuid } });
    }
    if (action === SALE_ACTION_CARD && sale?.gameKey) {
      router.push({ pathname: "/catalog-card", params: { id: sale.cardId, gameKey: sale.gameKey } });
    }
  };

  const hasSales = (totals?.saleCount ?? 0) > 0;
  const isEmptyWithoutSearch = !!sales.data && !hasSales && !search.trim() && !debouncedSearch;

  const filters = (
    <View style={{ gap: SPACING.sm }}>
      {buyGuid ? (
        <ListGroup>
          <ListRow
            icon="coins"
            title={t("business.sales.filteredByBuy", { name: buy.data?.customerName ?? "" })}
            value={t("business.sales.showAll")}
            accessibilityHint={t("business.sales.showAllHint")}
            onPress={() => router.setParams({ [SALES_REPORT_BUY_PARAM]: "" })}
          />
          <ListRow title={t("business.sales.openIntake")} onPress={() => openIntake(buyGuid)} />
        </ListGroup>
      ) : null}
      {isEmptyWithoutSearch ? null : (
        <BusinessListSearch value={search} onChange={setSearch} placeholder={t("business.search.salesPlaceholder")} />
      )}
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: MIN_TOUCH_TARGET }}>
      <View style={{ flex: 1, minWidth: 0 }}>
      <TabStrip<SalesRange>
        inline
        value={range}
        onChange={setRange}
        items={(isSellingToolsEnabled ? SALES_RANGES_WITH_CUSTOM : SALES_RANGES).map((value) => ({
          value,
          label: t(`business.sales.ranges.${value}`),
        }))}
      />
      </View>
        {isSellingToolsEnabled && items.length > 0 ? (
          <IconButton
            icon="share"
            accessibilityLabel={t("business.sales.export")}
            disabled={isExporting}
            onPress={() => void exportSales()}
          />
        ) : null}
      </View>
      {isCustomRange ? (
        <>
          <DayField
            label={t("business.sales.from")}
            day={customFromDay}
            maximumDay={customToDay}
            onChange={setCustomFromDay}
          />
          <DayField
            label={t("business.sales.to")}
            day={customToDay}
            minimumDay={customFromDay}
            maximumDay={localDayDaysAgo(1)}
            onChange={setCustomToDay}
          />
        </>
      ) : null}
    </View>
  );

  if (sales.isPending) {
    return (
      <View style={{ gap: SPACING.md }}>
        {filters}
        <StatGroup>
          <StatTileSkeleton isCompact />
          <StatTileSkeleton isCompact />
          <StatTileSkeleton isCompact />
        </StatGroup>
        <ListSkeleton rows={BUSINESS_LIST_SKELETON_ROWS} leading="thumbnail" hasSubtitle subtitleLines={2} />
      </View>
    );
  }
  if (sales.isError && !sales.data) {
    return (
      <View style={{ gap: SPACING.md }}>
        {filters}
        <QueryErrorState
          title={t("business.loadFailed")}
          error={sales.error}
          onRetry={() => void sales.refetch()}
          isRetrying={sales.isRefetching}
        />
      </View>
    );
  }

  return (
    <View style={{ gap: SPACING.md }}>
      {filters}
      {totals && hasSales ? (
        <View style={{ gap: SPACING.sm }}>
          <StatGroup>
            <StatTile isCompact label={t("business.sales.totals.sold")} {...compactCount(totals.saleCount)} />
            <StatTile isCompact label={t("business.sales.totals.revenue")} {...money(totals.revenue)} />
            {showProfit && totals.cost != null && totals.profit != null ? (
              <>
              <StatTile isCompact label={t("business.sales.totals.profit")} {...money(totals.profit)} />
              <StatTile isCompact label={t("business.sales.totals.costOfSold")} {...money(totals.cost)} />
              <StatTile
                isCompact
                label={t("business.sales.totals.margin")}
                value={totals.marginPercent != null ? percent(totals.marginPercent) : MISSING_PRICE_TEXT}
                exactValue={totals.marginPercent != null ? undefined : t("business.buy.performance.notAvailable")}
              />
              </>
            ) : null}
          </StatGroup>
          {showProfit && totals.saleCount > totals.costedCount ? (
            <AppText size="xs" tone="secondary">
              {t("business.sales.uncostedNote", { count: totals.saleCount - totals.costedCount })}
            </AppText>
          ) : null}
        </View>
      ) : null}
      {items.length === 0 && debouncedSearch ? (
        <EmptyState
          icon="search"
          title={t("business.search.noResultsTitle")}
          description={t("business.search.noResultsDescription", { query: debouncedSearch })}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon="store"
          title={t(isCustomRange ? "business.sales.emptyRangeTitle" : "business.sales.emptyTitle")}
          description={t("business.sales.emptyDescription")}
          action={<Button variant="secondary" icon="checkAll" label={t("business.sales.openPicks")} onPress={onOpenPicks} />}
        />
      ) : (
        <ListGroup>
          {items.map((sale) => (
            <SaleRowItem
              key={sale.guid}
              sale={sale}
              showProfit={showProfit}
              onOpenOptions={() => setOptionsFor(sale)}
            />
          ))}
        </ListGroup>
      )}
      {sales.hasNextPage ? (
        <Button
          variant="secondary"
          label={t("business.showMore")}
          loading={sales.isFetchingNextPage}
          onPress={() => void sales.fetchNextPage()}
        />
      ) : null}
      <OptionSheet
        visible={optionsFor !== null}
        title={optionsFor?.cardName ?? ""}
        options={[
          ...(optionsFor?.gameKey ? [{ value: SALE_ACTION_CARD, label: t("business.sales.openCard") }] : []),
          ...(optionsFor?.buyGuid
            ? [
                {
                  value: SALE_ACTION_INTAKE,
                  label: t("business.sales.openIntake"),
                  description: optionsFor.buyName ?? undefined,
                },
              ]
            : []),
          ...(optionsFor?.orderGuid ? [{ value: SALE_ACTION_PICK, label: t("business.sales.openPick") }] : []),
        ]}
        selected={[]}
        onSelect={chooseSaleAction}
        onClose={() => setOptionsFor(null)}
      />
    </View>
  );
}
