import { RefreshingList } from "@/components/ui/refreshing-list";
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMobileScanToolsEnabled } from "@/features/scanner/api/use-mobile-scan-tools-enabled";
import { rememberListedCards } from "@/features/cards/lib/card-neighbours-store";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, View } from "react-native";
import { PullToRefreshControl } from "@/components/ui/pull-to-refresh-control";
import {
  cardReviewStatus,
  unresolvedFinishOptions,
  DEFAULT_CARD_SORT,
  EMPTY_CARD_FILTERS,
  exportFilename,
  countActiveCardFilters,
  type CardFilters,
  formatStorageSlot,
  priceChangeSinceScan,
  needsTokenBackChoice,
} from "@magic-vault/shared";
import { useListSellPrices } from "@/features/business/api/use-list-sell-prices";
import { CardRow } from "@/components/cards/card-row";
import { CardTile } from "@/components/cards/card-tile";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroupItem } from "@/components/ui/list-group-item";
import { IconButton } from "@/components/ui/icon-button";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { ListLoadingFooter } from "@/components/ui/list-loading-footer";
import {
  cachedStorageLocation,
  downloadStorageLocationCsv,
  fetchFirstUnreviewedStorageCard,
  loadStorageLocationCardReferences,
  markStorageLocationCardsDownloaded,
  storageLocationCardsPageQueryOptions,
  storageLocationCardsSummaryQueryOptions,
  storageLocationExportSummaryQueryOptions,
  storageLocationQueryOptions,
} from "@/features/storage/api/storage";
import { useStorageLocationActions } from "@/features/storage/api/use-storage-location-actions";
import { ExportSheet } from "@/features/cards/components/export-sheet";
import { useExportAdapters } from "@/features/csv-export-templates/api/use-export-adapters";
import { useToast } from "@/components/ui/toast-provider";
import { useCardSelection } from "@/features/cards/api/use-card-selection";
import { CardBulkActionsSheet } from "@/features/cards/components/card-bulk-actions-sheet";
import { CardSelectionBar } from "@/features/cards/components/card-selection-bar";
import { CardListFigures } from "@/features/collections/components/card-list-figures";
import { CardQuickFilters } from "@/features/collections/components/card-quick-filters";
import { CardToolbar } from "@/features/collections/components/card-toolbar";
import { CollectionGridSkeleton } from "@/features/collections/components/collection-grid-skeleton";
import { CardViewOptionsSheet } from "@/features/collections/components/card-view-options-sheet";
import { cardSortOptions, cardThenSortOptions } from "@/features/collections/lib/card-query";
import { toStatsBreakdown } from "@/features/stats/lib/stats-breakdown";
import { StorageLocationVerify } from "@/features/storage/components/storage-location-verify";
import { storageLocationFillLabel } from "@/features/storage/lib/storage-location-fill";
import { StorageLocationPlanUses } from "@/features/storage/components/storage-location-plan-uses";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { shareCsv } from "@/features/cards/lib/share-csv";
import { warnAboutUnmatchedExportCards } from "@/features/cards/lib/warn-about-unmatched-export-cards";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePanelWidth } from "@/hooks/use-panel-width";
import { useAdaptiveColumns } from "@/hooks/use-adaptive-columns";
import { CARD_TILE_TARGET_WIDTH } from "@/lib/constants/layout";
import { usePrefetchCollectionCard } from "@/hooks/use-prefetch-collection-card";
import { usePricing } from "@/hooks/use-pricing";
import { useConditionScale } from "@/hooks/use-condition-grades";
import {
  CARD_GRID_COLUMNS,
  CARD_GRID_GAP_X,
  CARD_GRID_GAP_Y,
  CARD_GRID_LIST_WINDOW_SIZE,
  LIST_END_THRESHOLD,
  SEARCH_DEBOUNCE_MS,
  STORAGE_CARD_VIEW_MODE_KEY,
} from "@/lib/constants/collections";
import { BUSINESS_QUERY_KEY } from "@/lib/constants/business";
import type { CardExportRun, CardSelectionReference } from "@/lib/interfaces/cards";
import type { CardViewMode } from "@/lib/interfaces/collections";
import type { StorageLocationDetailProps } from "@/lib/interfaces/storage";
import { readKv, writeKv } from "@/lib/storage/kv";
import { STORAGE_LOCATION_DEFAULT_CARDS_QUERY } from "@/lib/constants/storage";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { opensReviewScreen } from "@/lib/review-layout";
import { cardTileArtSources } from "@/lib/card-art";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { listedMarketplaceNames } from "@/features/cards/lib/marketplace-listings";
import { absoluteUrl } from "@/lib/url";
import { BulkJobSections } from "@/features/bulk-jobs/components/bulk-job-section";
import { errorMessageWithReason } from "@/lib/error-reason";

export function StorageLocationDetail({ guid, availableWidth, onBack, onDeleted }: StorageLocationDetailProps) {
  const { t } = useTranslation();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const pricing = usePricing();
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const orgId = useActiveOrgId();
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const showsPriceChangeSinceScan = billing?.featureFlags?.gridPriceChange === true;
  const showsFinishPrompts = billing?.featureFlags?.finishChoicePrompts === true;
  const showsTokenBackPrompts = billing?.featureFlags?.tokenBackChoices === true;
  const isStorageLocked = billing?.storage === false;
  const locationQuery = useQuery({
    ...storageLocationQueryOptions(guid),
    placeholderData: () => cachedStorageLocation(queryClient, orgId, guid),
  });
  const location = locationQuery.data;
  const isLocationMissing = locationQuery.data === null && !locationQuery.isPlaceholderData;
  const prefetchCollectionCard = usePrefetchCollectionCard();
  const panelWidth = usePanelWidth();
  const contentWidth = availableWidth ?? panelWidth;
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const [sort, setSort] = useState<string | null>(null);
  const [filters, setFilters] = useState<CardFilters>(EMPTY_CARD_FILTERS);
  const [viewOptionsOpen, setViewOptionsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<CardViewMode>(() =>
    readKv(STORAGE_CARD_VIEW_MODE_KEY) === "list" ? "list" : "grid",
  );
  const isGrid = viewMode === "grid";
  const gridColumns = useAdaptiveColumns(CARD_GRID_COLUMNS, CARD_TILE_TARGET_WIDTH.medium, contentWidth);
  const tileWidth = (contentWidth - SCREEN_GUTTER * 2 - CARD_GRID_GAP_X * (gridColumns - 1)) / gridColumns;
  const changeViewMode = (mode: CardViewMode) => {
    setViewMode(mode);
    writeKv(STORAGE_CARD_VIEW_MODE_KEY, mode);
  };
  const conditionScale = useConditionScale();
  const cardsQuery = useMemo(
    () => ({
      search: debouncedSearch,
      sort,
      filters,
      grouped: false,
      ...(conditionScale === "cardmarket" ? { conditionScale } : {}),
    }),
    [debouncedSearch, sort, filters, conditionScale],
  );
  const cards = useInfiniteQuery({
    ...storageLocationCardsPageQueryOptions(guid, cardsQuery),
    placeholderData: keepPreviousData,
  });
  const summary = useQuery(storageLocationCardsSummaryQueryOptions(guid));
  const breakdown = useMemo(
    () => (summary.data && summary.data.stats.totalCount > 0 ? toStatsBreakdown(summary.data.stats) : null),
    [summary.data],
  );
  const sortOptions = cardSortOptions(summary.data?.sortableFields ?? [], t("storage.positionOrder"), sort, pricing.source, t, showsPriceChangeSinceScan);
  const showsAdvancedFilters = billing?.featureFlags?.advancedCardFilters === true;
  const thenSortOptions = showsAdvancedFilters
    ? cardThenSortOptions(summary.data?.sortableFields ?? [], sort, pricing.source, t, showsPriceChangeSinceScan)
    : [];
  const activeSortAndFilterCount = countActiveCardFilters(filters) + (sort ? 1 : 0);
  const isQueryActive = !!debouncedSearch || activeSortAndFilterCount > 0 || filters.needsAttention;
  const items = useMemo(() => cards.data?.pages.flatMap((page) => page.cards) ?? [], [cards.data]);
  const scanIdPages = useMemo(
    () => cards.data?.pages.map((page) => page.cards.map((entry) => entry.scanId)) ?? [],
    [cards.data],
  );
  const { sellPriceOf } = useListSellPrices(scanIdPages, !isGrid);
  const { showToast } = useToast();
  const selection = useCardSelection();
  const [bulkActionsOpen, setBulkActionsOpen] = useState(false);
  const selectAll = useMutation({
    mutationFn: () => loadStorageLocationCardReferences(guid, cardsQuery),
    onSuccess: (references) =>
      selection.replace(references.map(({ scanId, collectionGuid }) => ({ scanId, collectionGuid }))),
    onError: (error) => showToast({ message: errorMessageWithReason(t("cardBulk.selectAllFailed"), error, t), tone: "destructive" }),
  });
  const totalMatchingCards = cards.data?.pages[0]?.total ?? 0;
  const allSelected = totalMatchingCards > 0 && selection.selectedCount >= totalMatchingCards;
  const [exportOpen, setExportOpen] = useState(false);
  const [combineDuplicates, setCombineDuplicates] = useState(true);
  const [notice, setNotice] = useState<{ tone: "info" | "destructive"; text: string } | null>(null);
  const exportSummary = useQuery(storageLocationExportSummaryQueryOptions(guid, exportOpen));
  const exportGameKeys = useMemo(() => exportSummary.data?.gameKeys ?? [], [exportSummary.data?.gameKeys]);
  const adapters = useExportAdapters(exportGameKeys);

  const hasScanTools = useMobileScanToolsEnabled();
  const [exportedReferences, setExportedReferences] = useState<CardSelectionReference[]>([]);
  const offerExportFollowUp = async (scanIds: string[]) => {
    const exportedScanIds = new Set(scanIds);
    const references = await loadStorageLocationCardReferences(guid, STORAGE_LOCATION_DEFAULT_CARDS_QUERY).catch(() => []);
    setExportedReferences(
      references
        .filter(({ scanId }) => exportedScanIds.has(scanId))
        .map(({ scanId, collectionGuid }) => ({ scanId, collectionGuid })),
    );
  };
  const runExport = useMutation({
    mutationFn: async ({ adapter, listedOn }: CardExportRun) => {
      const scanIds = exportSummary.data?.scanIds ?? [];
      if (scanIds.length === 0) return;
      const { csv, unmatchedCards } = await downloadStorageLocationCsv(guid, {
        format: adapter.key,
        combineDuplicates,
        listedOn,
        includesUnmatchedCards: billing?.featureFlags?.unmatchedExportCardsWarning === true,
      });
      const slug = (location?.name ?? "storage").replace(/\s+/g, "-").toLowerCase();
      await shareCsv(csv, exportFilename(adapter, slug));
      markStorageLocationCardsDownloaded(guid, scanIds)
        .catch((err) => console.error("Failed to mark cards downloaded:", err))
        .finally(() => void queryClient.invalidateQueries({ queryKey: ["collection-cards"] }));
      await warnAboutUnmatchedExportCards(adapter, unmatchedCards, slug, t);
    },
    onSuccess: (_result, { listedOn }) => {
      setExportOpen(false);
      if (hasScanTools) void offerExportFollowUp(exportSummary.data?.scanIds ?? []);
      if (!listedOn) return;
      void queryClient.invalidateQueries({ queryKey: ["storage-locations"] });
      void queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
    },
  });

  const startReview = async () => {
    setNotice(null);
    try {
      const first = await fetchFirstUnreviewedStorageCard(guid);
      if (!first) {
        setNotice({ tone: "info", text: t("storage.review.nothingLeft") });
        return;
      }
      if (opensReviewScreen(billing?.featureFlags?.swipeReview === true)) {
        router.push({ pathname: "/review-grid", params: { storage: guid } });
        return;
      }
      router.push({
        pathname: "/card/[scanId]",
        params: { scanId: first.scanId, guid: first.collectionGuid, review: "1", storage: guid },
      });
    } catch {
      setNotice({ tone: "destructive", text: t("storage.review.startFailed") });
    }
  };
  const locationActions = useStorageLocationActions({ onDeleted, shareLinkCountGuid: guid });
  const { remove } = locationActions;

  const hasCards = !!location && location.cardCount > 0;
  const menuOptions = [
    ...(hasCards && !isStorageLocked ? [{ value: "review", label: t("storage.review.start") }] : []),
    ...(hasCards && !isVerifying ? [{ value: "verify", label: t("storage.verify.scan.title") }] : []),
    ...(hasCards ? [{ value: "export", label: t("export.button") }] : []),
    ...(isStorageLocked ? [] : locationActions.options),
  ];

  const runAction = (action: string) => {
    setMenuOpen(false);
    if (action === "review") {
      void startReview();
      return;
    }
    if (action === "verify") {
      selection.stopSelecting();
      setIsVerifying(true);
      return;
    }
    if (action === "export") {
      runExport.reset();
      setExportOpen(true);
      return;
    }
    locationActions.runAction({ guid, name: location?.name ?? "" }, action);
  };

  if (isLocationMissing) {
    return (
      <Screen scroll={false} header={<PageHeader title={t("storage.title")} onBack={onBack} />}>
        <EmptyState
          icon="storage"
          title={t("storage.notFoundTitle")}
          description={t("storage.notFoundDescription")}
          action={onBack ? <Button variant="secondary" label={t("common.back")} onPress={onBack} /> : undefined}
        />
      </Screen>
    );
  }

  return (
    <Screen
      scroll={false}
      fullWidth
      header={
        <PageHeader
          title={location?.name ?? t("storage.title")}
          onBack={onBack}
          actions={
            <>
              {isVerifying ? (
                <IconButton
                  icon="close"
                  accessibilityLabel={t("storage.verify.done")}
                  onPress={() => setIsVerifying(false)}
                />
              ) : hasCards ? (
                <IconButton
                  icon={selection.isSelecting ? "close" : "checkAll"}
                  accessibilityLabel={selection.isSelecting ? t("cardBulk.doneSelecting") : t("cardBulk.select")}
                  onPress={selection.isSelecting ? selection.stopSelecting : selection.startSelecting}
                />
              ) : null}
              {menuOptions.length === 0 ? null : (
                <IconButton icon="more" accessibilityLabel={t("storage.actions")} onPress={() => setMenuOpen(true)} />
              )}
            </>
          }
        />
      }
    >
      {isVerifying && location ? (
        <StorageLocationVerify key={location.guid} location={location} />
      ) : (
        <>
        {hasCards ? (
          <View style={{ paddingBottom: SPACING.md, gap: SPACING.sm }}>
            <CardToolbar
              search={search}
              onSearchChange={setSearch}
              searchPlaceholder={t("storage.searchCardsPlaceholder")}
              searchAccessibilityLabel={t("storage.searchCardsPlaceholder")}
              activeSortAndFilterCount={activeSortAndFilterCount}
              onOpenViewOptions={() => setViewOptionsOpen(true)}
            />
            {selection.isSelecting ? (
              <CardSelectionBar
                selectedCount={selection.selectedCount}
                allSelected={allSelected}
                selectingAll={selectAll.isPending}
                actionsDisabled={selectAll.isPending}
                onToggleSelectAll={() => (allSelected ? selection.clear() : selectAll.mutate())}
                onOpenActions={() => setBulkActionsOpen(true)}
              />
            ) : null}
          </View>
        ) : null}
        <RefreshingList isRefreshing={cards.isPlaceholderData}>
          <FlatList
            key={`${viewMode}-${gridColumns}`}
            style={{ marginHorizontal: -SCREEN_GUTTER }}
            data={items}
            keyExtractor={(entry) => entry.scanId}
            numColumns={isGrid ? gridColumns : 1}
            columnWrapperStyle={isGrid ? { gap: CARD_GRID_GAP_X, paddingHorizontal: SCREEN_GUTTER } : undefined}
            contentContainerStyle={{ paddingBottom: SPACING.xxl, gap: isGrid ? CARD_GRID_GAP_Y : undefined }}
            onEndReachedThreshold={LIST_END_THRESHOLD}
            windowSize={CARD_GRID_LIST_WINDOW_SIZE}
            onEndReached={() => {
              if (cards.hasNextPage && !cards.isFetchingNextPage) void cards.fetchNextPage();
            }}
            refreshControl={
              <PullToRefreshControl
                onRefresh={() => Promise.all([cards.refetch(), summary.refetch()])}
              />
            }
            ListHeaderComponent={
              <View style={{ gap: SPACING.md, paddingHorizontal: SCREEN_GUTTER, paddingBottom: isGrid ? SPACING.xs : SPACING.md }}>
                {hasCards ? (
                  <>
                    <CardQuickFilters
                      filters={filters}
                      onChange={setFilters}
                      activeFilterCount={countActiveCardFilters(filters)}
                      onClear={() => setFilters(EMPTY_CARD_FILTERS)}
                      breakdown={breakdown}
                    />
                    <CardListFigures
                      figures={
                        isQueryActive
                          ? [t("collection.cardsCount", { count: totalMatchingCards })]
                          : [storageLocationFillLabel(location, t), pricing.format(location.totalValue)]
                      }
                      privateLabel={location.isPrivate ? t("storage.private") : null}
                      trailing={isStorageLocked ? null : <StorageLocationPlanUses locationGuid={location.guid} />}
                    />
                  </>
                ) : null}
                <BulkJobSections subjectGuid={guid} />
                {remove.isError ? (
                  <Callout
                    tone="destructive"
                    title={t("storage.actionFailed")}
                    action={
                      <Button
                        size="sm"
                        variant="secondary"
                        label={t("recovery.retry")}
                        loading={remove.isPending}
                        onPress={() => remove.variables && remove.mutate(remove.variables)}
                      />
                    }
                  />
                ) : null}
                {cards.isError ? (
                  <Callout
                    tone="destructive"
                    title={t("recovery.cardsLoadFailed")}
                    error={cards.error}
                    action={
                      <Button
                        size="sm"
                        variant="secondary"
                        label={t("recovery.retry")}
                        loading={cards.isRefetching}
                        onPress={() => void cards.refetch()}
                      />
                    }
                  />
                ) : null}
                {notice ? <Callout tone={notice.tone} title={notice.text} /> : null}
              </View>
            }
            ListEmptyComponent={
              cards.isPending ? (
                <View style={{ paddingHorizontal: SCREEN_GUTTER }}>
                  {isGrid ? <CollectionGridSkeleton tileWidth={tileWidth} /> : <ListSkeleton rows={5} leading="thumbnail" hasSubtitle />}
                </View>
              ) : (
                <EmptyState
                  icon={isQueryActive ? "search" : "collections"}
                  title={isQueryActive ? t("storage.noMatchingCards") : t("storage.noCardsTitle")}
                  description={isQueryActive || isStorageLocked ? undefined : t("storage.noCardsDescription")}
                  action={
                    isQueryActive || isStorageLocked || !location ? undefined : (
                      <Button
                        icon="plus"
                        label={t("collections.addCard")}
                        onPress={() => locationActions.runAction({ guid, name: location.name }, "addCard")}
                      />
                    )
                  }
                />
              )
            }
            ListFooterComponent={
              cards.isFetchingNextPage ? <ListLoadingFooter /> : undefined
            }
            renderItem={({ item: entry, index }) => {
              const value = pricing.priceOf(
                entry.card,
                { isFoil: entry.isFoil, foilType: entry.foilType, stamp: entry.stamp },
                entry.condition,
              );
              const valueAtScan = showsPriceChangeSinceScan
                ? pricing.priceAtScanOf(entry.card, { isFoil: entry.isFoil, foilType: entry.foilType, stamp: entry.stamp }, entry.condition)
                : null;
              const changeSinceScan = priceChangeSinceScan(valueAtScan, value);
              const needsFinishChoice = showsFinishPrompts && unresolvedFinishOptions(entry.card, entry).length > 0;
              const needsTokenBack = showsTokenBackPrompts && needsTokenBackChoice(entry);
              const isEntrySelected = selection.isSelected([entry.scanId]);
              const openEntry = () => {
                if (selection.isSelecting) {
                  selection.toggle([{ scanId: entry.scanId, collectionGuid: entry.collectionGuid }]);
                  return;
                }
                if (hasScanTools) {
                  rememberListedCards(items.map(({ scanId, collectionGuid }) => ({ scanId, collectionGuid })));
                }
                router.push({
                  pathname: "/card/[scanId]",
                  params: { scanId: entry.scanId, guid: entry.collectionGuid, ...(hasScanTools ? { list: "1" } : {}) },
                });
              };
              const prefetchEntry = () => {
                if (!selection.isSelecting) prefetchCollectionCard(entry.collectionGuid, entry.scanId);
              };
              if (isGrid) {
                return (
                  <View style={{ width: tileWidth }}>
                    <CardTile
                      name={entry.card.name}
                      caption={[t("storage.position", { position: formatStorageSlot(entry.position, location?.batchSize) }), ...(value != null ? [pricing.format(value)] : [])].join(" · ")}
                      captionHighlight={
                        changeSinceScan && valueAtScan != null
                          ? {
                              text: changeSinceScan.percentLabel,
                              tone: changeSinceScan.direction === "up" ? "success" : "destructive",
                              accessibilityText: t("priceTable.priceChangeSinceScan", {
                                change: changeSinceScan.percentLabel,
                                price: pricing.format(valueAtScan),
                              }),
                            }
                          : null
                      }
                      {...cardTileArtSources(entry.card.image)}
                      isFoil={entry.isFoil}
                      foilType={entry.foilType}
                      listedMarketplaceNames={listedMarketplaceNames(canListOnMarketplaces ? entry.marketplaceListings : null)}
                      isReadyToList={canListOnMarketplaces && entry.isReadyToList}
                      reviewStatus={cardReviewStatus({
                        hasAlternatives: entry.hasAlternatives,
                        lowConfidenceMatch: entry.lowConfidenceMatch,
                        wasCorrected: entry.corrected,
                        isReviewed: entry.reviewed,
                      })}
                      needsFinishChoice={needsFinishChoice}
                      needsTokenBack={needsTokenBack}
                      selected={isEntrySelected}
                      onPress={openEntry}
                      onPressIn={prefetchEntry}
                    />
                  </View>
                );
              }
              const sellPrice = sellPriceOf(entry.scanId);
              return (
                <View style={{ paddingHorizontal: SCREEN_GUTTER }}>
                  <ListGroupItem index={index} count={items.length}>
                    <CardRow
                      name={entry.card.name}
                      subtitle={`${t("storage.position", { position: formatStorageSlot(entry.position, location?.batchSize) })} · ${entry.collectionName}`}
                      imageUrl={absoluteUrl(entry.card.image?.small)}
                      price={value != null ? pricing.format(value) : null}
                      sellPrice={sellPrice != null ? pricing.format(sellPrice) : null}
                      lowConfidence={entry.lowConfidenceMatch && !entry.reviewed}
                      needsFinishChoice={needsFinishChoice}
                      needsTokenBack={needsTokenBack}
                      checked={selection.isSelecting ? isEntrySelected : undefined}
                      onPress={openEntry}
                      onPressIn={prefetchEntry}
                    />
                  </ListGroupItem>
                </View>
              );
            }}
          />
        </RefreshingList>
        </>
      )}
      <CardBulkActionsSheet
        visible={bulkActionsOpen}
        references={selection.references}
        storageLocationGuid={guid}
        exportName={location?.name ?? "storage"}
        onClose={() => setBulkActionsOpen(false)}
        onFinished={selection.stopSelecting}
      />
      <CardBulkActionsSheet
        isExportFollowUp
        visible={exportedReferences.length > 0}
        references={exportedReferences}
        storageLocationGuid={guid}
        exportName={location?.name ?? "storage"}
        onClose={() => setExportedReferences([])}
        onFinished={() => setExportedReferences([])}
      />
      <ExportSheet
        visible={exportOpen}
        title={t("export.title", { name: location?.name ?? "" })}
        adapters={adapters}
        loading={exportSummary.isPending}
        exporting={runExport.isPending}
        failed={runExport.isError || exportSummary.isError}
        combineDuplicates={combineDuplicates}
        onCombineDuplicatesChange={setCombineDuplicates}
        cardCount={exportSummary.data?.scanIds.length ?? 0}
        onExport={(run) => runExport.mutate(run)}
        onClose={() => setExportOpen(false)}
      />
      <CardViewOptionsSheet
        visible={viewOptionsOpen}
        viewMode={viewMode}
        onViewModeChange={changeViewMode}
        sortOptions={sortOptions}
        thenSortOptions={thenSortOptions}
        onSortChange={(value) => setSort(value === DEFAULT_CARD_SORT ? null : value)}
        filters={filters}
        filterableFields={showsAdvancedFilters ? (summary.data?.filterableFields ?? []) : []}
        showsAdvancedFilters={showsAdvancedFilters}
        breakdown={breakdown}
        onChange={setFilters}
        onClose={() => setViewOptionsOpen(false)}
      />
      <OptionSheet
        visible={menuOpen}
        title={location?.name ?? t("storage.actions")}
        options={menuOptions}
        selected={[]}
        onSelect={runAction}
        onClose={() => setMenuOpen(false)}
      />
    </Screen>
  );
}
