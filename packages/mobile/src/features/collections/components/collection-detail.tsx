import { keepPreviousData, useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { useMobileScanToolsEnabled } from "@/features/scanner/api/use-mobile-scan-tools-enabled";
import { rememberListedCards } from "@/features/cards/lib/card-neighbours-store";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BlurView } from "expo-blur";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, FlatList, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { RefreshingList } from "@/components/ui/refreshing-list";
import { PullToRefreshControl } from "@/components/ui/pull-to-refresh-control";
import {
  buildCardGridTiles,
  computeBinCount,
  DEFAULT_MODULE_COUNT,
  deviceTimeZone,
  EMPTY_CARD_FILTERS,
  LISTING_READINESS_FILTERS,
  formatScanTimelineBucketLabel,
  groupCardsByScanTime,
  cardFilterableFields,
  countActiveCardFilters,
  type CardFilters,
  type CardGridTile,
  type GroupedScannedCard,
  type InlineUnmatchedCard,
  sortablePriceSources,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { CardQuickFilters } from "@/features/collections/components/card-quick-filters";
import { ListLoadingFooter } from "@/components/ui/list-loading-footer";
import { useToast } from "@/components/ui/toast-provider";
import { useCardSelection } from "@/features/cards/api/use-card-selection";
import { CardBulkActionsSheet } from "@/features/cards/components/card-bulk-actions-sheet";
import { CardSelectionBar } from "@/features/cards/components/card-selection-bar";
import {
  collectionCardsQueryOptions,
  collectionCardsSummaryQueryOptions,
  loadCollectionCardIds,
  reviewQueueQueryOptions,
  scanTimelineBucketsQueryOptions,
} from "@/features/collections/api/collection-cards";
import { toScanTimelineListRows } from "@/features/collections/lib/scan-timeline-rows";
import { CardActionsSheet } from "@/features/collections/components/card-actions-sheet";
import { CollectionCardTile } from "@/features/collections/components/collection-card-tile";
import { useListSellPrices } from "@/features/business/api/use-list-sell-prices";
import { CollectionCardListRow } from "@/features/collections/components/collection-card-list-row";
import { CardListFigures } from "@/features/collections/components/card-list-figures";
import { FilterChip } from "@/features/collections/components/filter-chip";
import { ListGroupItem } from "@/components/ui/list-group-item";
import { COLLECTION_CARD_VIEW_MODE_KEY } from "@/lib/constants/storage-keys";
import { CollectionMoreUnmatchedTile } from "@/features/collections/components/collection-more-unmatched-tile";
import { CollectionUnmatchedTile } from "@/features/collections/components/collection-unmatched-tile";
import { UnmatchedScanActionsSheet } from "@/features/collections/components/unmatched-scan-actions-sheet";
import { useRetryUnmatchedCards } from "@/features/collections/api/use-retry-unmatched-cards";
import { useUnmatchedBulkActions } from "@/features/collections/api/use-unmatched-bulk-actions";
import { useUnmatchedScanSelection } from "@/features/collections/api/use-unmatched-scan-selection";
import { useUnmatchedCardsInGrid } from "@/features/org/api/use-unmatched-cards-in-grid";
import { CardViewOptionsSheet } from "@/features/collections/components/card-view-options-sheet";
import { CardToolbar } from "@/features/collections/components/card-toolbar";
import { CollectionGridSkeleton } from "@/features/collections/components/collection-grid-skeleton";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useCollectionActions } from "@/features/collections/api/use-collection-actions";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { useSessionStream } from "@/features/monitor/api/use-session-stream";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useOpenBuy } from "@/features/business/api/use-open-buy";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { billingQueryOptions } from "@/features/org/api/billing";
import {
  buildCollectionCardsQuery,
  cardSortOptions,
  cardThenSortOptions,
  readStoredCollectionScanTimeline,
} from "@/features/collections/lib/card-query";
import { toStatsBreakdown } from "@/features/stats/lib/stats-breakdown";
import {
  readCollectionViewMemory,
  useRecordLastOpenedCollection,
  writeCollectionViewMemory,
} from "@/hooks/use-collection-view-memory";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePrefetchCollectionCard } from "@/hooks/use-prefetch-collection-card";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import { useConditionScale } from "@/hooks/use-condition-grades";
import { useTheme } from "@/hooks/use-theme";
import { usePanelWidth } from "@/hooks/use-panel-width";
import { useAdaptiveColumns } from "@/hooks/use-adaptive-columns";
import { CARD_TILE_TARGET_WIDTH } from "@/lib/constants/layout";
import {
  CARD_SIZE_GRID_COLUMNS,
  COLLECTION_CARD_SIZE_KEY,
  CARD_GRID_GAP_X,
  CARD_GRID_GAP_Y,
  CARD_GRID_GUTTER,
  CARD_GRID_LIST_WINDOW_SIZE,
  COLLECTION_SCAN_TIMELINE_KEY,
  LIST_END_THRESHOLD,
  SCAN_BUTTON_LABEL_HIDE_OFFSET,
  SCAN_TIMELINE_HEADER_BLUR_INTENSITY,
  SCAN_TIMELINE_HEADER_BLUR_TINT,
  SCAN_TIMELINE_LIST_HEADER_OFFSET,
  SEARCH_DEBOUNCE_MS,
} from "@/lib/constants/collections";
import {
  COLLECTION_SCROLL_EVENT_THROTTLE_MS,
  COLLECTION_SCROLL_RESTORE_MAX_PAGES,
} from "@/lib/constants/navigation-memory";
import { RADIUS, FLOATING_BUTTON_SHADOW, SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { BUTTON_HEIGHTS, TRANSIENT_ENTER_MS, TRANSIENT_EXIT_MS } from "@/lib/constants/ui";
import type {
  CardSize,
  CardViewMode,
  CollectionDetailProps,
  CollectionScanTimeline,
  ScanTimelineListRow,
} from "@/lib/interfaces/collections";
import { opensReviewScreen } from "@/lib/review-layout";
import { readKv, writeKv } from "@/lib/storage/kv";
import { OpenIntakeNotice } from "@/features/business/components/open-intake-notice";
import { BulkJobSections } from "@/features/bulk-jobs/components/bulk-job-section";
import { errorMessageWithReason } from "@/lib/error-reason";

export function CollectionDetail({ guid, listingReadiness, availableWidth, onBack, onDeleted }: CollectionDetailProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const pricing = usePricing();
  const panelWidth = usePanelWidth();
  const width = availableWidth ?? panelWidth;
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const orgId = useActiveOrgId();
  const collectionsOptions = collectionsQueryOptions(orgId);
  const { data: collections, isPending: collectionsPending } = useQuery(collectionsOptions);
  const collection = collections?.find((c) => c.guid === guid);
  const [viewMemory] = useState(() => readCollectionViewMemory(orgId, guid));
  useRecordLastOpenedCollection(orgId, guid);
  const [grouped, setGrouped] = useState(viewMemory?.grouped ?? true);
  const [sort, setSort] = useState<string | null>(viewMemory?.sort ?? null);
  const [filters, setFilters] = useState<CardFilters>(() => ({
    ...EMPTY_CARD_FILTERS,
    listingReadiness: LISTING_READINESS_FILTERS.find((filter) => filter === listingReadiness) ?? EMPTY_CARD_FILTERS.listingReadiness,
  }));
  const [viewOptionsOpen, setViewOptionsOpen] = useState(false);
  const [cardSize, setCardSize] = useState<CardSize>(() => {
    const stored = readKv(COLLECTION_CARD_SIZE_KEY);
    return stored === "small" || stored === "large" ? stored : "medium";
  });
  const changeCardSize = (next: CardSize) => {
    setCardSize(next);
    writeKv(COLLECTION_CARD_SIZE_KEY, next);
  };
  const [viewMode, setViewMode] = useState<CardViewMode>(() =>
    readKv(COLLECTION_CARD_VIEW_MODE_KEY) === "list" ? "list" : "grid",
  );
  const isListView = viewMode === "list";
  const changeViewMode = (next: CardViewMode) => {
    setViewMode(next);
    writeKv(COLLECTION_CARD_VIEW_MODE_KEY, next);
  };
  const adaptiveGridColumns = useAdaptiveColumns(CARD_SIZE_GRID_COLUMNS[cardSize], CARD_TILE_TARGET_WIDTH[cardSize], width);
  const gridColumns = isListView ? 1 : adaptiveGridColumns;
  const openBuy = useOpenBuy(guid);
  const [scanTimeline, setScanTimeline] = useState<CollectionScanTimeline>(readStoredCollectionScanTimeline);
  const changeScanTimeline = (next: CollectionScanTimeline) => {
    setScanTimeline(next);
    writeKv(COLLECTION_SCAN_TIMELINE_KEY, next);
  };
  const scanTimelineGrouping = scanTimeline === "off" ? null : scanTimeline;
  const scanTimelineTimeZone = useMemo(() => deviceTimeZone(), []);
  const [actionsEntry, setActionsEntry] = useState<GroupedScannedCard | null>(null);
  const [unmatchedActionsEntry, setUnmatchedActionsEntry] = useState<InlineUnmatchedCard | null>(null);
  const retryUnmatched = useRetryUnmatchedCards(guid);
  const prefetchCollectionCard = usePrefetchCollectionCard();
  const listRef = useRef<FlatList<CardGridTile> | FlatList<ScanTimelineListRow> | null>(null);
  const [initialScrollRestoreOffset] = useState(() =>
    !listingReadiness && viewMemory && viewMemory.scrollOffset > 0 && viewMemory.scanTimeline === scanTimeline ? viewMemory.scrollOffset : null,
  );
  const scrollOffsetRef = useRef(initialScrollRestoreOffset ?? 0);
  const pendingScrollRestoreRef = useRef<number | null>(initialScrollRestoreOffset);
  const pagesFetchedForRestoreRef = useRef(0);
  const sorter = useSorter();
  const { isEnabled: showsUnmatchedCardsInGrid } = useUnmatchedCardsInGrid();
  const conditionScale = useConditionScale();
  const cardsQuery = useMemo(
    () => buildCollectionCardsQuery({ search: debounced, sort, filters, grouped, scanTimeline, conditionScale }),
    [debounced, sort, filters, grouped, scanTimeline, conditionScale],
  );
  const cards = useInfiniteQuery({
    ...collectionCardsQueryOptions(guid, cardsQuery, showsUnmatchedCardsInGrid),
    placeholderData: keepPreviousData,
  });
  const summary = useQuery(collectionCardsSummaryQueryOptions(guid));
  const scanTimelineBuckets = useQuery({
    ...scanTimelineBucketsQueryOptions(guid, cardsQuery, scanTimelineGrouping ?? "day", scanTimelineTimeZone),
    enabled: !!scanTimelineGrouping,
  });
  const reviewQueue = useQuery(reviewQueueQueryOptions(guid));
  const stream = useSessionStream(guid);
  const { setScanTargetGuid } = useScanTarget();
  const [actionsOpen, setActionsOpen] = useState(false);
  const collectionActions = useCollectionActions({
    onDeleted,
    shareLinkCountGuid: guid,
    sessionCollectionGuid: guid,
  });
  const { empty, remove } = collectionActions;
  const { showToast } = useToast();
  const selection = useCardSelection();
  const unmatchedSelection = useUnmatchedScanSelection();
  const stopSelecting = () => {
    selection.stopSelecting();
    unmatchedSelection.stopSelecting();
  };
  const unmatchedBulkActions = useUnmatchedBulkActions({
    collectionGuid: guid,
    scanIds: unmatchedSelection.selectedScanIds,
    startRetry: retryUnmatched.start,
    onFinished: () => {
      unmatchedSelection.clear();
      if (selection.selectedCount === 0) selection.stopSelecting();
    },
  });
  const startSelectingUnmatched = (scanId: string) => {
    selection.startSelecting();
    unmatchedSelection.toggle(scanId);
  };
  const [bulkActionsOpen, setBulkActionsOpen] = useState(false);
  const selectAll = useMutation({
    mutationFn: () => loadCollectionCardIds(guid, cardsQuery),
    onSuccess: (scanIds) => selection.replace(scanIds.map((scanId) => ({ scanId, collectionGuid: guid }))),
    onError: (error) => showToast({ message: errorMessageWithReason(t("cardBulk.selectAllFailed"), error, t), tone: "destructive" }),
  });
  const runAction = (action: string) => {
    setActionsOpen(false);
    if (action === "export") {
      selection.startSelecting();
      selectAll.mutate(undefined, { onSuccess: () => setBulkActionsOpen(true) });
      return;
    }
    collectionActions.runAction({ guid, name: collection?.name ?? "" }, action);
  };
  const toggleSelectedEntry = useCallback(
    (entry: GroupedScannedCard) =>
      selection.toggle(
        (entry.scanIds?.length ? entry.scanIds : [entry.scanId]).map((scanId) => ({ scanId, collectionGuid: guid })),
      ),
    [selection.toggle, guid],
  );

  const items = useMemo(() => cards.data?.pages.flatMap((page) => page.items) ?? [], [cards.data]);
  const hasScanTools = useMobileScanToolsEnabled();
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const scanIdPages = useMemo(
    () => cards.data?.pages.map((page) => page.items.map((item) => item.scanId)) ?? [],
    [cards.data],
  );
  const { sellPriceOf } = useListSellPrices(scanIdPages, isListView);
  const gridTiles = useMemo(
    () =>
      cards.data?.pages.flatMap((page) =>
        isListView
          ? page.items.map((entry): CardGridTile => ({ kind: "card", entry }))
          : buildCardGridTiles(page.items, page.unmatched),
      ) ?? [],
    [cards.data, isListView],
  );
  const activeFilterCount = countActiveCardFilters(filters);
  const isUnfilteredView = !debounced && activeFilterCount === 0;
  const clearFilters = () => {
    setFilters(EMPTY_CARD_FILTERS);
    AccessibilityInfo.announceForAccessibility(t("collection.filtersCleared"));
  };
  const persistViewMemory = () => {
    writeCollectionViewMemory(orgId, guid, {
      grouped,
      sort,
      scanTimeline,
      scrollOffset: isUnfilteredView ? scrollOffsetRef.current : 0,
    });
  };
  const persistViewMemoryRef = useRef(persistViewMemory);
  persistViewMemoryRef.current = persistViewMemory;
  useEffect(() => {
    persistViewMemoryRef.current();
  }, [grouped, sort, scanTimeline]);
  useEffect(() => () => persistViewMemoryRef.current(), []);
  const [isScanLabelShown, setIsScanLabelShown] = useState(true);
  const trackScrollOffset = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
    setIsScanLabelShown(scrollOffsetRef.current < SCAN_BUTTON_LABEL_HIDE_OFFSET);
  };
  const restoreScrollPosition = (_contentWidth: number, contentHeight: number) => {
    const targetOffset = pendingScrollRestoreRef.current;
    if (targetOffset == null || cards.isPending) return;
    const canLoadMore =
      cards.hasNextPage && pagesFetchedForRestoreRef.current < COLLECTION_SCROLL_RESTORE_MAX_PAGES;
    if (contentHeight <= targetOffset && canLoadMore) {
      if (!cards.isFetchingNextPage) {
        pagesFetchedForRestoreRef.current += 1;
        void cards.fetchNextPage();
      }
      return;
    }
    pendingScrollRestoreRef.current = null;
    listRef.current?.scrollToOffset({ offset: targetOffset, animated: false });
  };
  const totalCards = cards.data?.pages[0]?.totalCards ?? collection?.cardCount ?? null;
  const scanTimelineRows = useMemo(
    () =>
      scanTimelineGrouping
        ? toScanTimelineListRows(
            groupCardsByScanTime(items, scanTimelineGrouping, scanTimelineBuckets.data?.buckets),
            gridColumns,
          )
        : [],
    [items, scanTimelineGrouping, scanTimelineBuckets.data, gridColumns],
  );
  const scanTimelineListPositions = useMemo(() => {
    const positions = new Map<string, { index: number; count: number }>();
    let blockRowKeys: string[] = [];
    const closeBlock = () => {
      blockRowKeys.forEach((key, index) => positions.set(key, { index, count: blockRowKeys.length }));
      blockRowKeys = [];
    };
    for (const row of scanTimelineRows) {
      if (row.kind === "header") closeBlock();
      else blockRowKeys.push(row.key);
    }
    closeBlock();
    return positions;
  }, [scanTimelineRows]);
  const scanTimelineStickyHeaderIndices = useMemo(
    () =>
      scanTimelineRows.flatMap((row, index) =>
        row.kind === "header" ? [index + SCAN_TIMELINE_LIST_HEADER_OFFSET] : [],
      ),
    [scanTimelineRows],
  );
  const stats = summary.data?.all;
  const rarityGameKey = collection?.game?.key;
  const breakdown = useMemo(
    () => (stats && stats.totalCount > 0 ? toStatsBreakdown(stats, rarityGameKey) : null),
    [stats, rarityGameKey],
  );
  const binCount = computeBinCount(sorter.device?.moduleCount ?? DEFAULT_MODULE_COUNT);
  const foilOptions = collection?.game?.foilTypes?.length ? collection.game.foilTypes : [t("cardDetail.foil")];
  const featureFlags = useQuery(billingQueryOptions(orgId)).data?.featureFlags;
  const showsPriceChangeSinceScan = featureFlags?.gridPriceChange === true;
  const showsDuplicatesSort = featureFlags?.duplicatesSort === true;
  const priceSortSources = sortablePriceSources(collection?.game?.key, (key) => featureFlags?.[key] === true);
  const sortOptions = cardSortOptions(
    collection?.game?.fieldDefinitions ?? [],
    t("collection.sort.scanOrder"),
    sort,
    pricing.source,
    t,
    showsPriceChangeSinceScan,
    showsDuplicatesSort,
    priceSortSources,
  );
  const showsAdvancedFilters = featureFlags?.advancedCardFilters === true;
  const filterableFields = useMemo(
    () => (showsAdvancedFilters ? cardFilterableFields(collection?.game?.fieldDefinitions ?? []) : []),
    [showsAdvancedFilters, collection?.game?.fieldDefinitions],
  );
  const thenSortOptions = showsAdvancedFilters
    ? cardThenSortOptions(collection?.game?.fieldDefinitions ?? [], sort, pricing.source, t, showsPriceChangeSinceScan, priceSortSources)
    : [];
  const activeSortAndFilterCount =
    countActiveCardFilters(filters) + (sort && !scanTimelineGrouping ? 1 : 0) + (scanTimelineGrouping ? 1 : 0);

  const hasPricing = !!stats && stats.priceableCount > 0;
  const tileWidth = (width - CARD_GRID_GUTTER * 2 - CARD_GRID_GAP_X * (gridColumns - 1)) / gridColumns;
  const scanIntoCollection = () => {
    setScanTargetGuid(guid);
    router.navigate("/scan");
  };

  const reviewFirstScanId = reviewQueue.data?.firstScanId;
  const openReview = () =>
    opensReviewScreen(featureFlags?.swipeReview === true)
      ? router.push({ pathname: "/review-grid", params: { guid } })
      : router.push({
          pathname: "/card/[scanId]",
          params: { scanId: reviewFirstScanId ?? "", guid, review: "1" },
        });

  const openStats = () => router.push({ pathname: "/stats", params: { collection: guid } });
  const openUnmatched = () => router.push({ pathname: "/unmatched/[guid]", params: { guid } });
  const openUnmatchedCard = useCallback(
    (scanId: string) => router.push({ pathname: "/unmatched-card", params: { guid, scanId } }),
    [guid],
  );

  const openCard = useCallback(
    (scanId: string) => {
      if (hasScanTools) {
        rememberListedCards(itemsRef.current.map((item) => ({ scanId: item.scanId, collectionGuid: guid })));
      }
      router.push({ pathname: "/card/[scanId]", params: { scanId, guid, ...(hasScanTools ? { list: "1" } : {}) } });
    },
    [guid, hasScanTools],
  );
  const prefetchCard = useCallback(
    (scanId: string) => prefetchCollectionCard(guid, scanId),
    [prefetchCollectionCard, guid],
  );

  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const showsRouteReasons = featureFlags?.routeReasons === true;
  const showsFinishPrompts = featureFlags?.finishChoicePrompts === true;
  const showsTokenBackPrompts = featureFlags?.tokenBackChoices === true;
  const showsUnmatchedCardActions = featureFlags?.unmatchedCardActions === true;
  const selectedUnmatchedCount = showsUnmatchedCardActions ? unmatchedSelection.selectedScanIds.length : 0;
  const renderCardTile = useCallback(
    (item: GroupedScannedCard) => (
      <CollectionCardTile
        key={item.scanId}
        item={item}
        width={tileWidth}
        pricing={pricing}
        hasPricing={hasPricing}
        onOpen={openCard}
        onPrefetch={prefetchCard}
        onShowActions={setActionsEntry}
        showsListingState={canListOnMarketplaces}
        showsRouteReasons={showsRouteReasons}
        showsPriceChangeSinceScan={showsPriceChangeSinceScan}
        showsFinishPrompts={showsFinishPrompts}
        showsTokenBackPrompts={showsTokenBackPrompts}
        isSelecting={selection.isSelecting}
        isSelected={selection.isSelected(item.scanIds?.length ? item.scanIds : [item.scanId])}
        onToggleSelected={toggleSelectedEntry}
      />
    ),
    [
      tileWidth,
      pricing,
      hasPricing,
      openCard,
      prefetchCard,
      canListOnMarketplaces,
      showsRouteReasons,
      showsPriceChangeSinceScan,
      showsFinishPrompts,
      showsTokenBackPrompts,
      selection.isSelecting,
      selection.isSelected,
      toggleSelectedEntry,
    ],
  );
  const renderCardListRow = useCallback(
    (item: GroupedScannedCard) => (
      <CollectionCardListRow
        key={item.scanId}
        item={item}
        pricing={pricing}
        sellPrice={sellPriceOf(item.scanId)}
        showsFinishPrompts={showsFinishPrompts}
        showsTokenBackPrompts={showsTokenBackPrompts}
        onOpen={openCard}
        onPrefetch={prefetchCard}
        onShowActions={setActionsEntry}
        isSelecting={selection.isSelecting}
        isSelected={selection.isSelected(item.scanIds?.length ? item.scanIds : [item.scanId])}
        onToggleSelected={toggleSelectedEntry}
      />
    ),
    [pricing, sellPriceOf, showsFinishPrompts, showsTokenBackPrompts, openCard, prefetchCard, selection.isSelecting, selection.isSelected, toggleSelectedEntry],
  );
  const listRowCount = gridTiles.length;
  const allSelected = totalCards != null && totalCards > 0 && selection.selectedCount >= totalCards;
  const collectionMenuOptions =
    totalCards != null && totalCards > 0
      ? [{ value: "export", label: t("export.button") }, ...collectionActions.options]
      : collectionActions.options;

  const sharedListProps = {
    keyboardShouldPersistTaps: "handled" as const,
    contentContainerStyle: {
      paddingHorizontal: CARD_GRID_GUTTER,
      paddingBottom: SPACING.xxl + BUTTON_HEIGHTS.md + SPACING.lg,
      gap: CARD_GRID_GAP_Y,
    },
    onEndReachedThreshold: LIST_END_THRESHOLD,
    windowSize: CARD_GRID_LIST_WINDOW_SIZE,
    onScroll: trackScrollOffset,
    onMomentumScrollEnd: () => persistViewMemory(),
    onScrollEndDrag: () => persistViewMemory(),
    scrollEventThrottle: COLLECTION_SCROLL_EVENT_THROTTLE_MS,
    onContentSizeChange: restoreScrollPosition,
    onEndReached: () => {
      if (cards.hasNextPage && !cards.isFetchingNextPage) void cards.fetchNextPage();
    },
    refreshControl: (
      <PullToRefreshControl
        onRefresh={() =>
          Promise.all([
            cards.refetch(),
            summary.refetch(),
            scanTimelineGrouping ? scanTimelineBuckets.refetch() : null,
          ])
        }
      />
    ),
    ListHeaderComponent: (
      <View style={{ gap: SPACING.md, paddingBottom: isListView ? SPACING.md : 0 }}>
        <CardQuickFilters
          filters={filters}
          onChange={setFilters}
          activeFilterCount={activeFilterCount}
          onClear={clearFilters}
          breakdown={breakdown}
          offersNeedsReview={false}
          leadingChips={
            <>
              {reviewFirstScanId ? (
                <FilterChip
                  tone="info"
                  icon="check"
                  selectionRole="button"
                  selected={false}
                  label={t("collection.reviewBadge", { count: reviewQueue.data?.total ?? 0 })}
                  onPress={openReview}
                />
              ) : null}
              {stream.unmatchedCount > 0 ? (
                <FilterChip
                  tone="warning"
                  icon="help"
                  selectionRole="button"
                  selected={false}
                  label={t("unmatchedCards.badge", { count: stream.unmatchedCount })}
                  onPress={openUnmatched}
                />
              ) : null}
            </>
          }
        />
        {totalCards ? (
          <CardListFigures
            figures={[
              t("collection.cardsCount", { count: totalCards }),
              isUnfilteredView && hasPricing ? pricing.format(stats.totalValue) : null,
            ]}
            privateLabel={collection?.isPrivate ? t("collections.private") : null}
            accessibilityHint={t("collection.viewStats")}
            onPress={openStats}
          />
        ) : null}
        {openBuy ? <OpenIntakeNotice lot={openBuy} /> : null}
        <BulkJobSections subjectGuid={guid} />
        {stream.errors.map((message, index) => (
          <Callout key={`${index}-${message}`} tone="destructive" title={t("monitor.scanError")} description={message} />
        ))}
        {cards.isError ? (
          <Callout
            tone="destructive"
            title={t("collections.cardsLoadFailed")}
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
      </View>
    ),
    ListEmptyComponent: cards.isPending ? (
      <CollectionGridSkeleton tileWidth={tileWidth} />
    ) : collection?.sortsByGame ? (
      <EmptyState
        icon="collections"
        title={t("collections.gameSort.emptyTitle")}
        description={t("collections.gameSort.emptyDescription")}
      />
    ) : (
      <EmptyState
        icon={isUnfilteredView ? "collections" : "search"}
        title={
          activeFilterCount > 0
            ? t("collection.noFilterMatches")
            : debounced
              ? t("collection.noMatches")
              : t("collection.noCardsYet")
        }
        description={
          activeFilterCount > 0
            ? t("collection.noFilterMatchesDescription")
            : isUnfilteredView
              ? t("collection.noCardsYetDescription")
              : undefined
        }
        action={
          activeFilterCount > 0 ? (
            <Button variant="secondary" label={t("collection.clearFilters", { count: activeFilterCount })} onPress={clearFilters} />
          ) : isUnfilteredView ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: SPACING.sm }}>
              <Button variant="secondary" icon="plus" label={t("collections.addCard")} onPress={() => runAction("addCard")} />
              <Button
                variant="secondary"
                label={t("collections.importCsv.button")}
                onPress={() => runAction("importCsv")}
              />
            </View>
          ) : undefined
        }
      />
    ),
    ListFooterComponent: cards.isFetchingNextPage ? (
      <ListLoadingFooter accessibilityLabel={t("collection.loadingMoreCards")} />
    ) : undefined,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={collection?.name ?? (collectionsPending ? undefined : t("collections.title"))}
        onBack={onBack}
        actions={
          collection ? (
            <>
              <IconButton
                icon={selection.isSelecting ? "close" : "checkAll"}
                accessibilityLabel={selection.isSelecting ? t("cardBulk.doneSelecting") : t("cardBulk.select")}
                onPress={selection.isSelecting ? stopSelecting : selection.startSelecting}
              />
              <IconButton icon="more" accessibilityLabel={t("collections.actions")} onPress={() => setActionsOpen(true)} />
            </>
          ) : null
        }
      >
        <CardToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder={t("collection.searchPlaceholder")}
          searchAccessibilityLabel={t("collections.search")}
          activeSortAndFilterCount={activeSortAndFilterCount}
          onOpenViewOptions={() => setViewOptionsOpen(true)}
        />
        {selection.isSelecting ? (
          <CardSelectionBar
            selectedCount={selection.selectedCount + selectedUnmatchedCount}
            allSelected={allSelected}
            selectingAll={selectAll.isPending}
            actionsDisabled={selectAll.isPending}
            onToggleSelectAll={() => {
              if (!allSelected) {
                selectAll.mutate();
                return;
              }
              selection.clear();
              unmatchedSelection.clear();
            }}
            onOpenActions={() => setBulkActionsOpen(true)}
          />
        ) : null}
      </PageHeader>

      {empty.isError || remove.isError ? (
        <View style={{ paddingHorizontal: CARD_GRID_GUTTER, paddingTop: SPACING.md }}>
          <Callout tone="destructive" title={empty.isError ? t("collections.emptyFailed") : t("collections.deleteFailed")} />
        </View>
      ) : null}
      <OptionSheet
        visible={actionsOpen}
        title={collection?.name ?? t("collections.actions")}
        options={collectionMenuOptions}
        selected={[]}
        onSelect={runAction}
        onClose={() => setActionsOpen(false)}
      />

      <RefreshingList isRefreshing={cards.isPlaceholderData}>
        {scanTimelineGrouping ? (
          <FlatList<ScanTimelineListRow>
            key={`scan-timeline-${viewMode}-${gridColumns}`}
            ref={(list) => {
              listRef.current = list;
            }}
            data={scanTimelineRows}
            keyExtractor={(row) => row.key}
            {...sharedListProps}
            stickyHeaderIndices={scanTimelineStickyHeaderIndices}
            contentContainerStyle={{ ...sharedListProps.contentContainerStyle, gap: isListView ? 0 : CARD_GRID_GAP_Y }}
            renderItem={({ item: row }) =>
              row.kind === "header" ? (
                <BlurView
                  tint={SCAN_TIMELINE_HEADER_BLUR_TINT}
                  intensity={SCAN_TIMELINE_HEADER_BLUR_INTENSITY}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: SPACING.md,
                    paddingVertical: SPACING.sm,
                  }}
                >
                  <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: SPACING.sm,
                      flexShrink: 1,
                      paddingHorizontal: SPACING.md,
                      paddingVertical: SPACING.xs,
                      borderRadius: RADIUS.full,
                      backgroundColor: colors.tonal,
                    }}
                  >
                    <AppText size="xs" weight="semibold" accessibilityRole="header" numberOfLines={1} style={{ flexShrink: 1 }}>
                      {formatScanTimelineBucketLabel(row.bucketKey, scanTimelineGrouping, i18n.language)}
                    </AppText>
                    <AppText size="xs" tone="secondary">
                      {t("collection.scanTimelineBlockCount", { count: row.cardCount })}
                    </AppText>
                  </View>
                  <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
                </BlurView>
              ) : isListView ? (
                <ListGroupItem
                  index={scanTimelineListPositions.get(row.key)?.index ?? 0}
                  count={scanTimelineListPositions.get(row.key)?.count ?? 1}
                >
                  {row.cards.map(renderCardListRow)}
                </ListGroupItem>
              ) : (
                <View style={{ flexDirection: "row", gap: CARD_GRID_GAP_X }}>
                  {row.cards.map(renderCardTile)}
                </View>
              )
            }
          />
        ) : (
          <FlatList<CardGridTile>
            key={`cards-${viewMode}-${gridColumns}`}
            ref={(list) => {
              listRef.current = list;
            }}
            data={gridTiles}
            keyExtractor={(tile) =>
              tile.kind === "moreUnmatched" ? `more-unmatched-${tile.position}` : `${tile.kind}-${tile.entry.scanId}`
            }
            numColumns={gridColumns}
            columnWrapperStyle={isListView ? undefined : { gap: CARD_GRID_GAP_X }}
            {...sharedListProps}
            contentContainerStyle={{ ...sharedListProps.contentContainerStyle, gap: isListView ? 0 : CARD_GRID_GAP_Y }}
            renderItem={({ item: tile, index }) =>
              tile.kind === "card" ? (
                isListView ? (
                  <ListGroupItem index={index} count={listRowCount}>
                    {renderCardListRow(tile.entry)}
                  </ListGroupItem>
                ) : (
                  renderCardTile(tile.entry)
                )
              ) : tile.kind === "unmatched" ? (
                <CollectionUnmatchedTile
                  entry={tile.entry}
                  width={tileWidth}
                  onOpen={openUnmatchedCard}
                  onLongPress={showsUnmatchedCardActions ? setUnmatchedActionsEntry : undefined}
                  isSelecting={selection.isSelecting}
                  isSelected={unmatchedSelection.isSelected(tile.entry.scanId)}
                  onToggleSelected={showsUnmatchedCardActions ? unmatchedSelection.toggle : undefined}
                />
              ) : (
                <CollectionMoreUnmatchedTile hiddenCount={tile.hiddenCount} width={tileWidth} onOpen={openUnmatched} />
              )
            }
          />
        )}
      </RefreshingList>
      {collection && !selection.isSelecting ? (
        <Animated.View
          entering={FadeIn.duration(TRANSIENT_ENTER_MS)}
          exiting={FadeOut.duration(TRANSIENT_EXIT_MS)}
          pointerEvents="box-none"
          style={{ position: "absolute", right: SCREEN_GUTTER, bottom: SCREEN_GUTTER }}
        >
          {isScanLabelShown ? (
            <Button
              icon="scan"
              label={t("collections.scan")}
              accessibilityLabel={t("collections.scanInto")}
              onPress={scanIntoCollection}
              style={{ ...FLOATING_BUTTON_SHADOW, shadowColor: colors.popoverShadow }}
            />
          ) : (
            <IconButton
              icon="scan"
              variant="primary"
              size={BUTTON_HEIGHTS.md}
              accessibilityLabel={t("collections.scanInto")}
              onPress={scanIntoCollection}
            />
          )}
        </Animated.View>
      ) : null}
      <CardViewOptionsSheet
        visible={viewOptionsOpen}
        viewMode={viewMode}
        onViewModeChange={changeViewMode}
        grouped={grouped}
        onGroupedChange={setGrouped}
        scanTimeline={scanTimeline}
        onScanTimelineChange={changeScanTimeline}
        sortOptions={sortOptions}
        thenSortOptions={thenSortOptions}
        onSortChange={(value) => setSort(value === "scan-desc" ? null : value)}
        filters={filters}
        filterableFields={filterableFields}
        showsAdvancedFilters={showsAdvancedFilters}
        breakdown={breakdown}
        binCount={binCount}
        openBuyGuid={openBuy?.guid ?? null}
        cardSize={cardSize}
        onCardSizeChange={isListView ? undefined : changeCardSize}
        onChange={setFilters}
        onClose={() => setViewOptionsOpen(false)}
      />
      <CardBulkActionsSheet
        visible={bulkActionsOpen}
        references={selection.references}
        exportName={collection?.name ?? "collection"}
        onClose={() => setBulkActionsOpen(false)}
        onFinished={stopSelecting}
        unmatchedActions={
          selectedUnmatchedCount > 0
            ? {
                count: selectedUnmatchedCount,
                isBusy: retryUnmatched.isRetrying || unmatchedBulkActions.isRemoving,
                onRetry: unmatchedBulkActions.confirmRetry,
                onRemove: unmatchedBulkActions.confirmRemove,
              }
            : undefined
        }
      />
      <CardActionsSheet
        entry={actionsEntry}
        collectionGuid={guid}
        foilOptions={foilOptions}
        onSelect={(entry) => {
          selection.startSelecting();
          toggleSelectedEntry(entry);
        }}
        onClose={() => setActionsEntry(null)}
      />
      <UnmatchedScanActionsSheet
        scan={unmatchedActionsEntry}
        collectionGuid={guid}
        onClose={() => setUnmatchedActionsEntry(null)}
        onRetry={retryUnmatched.isRetrying ? undefined : (scanId) => void retryUnmatched.start([scanId])}
        onSelect={startSelectingUnmatched}
      />
    </View>
  );
}
