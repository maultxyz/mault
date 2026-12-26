import type { CardGridProps, SelectToggleOptions } from "@/lib/interfaces/cards";
import { AddCardButtonGroup } from "@/features/cards/components/add-card-button-group";
import { useHiddenDownloadedCount } from "@/features/cards/api/use-hidden-downloaded-count";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DeleteDialog } from "@/components/delete-dialog";
import { SelectionActionBar } from "@/components/selection-action-bar";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { BulkJobCallouts } from "@/features/bulk-jobs/components/bulk-job-callout";
import { ListPagination } from "@/components/list-pagination";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ListSkeleton } from "@/components/list-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { useModuleCount } from "@/features/calibration/api/use-module-count";
import { NoGameBanner } from "@/features/bins/components/no-game-banner";
import { useCardQueryState } from "@/features/cards/api/use-card-filter-sort";
import {
  useCardGridDensity,
  useCardViewPreferences,
  useReviewLayout,
} from "@/features/cards/api/use-card-view-preferences";
import { useCardFilters } from "@/features/cards/api/use-card-filters";
import { useFoilOptions } from "@/features/cards/api/use-foil-options";
import { CardDetailPanel } from "@/features/cards/components/card-detail-panel";
import { CardDetailPanelSkeleton } from "@/features/cards/components/card-detail-panel-skeleton";
import { CardDetailOverlay } from "@/features/cards/components/card-detail-overlay";
import { useEffectiveCardDetailViewMode } from "@/hooks/use-card-detail-view-mode";
import { ScannedCardGridSkeleton } from "@/features/cards/components/scanned-card-grid-skeleton";
import { ScannedCardGridTile } from "@/features/cards/components/scanned-card-grid-tile";
import { AddCardDialog } from "@/features/cards/components/add-card-dialog";
import { QuickAddDialog } from "@/features/cards/components/quick-add-dialog";
import { ExternalCardDropOverlay } from "@/features/cards/components/external-card-drop-overlay";
import { useExternalCardDrop } from "@/features/cards/api/use-external-card-drop";
import { CollectionCsvImportDialog } from "@/features/cards/components/collection-csv-import-dialog";
import { PendingScanCardItem } from "@/features/cards/components/pending-scan-card-item";
import { usePendingScanCards } from "@/features/cards/api/use-pending-scan-cards";
import { useDocumentScan } from "@/features/scanner/api/use-document-scan";
import { useScanImageImport } from "@/features/scanner/api/use-scan-image-import";
import { ScanImageImportDialog } from "@/features/scanner/components/scan-image-import-dialog";
import { CardToolbar } from "@/features/cards/components/card-toolbar";
import { ExportedCardsDialog } from "@/features/cards/components/exported-cards-dialog";
import { StorageDeleteWarning } from "@/features/cards/components/storage-delete-warning";
import { ScannedCardTable } from "@/features/cards/components/scanned-card-table";
import { ReviewGrid } from "@/features/cards/components/review-grid";
import { SessionSummaryDialog } from "@/features/cards/components/session-summary-dialog";
import { useStorageAccess } from "@/features/storage/api/use-storage-access";
import { useMoveCardsToLocation } from "@/features/storage/api/use-storage-locations";
import { useMoveCardsToCollection } from "@/features/collections/api/use-move-cards-to-collection";
import { CardBulkSellMenu } from "@/features/business/components/card-bulk-sell-menu";
import { CardBulkEditMenu } from "@/features/cards/components/card-bulk-edit-menu";
import { useOpenBuy } from "@/features/business/api/use-open-buy";
import {
  useAvailableCardTags,
  useMarketplaceListingsEnabled,
} from "@/features/business/api/use-marketplace-listings-enabled";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useMoveTargetCollections } from "@/features/collections/api/use-move-target-collections";
import { MoveToLocationDialog } from "@/features/storage/components/move-to-location-dialog";
import {
  downloadCollectionCsv,
  type ExportAdapter,
} from "@/features/cards/lib/export";
import { useExportListingPrompt } from "@/features/cards/api/use-export-listing-prompt";
import {
  useIncludesUnmatchedExportCards,
  warnAboutUnmatchedExportCards,
} from "@/features/cards/api/use-unmatched-export-cards-warning";
import { ExportListingDialog } from "@/features/cards/components/export-listing-dialog";
import { useExportAdapters } from "@/features/csv-export-templates/api/use-export-adapters";
import { ExportFormatMenuItems } from "@/features/csv-export-templates/components/export-format-menu-items";
import {
  collectionCardGridPageQueryOptions,
  collectionCardPositionQueryOptions,
  collectionCardsPageQueryOptions,
  collectionCardsCountQueryOptions,
  fetchCollectionReviewCardPage,
  loadCollectionCardIds,
  scanTimelineBucketsQueryOptions,
  scanTimelineCardsQueryOptions,
  unmatchedCardsPageQueryOptions,
} from "@/features/collections/api/collection-cards";
import {
  clearUnmatchedScans,
  removeUnmatchedScan,
} from "@/features/collections/api/collections";
import { useInlineUnmatchedCards } from "@/features/scanner/api/use-inline-unmatched-cards";
import { useUnmatchedCardsInGrid } from "@/features/scanner/api/use-unmatched-cards-in-grid";
import { MoreUnmatchedCardsTile } from "@/features/scanner/components/more-unmatched-cards-tile";
import { UnmatchedCardContextMenu } from "@/features/scanner/components/unmatched-card-context-menu";
import { UnmatchedCardTile } from "@/features/scanner/components/unmatched-card-tile";
import { useRetryUnmatchedCards } from "@/features/scanner/api/use-retry-unmatched-cards";
import { useUnmatchedBulkActions } from "@/features/scanner/api/use-unmatched-bulk-actions";
import { useUnmatchedCardSelection } from "@/features/scanner/api/use-unmatched-card-selection";
import { UnmatchedCardsGridDialog } from "@/features/scanner/components/unmatched-cards-grid-dialog";
import { CardScanTimeline } from "@/features/cards/components/card-scan-timeline";
import { useCollectionCardsSummary } from "@/features/collections/api/use-collection-cards";
import { useStoredCardCount } from "@/features/collections/api/use-stored-card-count";
import { useRememberedCardView } from "@/features/cards/api/use-remembered-card-view";
import { useViewedCollectionBulkEdits } from "@/features/collections/api/use-viewed-collection-bulk-edits";
import { useCollectionCardActions } from "@/features/collections/api/use-collection-card-actions";
import { useMarkCardsDownloaded } from "@/features/collections/api/use-mark-cards-downloaded";
import { useViewedCollection } from "@/features/collections/api/use-viewed-collection";
import { CardFilterSidebar } from "@/features/cards/components/card-filter-sidebar";
import { CardResultsHeader } from "@/features/cards/components/card-results-header";
import { useCardFilterSidebarOpen } from "@/features/cards/api/use-card-filter-sidebar-open";
import { ShareMonitorLinkDialog } from "@/features/collections/components/share-monitor-link-dialog";
import { CardDetailScopeContext } from "@/features/cards/api/use-card-detail-scope";
import {
  loadCollectionPositionStep,
  usePrefetchDetailCards,
} from "@/features/cards/api/use-prefetch-detail-cards";
import { collectionViewPath } from "@/lib/constants/collections";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { cn } from "@/lib/utils";
import { useSkeletonReveal } from "@/hooks/use-skeleton-reveal";
import { useElementHeight } from "@/hooks/use-element-height";
import {
  CARD_GRID_DENSITY_CLASS,
  CARD_GRID_SELECTION_GROUP_CLASS,
  SELECTION_ACTION_BAR_BUTTON_CLASS,
  SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS,
} from "@/lib/constants/card-grid";
import type {
  CardGridLocationState,
  OpenScanOptions,
} from "@/lib/interfaces/cards";
import {
  cardGridPathKeepingSearchParams,
  readPageNumberSearchParam,
  writePageNumberSearchParam,
} from "@/lib/card-search-params";
import {
  IconAlbum,
  IconBox,
  IconChevronDown,
  IconDownload,
  IconFileImport,
  IconLoader2,
  IconPhotoUp,
  IconTextScan2,
} from "@tabler/icons-react";
import {
  buildCardGridTiles,
  type CardCondition,
  READY_TO_LIST_CARD_TAG,
  computeBinCount,
  EMPTY_CARD_FILTERS,
  UNMATCHED_PREVIEW_COUNT,
  type CardGridTile,
  deviceTimeZone,
  groupCardsByScanTime,
  toReviewGridCard,
  type GroupedScannedCard,
  type MarketplaceKey,
  type ScanTimelineBlock,
  hasAlternativeMatches,
} from "@magic-vault/shared";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { setPageSize, usePageSize } from "@/lib/page-size-store";
import { useTranslation } from "react-i18next";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { useScanSelection } from "@/hooks/use-scan-selection";
import {
  groupedCardKey,
  gridTileSelectionKey,
  groupedCardScanIds,
} from "@/features/cards/lib/grouped-card-selection";
import { useReviewSession } from "@/hooks/use-review-session";
import { useReviewQueueSession } from "@/features/cards/api/use-review-queue";
import { reviewQueueStore } from "@/features/cards/lib/review-queue-store";
import { toast } from "@/lib/toast";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  CARD_GRID_PAGE_PARAM,
  CARD_REVIEW_GRID_PARAM_VALUE,
  CARD_REVIEW_SEARCH_PARAM,
} from "@/lib/constants/cards";
import { useCollectionLocks, useSessionViewersByGuid } from "@/lib/app-stream";

export function CardGrid({ toolbarLeading, offersFilterSidebar = false }: CardGridProps = {}) {
  const { t } = useTranslation("cards");
  const {
    collection: viewedCollection,
    isViewingOther: readOnly,
    isLoading: collectionsLoading,
    isError: collectionsLoadFailed,
    refetch: refetchCollections,
  } = useViewedCollection();
  const viewedCardActions = useCollectionCardActions(viewedCollection?.guid);
  const {
    deleteCards,
    setCardsCondition,
    setCardsTags,
    setCardsFoilType,
  } = useViewedCollectionBulkEdits();
  const {
    clearCards,
    correctCard,
    sessionScanCount,
    removeUnmatchedCard,
    removeAllUnmatchedCards,
  } = useScannedCards();
  const inlineUnmatched = useInlineUnmatchedCards();
  const { isEnabled: showsUnmatchedCardsInGrid } = useUnmatchedCardsInGrid();
  const collectionGuid = viewedCollection?.guid;
  const retryUnmatched = useRetryUnmatchedCards(collectionGuid ?? "");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [addCardOpen, setAddCardOpen] = useState(false);
  const [addCardInitialQuery, setAddCardInitialQuery] = useState("");
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [shareLinkOpen, setShareLinkOpen] = useState(false);
  const [importScansOpen, setImportScansOpen] = useState(false);
  const [importCsvOpen, setImportCsvOpen] = useState(false);
  const [importDeckLink, setImportDeckLink] = useState("");
  const scanImageImport = useScanImageImport(collectionGuid);
  const documentScan = useDocumentScan(
    scanImageImport,
    collectionGuid,
    importScansOpen,
  );
  const { locks, currentUserId } = useCollectionLocks();
  const isScanningActive = !!(
    viewedCollection && locks[viewedCollection.guid]?.userId === currentUserId
  );
  const viewersByGuid = useSessionViewersByGuid();
  const viewers =
    isScanningActive && viewedCollection
      ? viewersByGuid[viewedCollection.guid]?.filter(
          (v) => v.userId !== currentUserId,
        )
      : undefined;
  const { filters, setFilters } = useCardFilters();
  const { openBuy, acceptingBuy, hasLoaded: hasLoadedOpenBuys } = useOpenBuy(collectionGuid);
  const openBuyGuid = (openBuy ?? acceptingBuy)?.guid ?? null;
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const availableCardTags = useAvailableCardTags();
  const showsRouteReasons = useFeatureFlag("routeReasons");
  useEffect(() => {
    if (!filters.intakeLotGuid || !hasLoadedOpenBuys) return;
    if (filters.intakeLotGuid === openBuyGuid) return;
    setFilters({ ...filters, intakeLotGuid: null });
  }, [filters, setFilters, hasLoadedOpenBuys, openBuyGuid]);
  const fieldDefinitions = useMemo(
    () => viewedCollection?.game?.fieldDefinitions ?? [],
    [viewedCollection?.game?.fieldDefinitions],
  );
  const moduleCount = useModuleCount();
  const foilOptions = useFoilOptions();
  const {
    searchQuery,
    setSearchQuery,
    sortKey,
    setSortKey,
    sortableFields,
    filterableFields,
    showsAdvancedFilters,
    activeFilterCount,
  } = useCardQueryState(
    fieldDefinitions,
    { filters, setFilters },
    { persistsSearchAndSortInUrl: true, offersDuplicatesSort: true },
  );
  useRememberedCardView({
    collectionGuid: viewedCollection?.guid,
    sortKey,
    setSortKey,
    filters,
    setFilters,
    activeFilterCount,
  });
  const {
    summary,
    allStats: stats,
    totalCount,
  } = useCollectionCardsSummary();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const { scanId: openScanId } = useParams<{ scanId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const wasOpenedFromCardGrid =
    (location.state as CardGridLocationState | null)?.wasOpenedFromCardGrid ===
    true;
  const reviewParam = searchParams.get(CARD_REVIEW_SEARCH_PARAM);
  const isReviewing = reviewParam === "1";
  const isGridReviewing =
    !openScanId && reviewParam === CARD_REVIEW_GRID_PARAM_VALUE;
  const isMobile = useIsMobile();
  const hasMobileQuickAdd = useFeatureFlag("mobileScanTools");
  const canQuickAdd = !isMobile || hasMobileQuickAdd;
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useCardFilterSidebarOpen();
  const hasFilterSidebar = offersFilterSidebar && showsAdvancedFilters && !isMobile;
  const { isDraggingCard } = useExternalCardDrop({
    collectionGuid: viewedCollection?.guid,
    isEnabled: !!viewedCollection && !isMobile && !isGridReviewing,
    onNeedsPrintingChoice: (cardName) => {
      setAddCardInitialQuery(cardName);
      setAddCardOpen(true);
    },
    onDeckLinkDrop: (deckLink) => {
      setImportDeckLink(deckLink);
      setImportCsvOpen(true);
    },
  });
  const [reviewLayout, setReviewLayout] = useReviewLayout();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const basePath =
    readOnly && viewedCollection
      ? collectionViewPath(viewedCollection.guid)
      : "/app";
  const setOpenScanId = useCallback(
    (scanId: string | null, { inReviewMode = false }: OpenScanOptions = {}) => {
      if (!scanId) {
        if (wasOpenedFromCardGrid) {
          navigate(-1);
          return;
        }
        navigate(cardGridPathKeepingSearchParams(basePath, searchParams, null), {
          replace: true,
        });
        return;
      }
      const cardPath = cardGridPathKeepingSearchParams(
        `${basePath}/cards/${scanId}`,
        searchParams,
        inReviewMode ? "1" : null,
      );
      const isOpeningFromCardGrid =
        !openScanId && !inReviewMode && !isGridReviewing;
      if (isOpeningFromCardGrid) {
        const cardGridLocationState: CardGridLocationState = {
          wasOpenedFromCardGrid: true,
        };
        navigate(cardPath, { state: cardGridLocationState });
        return;
      }
      navigate(cardPath, { replace: true, state: location.state });
    },
    [
      navigate,
      basePath,
      searchParams,
      wasOpenedFromCardGrid,
      openScanId,
      isGridReviewing,
      location.state,
    ],
  );
  const openReviewGrid = useCallback(() => {
    setReviewLayout("grid");
    navigate(
      cardGridPathKeepingSearchParams(
        basePath,
        searchParams,
        CARD_REVIEW_GRID_PARAM_VALUE,
      ),
      { replace: true },
    );
  }, [navigate, basePath, searchParams, setReviewLayout]);
  const page =
    readPageNumberSearchParam(searchParams, CARD_GRID_PAGE_PARAM) - 1;
  const setPage = useCallback(
    (nextPage: number) => {
      if (nextPage === page) return;
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          writePageNumberSearchParam(next, CARD_GRID_PAGE_PARAM, nextPage + 1);
          return next;
        },
        { replace: true, state: location.state },
      );
    },
    [page, setSearchParams, location.state],
  );
  const pageSize = usePageSize();
  const changePageSize = (nextPageSize: number) => {
    setPageSize(nextPageSize);
    setPage(0);
  };
  const {
    viewMode,
    handleViewModeChange,
    groupDuplicates,
    handleGroupDuplicatesChange,
    scanTimeline,
    handleScanTimelineChange,
  } = useCardViewPreferences();
  const scanTimelineGrouping = scanTimeline === "off" ? null : scanTimeline;
  const [toolbarElement, setToolbarElement] = useState<HTMLDivElement | null>(
    null,
  );
  const toolbarHeight = useElementHeight(toolbarElement);
  const [density, handleDensityChange] = useCardGridDensity();

  const cardsQuery = useMemo(
    () => ({
      search: searchQuery.toLowerCase().trim(),
      sort: scanTimelineGrouping ? null : sortKey,
      filters,
      grouped: scanTimelineGrouping ? false : groupDuplicates,
    }),
    [searchQuery, sortKey, filters, groupDuplicates, scanTimelineGrouping],
  );
  const reviewQuery = useMemo(
    () => ({ ...cardsQuery, unreviewed: true }),
    [cardsQuery],
  );
  const { data: openPosition, isPending: openPositionPending } = useQuery(
    collectionCardPositionQueryOptions(
      collectionGuid,
      openScanId,
      isReviewing ? reviewQuery : cardsQuery,
    ),
  );
  const openEntry =
    openPosition && openPosition.entry.scanId === openScanId
      ? openPosition.entry
      : null;
  const detailViewMode = useEffectiveCardDetailViewMode(isReviewing);
  const showsDetailInPlace = detailViewMode === "page";
  const isCardListHidden =
    isGridReviewing ||
    (showsDetailInPlace && !!openScanId && (openPositionPending || !!openEntry));
  const [reviewTotal, setReviewTotal] = useState<number | null>(null);
  const { data: reviewCount } = useQuery({
    ...collectionCardsCountQueryOptions(collectionGuid, reviewQuery),
    enabled: !!collectionGuid,
  });
  const reviewSession = useReviewSession(openScanId, isReviewing);
  const reviewQueueSession = useReviewQueueSession();
  const reviewGridQuery = useMemo(
    () => ({ ...reviewQuery, grouped: false }),
    [reviewQuery],
  );
  const reviewGridPage = useQuery({
    ...collectionCardsPageQueryOptions(collectionGuid, reviewGridQuery, 0),
    enabled: isGridReviewing && !!collectionGuid,
    placeholderData: undefined,
  });
  const reviewGridCards = useMemo(
    () =>
      collectionGuid
        ? (reviewGridPage.data?.items ?? []).map((entry) =>
            toReviewGridCard(collectionGuid, entry),
          )
        : [],
    [collectionGuid, reviewGridPage.data],
  );

  const pageResetScopeRef = useRef({ cardsQuery, collectionGuid });
  useEffect(() => {
    const previousScope = pageResetScopeRef.current;
    pageResetScopeRef.current = { cardsQuery, collectionGuid };
    const collectionChanged =
      !!previousScope.collectionGuid &&
      previousScope.collectionGuid !== collectionGuid;
    if (previousScope.cardsQuery === cardsQuery && !collectionChanged) return;
    setPage(0);
  }, [cardsQuery, collectionGuid, setPage]);

  const isOneByOneReviewing =
    isReviewing && !!openScanId && !!collectionGuid;
  useEffect(() => {
    if (!isOneByOneReviewing) {
      reviewQueueStore.stop();
      return;
    }
    if (reviewQueueSession?.collectionGuid !== collectionGuid) {
      reviewQueueStore.start(collectionGuid!, reviewGridQuery);
    }
    reviewQueueStore.setCurrent(openScanId!);
  }, [
    isOneByOneReviewing,
    reviewQueueSession?.collectionGuid,
    collectionGuid,
    reviewGridQuery,
    openScanId,
  ]);
  useEffect(() => () => reviewQueueStore.stop(), []);

  const pageQuery = useQuery({
    ...collectionCardGridPageQueryOptions(
      collectionGuid,
      cardsQuery,
      page,
      pageSize,
      showsUnmatchedCardsInGrid,
    ),
    enabled: !!collectionGuid && !scanTimelineGrouping && !isCardListHidden,
  });
  const prefetchCardPage = useCallback(
    (oneBasedPage: number) => {
      if (!collectionGuid || scanTimelineGrouping) return;
      void queryClient.prefetchQuery(
        collectionCardGridPageQueryOptions(
          collectionGuid,
          cardsQuery,
          oneBasedPage - 1,
          pageSize,
          showsUnmatchedCardsInGrid,
        ),
      );
    },
    [
      collectionGuid,
      scanTimelineGrouping,
      queryClient,
      cardsQuery,
      pageSize,
      showsUnmatchedCardsInGrid,
    ],
  );
  const scanTimelineTimeZone = useMemo(() => deviceTimeZone(), []);
  const scanTimelineCardsQuery = useInfiniteQuery({
    ...scanTimelineCardsQueryOptions(collectionGuid, cardsQuery),
    enabled: !!collectionGuid && !!scanTimelineGrouping && !isCardListHidden,
  });
  const scanTimelineBucketsQuery = useQuery({
    ...scanTimelineBucketsQueryOptions(
      collectionGuid,
      cardsQuery,
      scanTimelineGrouping ?? "day",
      scanTimelineTimeZone,
    ),
    enabled: !!collectionGuid && !!scanTimelineGrouping && !isCardListHidden,
  });
  const scanTimelinePages = scanTimelineCardsQuery.data?.pages;
  const pageData = scanTimelineGrouping
    ? scanTimelinePages?.[0]
    : pageQuery.data;
  const pagePending = scanTimelineGrouping
    ? scanTimelineCardsQuery.isPending
    : pageQuery.isPending;
  const isCardListRefreshing = scanTimelineGrouping
    ? scanTimelineCardsQuery.isPlaceholderData
    : pageQuery.isPlaceholderData;
  const cardListUpdatedAt = scanTimelineGrouping
    ? scanTimelineCardsQuery.dataUpdatedAt
    : pageQuery.dataUpdatedAt;
  const pagedCards = useMemo(
    () =>
      scanTimelineGrouping
        ? (scanTimelinePages ?? []).flatMap((timelinePage) => timelinePage.items)
        : (pageQuery.data?.items ?? []),
    [scanTimelineGrouping, scanTimelinePages, pageQuery.data],
  );
  const gridTiles = useMemo(
    () =>
      buildCardGridTiles(
        pagedCards,
        scanTimelineGrouping ? undefined : pageQuery.data?.unmatched,
      ),
    [pagedCards, scanTimelineGrouping, pageQuery.data],
  );
  const { data: unmatchedPreview } = useQuery(
    unmatchedCardsPageQueryOptions(collectionGuid, 1, UNMATCHED_PREVIEW_COUNT),
  );
  const unmatchedCount = unmatchedPreview?.total ?? 0;
  const removeInlineUnmatchedCard = (scanId: string) =>
    readOnly && collectionGuid
      ? removeUnmatchedScan(collectionGuid, scanId)
      : removeUnmatchedCard(scanId);
  const removeAllInlineUnmatchedCards = () =>
    readOnly && collectionGuid
      ? clearUnmatchedScans(collectionGuid)
      : removeAllUnmatchedCards();
  const {
    selectedIds,
    setSelectedIds,
    toggleIds: toggleSelect,
    selectItem: handleSelect,
    togglePage: togglePageSelect,
    isItemSelected,
    clearSelection,
  } = useScanSelection({
    pageItems: pagedCards,
    keyOf: groupedCardKey,
    scanIdsOf: groupedCardScanIds,
  });
  const canSelectUnmatchedCards =
    useFeatureFlag("unmatchedCardActions") && collectionGuid != null;
  const unmatchedSelection = useUnmatchedCardSelection();
  const unmatchedBulkActions = useUnmatchedBulkActions({
    collectionGuid: collectionGuid ?? "",
    selection: unmatchedSelection,
    startRetry: retryUnmatched.start,
    removeScan: removeInlineUnmatchedCard,
  });
  const selectedUnmatchedCount = canSelectUnmatchedCards
    ? unmatchedSelection.selectedScanIds.length
    : 0;
  const totalSelectedCount = selectedIds.size + selectedUnmatchedCount;
  const isUnmatchedBulkActionRunning =
    retryUnmatched.isRetrying || unmatchedBulkActions.isRemoving;
  const clearAllSelections = () => {
    clearSelection();
    unmatchedSelection.clear();
  };
  const gridSelectAnchorKeyRef = useRef<string | null>(null);
  const selectableGridTiles = gridTiles.filter(
    (tile) =>
      tile.kind === "card" ||
      (tile.kind === "unmatched" && canSelectUnmatchedCards),
  );
  const selectGridTile = (key: string, { shiftKey }: SelectToggleOptions) => {
    const index = selectableGridTiles.findIndex(
      (tile) => gridTileSelectionKey(tile) === key,
    );
    const target = selectableGridTiles[index];
    if (!target) return;
    const anchorKey = gridSelectAnchorKeyRef.current;
    const anchorIndex = anchorKey
      ? selectableGridTiles.findIndex(
          (tile) => gridTileSelectionKey(tile) === anchorKey,
        )
      : -1;
    gridSelectAnchorKeyRef.current = key;
    const rangeTiles =
      !shiftKey || anchorIndex === -1 || anchorIndex === index
        ? [target]
        : selectableGridTiles.slice(
            Math.min(anchorIndex, index),
            Math.max(anchorIndex, index) + 1,
          );
    const select =
      target.kind === "card"
        ? !isItemSelected(target.entry)
        : target.kind === "unmatched" &&
          !unmatchedSelection.isSelected(target.entry.scanId);
    const cardScanIds = rangeTiles.flatMap((tile) =>
      tile.kind === "card" ? groupedCardScanIds(tile.entry) : [],
    );
    const unmatchedScanIds = rangeTiles.flatMap((tile) =>
      tile.kind === "unmatched" ? [tile.entry.scanId] : [],
    );
    if (cardScanIds.length > 0) {
      setSelectedIds((previous) => {
        const next = new Set(previous);
        for (const scanId of cardScanIds) {
          if (select) next.add(scanId);
          else next.delete(scanId);
        }
        return next;
      });
    }
    if (unmatchedScanIds.length > 0) {
      if (select) unmatchedSelection.selectMany(unmatchedScanIds);
      else unmatchedSelection.deselectMany(unmatchedScanIds);
    }
  };
  const latestSelectGridTileRef = useRef(selectGridTile);
  const latestOpenScanIdRef = useRef(setOpenScanId);
  useLayoutEffect(() => {
    latestSelectGridTileRef.current = selectGridTile;
    latestOpenScanIdRef.current = setOpenScanId;
  });
  const selectCardGridTile = useCallback(
    (key: string, options: SelectToggleOptions) =>
      latestSelectGridTileRef.current(key, options),
    [],
  );
  const openCardGridTile = useCallback(
    (scanId: string) => latestOpenScanIdRef.current(scanId),
    [],
  );
  const scanTimelineBlocks = useMemo(
    () =>
      scanTimelineGrouping
        ? groupCardsByScanTime(
            pagedCards,
            scanTimelineGrouping,
            scanTimelineBucketsQuery.data?.buckets,
          )
        : [],
    [scanTimelineGrouping, pagedCards, scanTimelineBucketsQuery.data],
  );
  const { fetchNextPage: fetchNextScanTimelinePage } = scanTimelineCardsQuery;
  const loadMoreScanTimelineCards = useCallback(() => {
    void fetchNextScanTimelinePage();
  }, [fetchNextScanTimelinePage]);
  const totalCards = pageData?.totalCards ?? 0;
  const hiddenDownloadedCount = useHiddenDownloadedCount(
    cardsQuery,
    !!pageData && totalCards === 0,
  );
  const pageCount = pageData
    ? Math.max(1, Math.ceil(pageData.totalEntries / pageData.pageSize))
    : 1;
  const clampedPage = pageData ? Math.min(page, pageCount - 1) : page;
  const firstEntryIndex = clampedPage * (pageData?.pageSize ?? 0);
  const entryRange = {
    from: firstEntryIndex + 1,
    to: firstEntryIndex + pagedCards.length,
    total: pageData?.totalEntries ?? 0,
  };

  const pendingScanCards = usePendingScanCards(
    collectionGuid,
    cardListUpdatedAt,
  );
  const visiblePendingScanCards =
    viewMode === "grid" && clampedPage === 0 && !scanTimelineGrouping
      ? pendingScanCards
      : [];

  useEffect(() => {
    if (page !== clampedPage) setPage(clampedPage);
  }, [page, clampedPage, setPage]);

  const loadPrefetchStep = useCallback(
    (scanId: string) =>
      loadCollectionPositionStep(
        queryClient,
        collectionGuid!,
        scanId,
        isReviewing ? reviewQuery : cardsQuery,
        isReviewing,
      ),
    [queryClient, collectionGuid, isReviewing, reviewQuery, cardsQuery],
  );
  usePrefetchDetailCards(
    openEntry
      ? isReviewing
        ? reviewSession.resolveNext(openPosition?.nextScanId)
        : openPosition?.nextScanId
      : null,
    !!collectionGuid,
    loadPrefetchStep,
    isReviewing,
  );

  const startOneByOneReview = useCallback(async () => {
    if (!collectionGuid) return;
    try {
      const firstPage = await queryClient.fetchQuery(
        collectionCardsPageQueryOptions(collectionGuid, reviewQuery, 0),
      );
      const first = firstPage.items[0];
      if (!first) {
        toast.info(t("review.nothingLeft"));
        if (isReviewing) {
          navigate(cardGridPathKeepingSearchParams(basePath, searchParams, null), {
            replace: true,
          });
        }
        return;
      }
      setReviewTotal(firstPage.totalCards);
      setOpenScanId(first.scanId, { inReviewMode: true });
    } catch (err) {
      console.error("Failed to start card review:", err);
      toast.error(t("review.startFailed"));
    }
  }, [
    collectionGuid,
    queryClient,
    reviewQuery,
    setOpenScanId,
    t,
    isReviewing,
    navigate,
    basePath,
    searchParams,
  ]);

  const startReview = useCallback(() => {
    if (reviewLayout === "grid") openReviewGrid();
    else void startOneByOneReview();
  }, [reviewLayout, openReviewGrid, startOneByOneReview]);

  const hasStartedLinkedReviewRef = useRef(false);
  useEffect(() => {
    if (openScanId || !isReviewing || !collectionGuid) return;
    if (hasStartedLinkedReviewRef.current) return;
    hasStartedLinkedReviewRef.current = true;
    startReview();
  }, [openScanId, isReviewing, collectionGuid, startReview]);

  const finishReview = useCallback(
    (count: number) => {
      setOpenScanId(null);
      toast.success(t("review.complete", { count: reviewTotal ?? count }));
      setReviewTotal(null);
    },
    [setOpenScanId, reviewTotal, t],
  );

  const allSelected =
    totalCards > 0 &&
    selectedIds.size >= totalCards &&
    pagedCards.every(isItemSelected);

  const [isSelectingAll, setIsSelectingAll] = useState(false);
  const selectAllMatching = useCallback(async () => {
    if (!collectionGuid) return;
    setIsSelectingAll(true);
    try {
      const ids = await loadCollectionCardIds(collectionGuid, cardsQuery);
      setSelectedIds(new Set(ids));
    } catch (err) {
      console.error("Failed to select all cards:", err);
      toast.error(t("cardGrid.selectAllFailed"));
    } finally {
      setIsSelectingAll(false);
    }
  }, [collectionGuid, cardsQuery, setSelectedIds, t]);

  const toggleSelectAll = useCallback(async () => {
    if (allSelected || !collectionGuid) {
      setSelectedIds(new Set());
      return;
    }
    await selectAllMatching();
  }, [allSelected, collectionGuid, selectAllMatching, setSelectedIds]);

  const selectionConditionHandler = (condition: CardCondition) =>
    selectedIds.size > 0 && !openScanId && !isMobile
      ? () => setCardsCondition(Array.from(selectedIds), condition)
      : undefined;

  useHotkeys({
    reviewStart:
      !openScanId && !isGridReviewing && totalCards > 0
        ? startReview
        : undefined,
    clearSelection:
      totalSelectedCount > 0 ? clearAllSelections : undefined,
    deleteSelection:
      openScanId || isMobile
        ? undefined
        : selectedIds.size > 0
          ? () => setConfirmOpen(true)
          : selectedUnmatchedCount > 0
            ? () => unmatchedBulkActions.setIsRemoveDialogOpen(true)
            : undefined,
    selectAll:
      collectionGuid && totalCards > 0 && !allSelected && !isMobile
        ? () => void selectAllMatching()
        : undefined,
    quickAddCards:
      viewedCollection && !isMobile
        ? () => setQuickAddOpen(true)
        : undefined,
    cardToggleFoil:
      selectedIds.size > 0 && !openScanId && !isMobile && foilOptions[0]
        ? () => setCardsFoilType(Array.from(selectedIds), foilOptions[0])
        : undefined,
    cardConditionNM: selectionConditionHandler("NM"),
    cardConditionLP: selectionConditionHandler("LP"),
    cardConditionMP: selectionConditionHandler("MP"),
    cardConditionHP: selectionConditionHandler("HP"),
    cardConditionDMG: selectionConditionHandler("DMG"),
  });

  const toggleScanTimelineBlockSelect = useCallback(
    (block: ScanTimelineBlock<GroupedScannedCard>) =>
      toggleSelect(block.cards.flatMap((entry) => entry.scanIds)),
    [toggleSelect],
  );


  const gameKey = viewedCollection?.game?.key;
  const exportGameKeys = useMemo(() => [gameKey], [gameKey]);
  const exportAdapters = useExportAdapters(exportGameKeys);
  const [exportingSelected, setExportingSelected] = useState(false);
  const [exportedScanIds, setExportedScanIds] = useState<string[] | null>(
    null,
  );
  const exportedCount = exportedScanIds?.length ?? 0;
  const [confirmDeleteExported, setConfirmDeleteExported] = useState(false);
  const markCardsDownloaded = useMarkCardsDownloaded(collectionGuid);
  const { isLocked: storageLocked } = useStorageAccess();
  const { moveCards, isMoving } = useMoveCardsToLocation();
  const moveTargetCollections = useMoveTargetCollections(collectionGuid);
  const { moveToCollection, isMovingToCollection } =
    useMoveCardsToCollection(collectionGuid);
  const selectedStoredCount = useStoredCardCount(
    collectionGuid,
    selectedIds,
    confirmOpen,
  );
  const exportedStoredCount = useStoredCardCount(
    collectionGuid,
    exportedScanIds,
    confirmDeleteExported || (storageLocked && !!exportedScanIds),
  );

  const includesUnmatchedCards = useIncludesUnmatchedExportCards();
  const handleExportSelected = useCallback(
    async (adapter: ExportAdapter, listedOn?: MarketplaceKey | null) => {
      if (!collectionGuid) return;
      setExportingSelected(true);
      try {
        const exportedIds = [...selectedIds];
        const exportName = viewedCollection?.name ?? "collection";
        const unmatchedCards = await downloadCollectionCsv(
          collectionGuid,
          adapter,
          exportName,
          { scanIds: exportedIds, combineDuplicates: true, listedOn, includesUnmatchedCards },
        );
        markCardsDownloaded(exportedIds);
        await warnAboutUnmatchedExportCards(adapter, unmatchedCards, exportName);
        if (!readOnly) setExportedScanIds(exportedIds);
      } catch (err) {
        console.error("Failed to export selected cards:", err);
        toast.error(t("cardGrid.exportSelectedFailed"));
      } finally {
        setExportingSelected(false);
      }
    },
    [
      collectionGuid,
      selectedIds,
      viewedCollection?.name,
      readOnly,
      markCardsDownloaded,
      includesUnmatchedCards,
      t,
    ],
  );

  const exportListingPrompt = useExportListingPrompt(handleExportSelected, selectedIds.size);

  const handleMoveExported = useCallback(
    (locationGuid: string) =>
      moveCards({
        guid: locationGuid,
        scanIds: exportedScanIds ?? [],
        collectionGuid,
      }),
    [moveCards, exportedScanIds, collectionGuid],
  );

  const [moveSelectedOpen, setMoveSelectedOpen] = useState(false);
  const selectedScanIdsToMove = useMemo(
    () => Array.from(selectedIds),
    [selectedIds],
  );
  const handleMoveSelected = useCallback(
    (locationGuid: string) =>
      moveCards({
        guid: locationGuid,
        scanIds: Array.from(selectedIds),
        collectionGuid,
      }),
    [moveCards, selectedIds, collectionGuid],
  );
  const handleMoveSelectedToCollection = useCallback(
    async (targetCollectionGuid: string) => {
      const moved = await moveToCollection(
        Array.from(selectedIds),
        targetCollectionGuid,
      );
      if (moved) setSelectedIds(new Set());
      return moved;
    },
    [moveToCollection, selectedIds, setSelectedIds],
  );

  const handleDeleteExported = useCallback(() => {
    if (!exportedScanIds) return;
    deleteCards(exportedScanIds);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of exportedScanIds) next.delete(id);
      return next;
    });
  }, [exportedScanIds, deleteCards, setSelectedIds]);

  const handleBulkDelete = useCallback(() => {
    deleteCards(Array.from(selectedIds));
    setSelectedIds(new Set());
  }, [deleteCards, selectedIds, setSelectedIds]);

  const handleClearSession = useCallback(async () => {
    clearCards();
  }, [clearCards]);

  const skeletonRevealClass = useSkeletonReveal(
    !!viewedCollection && pagePending && !isCardListHidden,
  );

  if (viewedCollection && pagePending && !isCardListHidden) {
    return (
      <>
        <div className="sticky top-0 z-50 bg-background/95 p-2 border-b">
          <div className="flex min-w-0 flex-row items-center gap-1.5">
            {toolbarLeading}
            <Skeleton className="h-7 min-w-0 flex-1 rounded-lg max-md:h-11" />
            <Skeleton className="size-7 shrink-0 rounded-lg max-md:size-10" />
            <Skeleton className="size-7 shrink-0 rounded-lg max-md:size-10" />
            <Skeleton className="size-7 shrink-0 rounded-lg max-md:size-10" />
            <Skeleton className="h-7 w-24 shrink-0 rounded-lg max-md:h-10" />
          </div>
        </div>
        <div className="p-2 flex-1">
          {viewMode === "list" ? (
            <div className="overflow-hidden rounded-card border bg-card px-2 py-1">
              <ListSkeleton rows={10} leading="thumbnail" hasSubtitle hasTrailing />
            </div>
          ) : (
            <ScannedCardGridSkeleton className={CARD_GRID_DENSITY_CLASS[density]} />
          )}
        </div>
      </>
    );
  }

  if (!collectionsLoading && !viewedCollection && collectionsLoadFailed) {
    return (
      <div className="p-2">
        <LoadErrorCallout
          message={t("cardGrid.loadFailed")}
          onRetry={refetchCollections}
        />
      </div>
    );
  }

  if (!collectionsLoading && !viewedCollection) {
    return (
      <EmptyState
        icon={IconAlbum}
        title={t("cardGrid.noCollectionSelected")}
        description={t("cardGrid.createOrSelectCollection")}
        action={
          <Button
            variant="outline"
            nativeButton={false}
            role="link"
            render={
              <Link to="/app/collections">
                {t("cardGrid.manageCollections")}
              </Link>
            }
          ></Button>
        }
      />
    );
  }

  const cardListLoadFailed = scanTimelineGrouping
    ? scanTimelineCardsQuery.isError
    : pageQuery.isError;
  if (cardListLoadFailed && !pageData) {
    return (
      <div className="p-2">
        <LoadErrorCallout
          message={t("cardGrid.loadFailed")}
          onRetry={() => {
            if (scanTimelineGrouping) void scanTimelineCardsQuery.refetch();
            else void pageQuery.refetch();
          }}
        />
      </div>
    );
  }

  const addCardDialog = viewedCollection && (
    <>
      <AddCardDialog
        open={addCardOpen}
        onOpenChange={(open) => {
          setAddCardOpen(open);
          if (!open) setAddCardInitialQuery("");
        }}
        collectionGuid={viewedCollection.guid}
        initialQuery={addCardInitialQuery}
      />
      {canQuickAdd && (
        <QuickAddDialog
          open={quickAddOpen}
          onOpenChange={setQuickAddOpen}
          collectionGuid={viewedCollection.guid}
        />
      )}
      {isDraggingCard && (
        <ExternalCardDropOverlay collectionName={viewedCollection.name} />
      )}
      <CollectionCsvImportDialog
        open={importCsvOpen}
        onOpenChange={(open) => {
          setImportCsvOpen(open);
          if (!open) setImportDeckLink("");
        }}
        collectionGuid={viewedCollection.guid}
        initialDeckLink={importDeckLink}
      />
      <ScanImageImportDialog
        open={importScansOpen}
        onOpenChange={setImportScansOpen}
        scanImageImport={scanImageImport}
        documentScan={documentScan}
      />
    </>
  );

  const collectionCardCount = summary
    ? totalCount
    : Math.max(viewedCollection?.cardCount ?? 0, totalCards);
  if (collectionCardCount === 0 && visiblePendingScanCards.length === 0) {
    return (
      <>
        <NoGameBanner />
        <BulkJobCallouts subjectGuid={collectionGuid} className="px-2 pt-2" />
        <EmptyState
          className="flex-1"
          title={t("cardGrid.noCardsScanned")}
          description={t("cardGrid.scanToGetStarted")}
          action={
            <div className="flex flex-wrap justify-center gap-1.5">
              <AddCardButtonGroup
                onAddCard={() => setAddCardOpen(true)}
                onQuickAdd={() => setQuickAddOpen(true)}
              />
              <Button
                variant="outline"
                onClick={() => setImportScansOpen(true)}
              >
                <IconPhotoUp />
                {t("importScans.button")}
              </Button>
              <Button
                variant="outline"
                onClick={() => setImportCsvOpen(true)}
              >
                <IconFileImport />
                {t("importCsv.button")}
              </Button>
            </div>
          }
        />
        {addCardDialog}
      </>
    );
  }

  if (isGridReviewing) {
    return (
      <ReviewGrid
        cards={reviewGridCards}
        total={reviewGridPage.data?.totalCards ?? 0}
        isLoading={reviewGridPage.isPending}
        isError={reviewGridPage.isError}
        onRetry={() => void reviewGridPage.refetch()}
        onOpenOneByOne={(card) => {
          setReviewLayout("single");
          setReviewTotal(reviewGridPage.data?.totalCards ?? null);
          setOpenScanId(card.scanId, { inReviewMode: true });
        }}
        onClose={() => setOpenScanId(null)}
        loadReviewCardPage={
          collectionGuid
            ? (reviewPage) =>
                fetchCollectionReviewCardPage(
                  queryClient,
                  collectionGuid,
                  reviewGridQuery,
                  reviewPage,
                )
            : undefined
        }
        onCorrect={(card, correctedCard) =>
          readOnly
            ? viewedCardActions.correctCard(card.scanId, correctedCard)
            : correctCard(card.scanId, correctedCard)
        }
      />
    );
  }

  let openCardDetail: ReactNode = null;
  if (openScanId && !openEntry && openPositionPending) {
    openCardDetail = <CardDetailPanelSkeleton />;
  }

  if (openEntry) {
    const prevScanId = isReviewing
      ? reviewSession.previousScanId
      : (openPosition?.prevScanId ?? null);
    const nextScanId = isReviewing
      ? reviewSession.resolveNext(openPosition?.nextScanId)
      : (openPosition?.nextScanId ?? null);
    const detailPanel = (
      <CardDetailPanel
        scanId={openEntry.scanId}
        currentCard={openEntry.card}
        alternativeMatches={openEntry.alternativeMatches}
        alternativeMatchCount={openEntry.alternativeMatchCount}
        lowConfidenceMatch={openEntry.lowConfidenceMatch}
        wasCorrected={openEntry.corrected}
        isReviewed={openEntry.reviewed}
        isAutoReviewed={openEntry.autoReviewed}
        isDownloaded={openEntry.isDownloaded}
        marketplaceListings={canListOnMarketplaces ? openEntry.marketplaceListings : undefined}
        isReadyToList={canListOnMarketplaces && openEntry.isReadyToList}
        storageLocation={openEntry.storageLocation}
        isFoil={openEntry.isFoil}
        foilType={openEntry.foilType}
        stamp={openEntry.stamp}
        condition={openEntry.condition}
        language={openEntry.language}
        binNumber={openEntry.binNumber}
        isBinEmptied={openEntry.isBinEmptied}
        routeReason={openEntry.routeReason}
        onClose={() => setOpenScanId(null)}
        onRemove={
          readOnly
            ? undefined
            : () => {
                deleteCards([openEntry.scanId]);
                if (isReviewing) {
                  reviewSession.forget(openEntry.scanId);
                  reviewQueueStore.markRemoved(openEntry.scanId);
                }
                setOpenScanId(isReviewing ? nextScanId : null, {
                  inReviewMode: isReviewing,
                });
              }
        }
        onPrev={() =>
          setOpenScanId(prevScanId, { inReviewMode: isReviewing })
        }
        onNext={() =>
          setOpenScanId(nextScanId, { inReviewMode: isReviewing })
        }
        hasPrev={!!prevScanId}
        hasNext={!!nextScanId}
        currentIndex={
          isReviewing ? reviewSession.index : (openPosition?.index ?? 0)
        }
        total={
          isReviewing
            ? Math.max(
                reviewTotal ?? openPosition?.total ?? 0,
                reviewSession.size,
              )
            : (openPosition?.total ?? 0)
        }
        copyIndex={openPosition?.copyIndex ?? -1}
        copyCount={openPosition?.copyCount ?? 1}
        reviewMode={isReviewing}
        onReviewComplete={() => finishReview(openPosition?.total ?? 0)}
        onShowReviewGrid={openReviewGrid}
        onReviewed={reviewQueueStore.markReviewed}
      />
    );
    openCardDetail = readOnly ? (
      <CardDetailScopeContext
        value={{ collection: viewedCollection, actions: viewedCardActions }}
      >
        {detailPanel}
      </CardDetailScopeContext>
    ) : (
      detailPanel
    );
  }

  if (showsDetailInPlace && openCardDetail) return openCardDetail;

  const toCardTableRow = (entry: GroupedScannedCard) => ({
    scanId: entry.scanId,
    scanIds: entry.scanIds,
    card: entry.card,
    binNumber: entry.isBinEmptied ? undefined : entry.binNumber,
    quantity: entry.quantity,
    isFoil: entry.isFoil,
    foilType: entry.foilType,
    stamp: entry.stamp,
    condition: entry.condition,
    isDownloaded: entry.isDownloaded,
    marketplaceListings: canListOnMarketplaces ? entry.marketplaceListings : undefined,
    isReadyToList: canListOnMarketplaces && entry.isReadyToList,
    hasAlternatives: hasAlternativeMatches(entry),
    lowConfidenceMatch: entry.lowConfidenceMatch,
    wasCorrected: entry.corrected,
    isReviewed: entry.reviewed,
    storageLocation: entry.storageLocation,
    isSelected: isItemSelected(entry),
  });

  const renderCardGridItem = (entry: GroupedScannedCard) => (
    <ScannedCardGridTile
      key={entry.scanId}
      entry={entry}
      isSelected={isItemSelected(entry)}
      canListOnMarketplaces={canListOnMarketplaces}
      showsRouteReasons={showsRouteReasons}
      onOpenScan={openCardGridTile}
      onSelectScan={selectCardGridTile}
    />
  );

  const renderGridTile = (tile: CardGridTile) => {
    if (tile.kind === "card") return renderCardGridItem(tile.entry);
    if (tile.kind === "unmatched") {
      const key = `unmatched-${tile.entry.scanId}`;
      const open = () => inlineUnmatched.open(tile.entry.position);
      const toggleUnmatched = (shiftKey: boolean) =>
        selectGridTile(gridTileSelectionKey(tile), { shiftKey });
      const unmatchedTile = (
        <UnmatchedCardTile
          key={key}
          entry={tile.entry}
          onOpen={open}
          className="ring-2 ring-destructive"
          isSelected={
            canSelectUnmatchedCards
              ? unmatchedSelection.isSelected(tile.entry.scanId)
              : undefined
          }
          onToggleSelect={canSelectUnmatchedCards ? toggleUnmatched : undefined}
        />
      );
      if (!collectionGuid) return unmatchedTile;
      return (
        <UnmatchedCardContextMenu
          key={key}
          entry={tile.entry}
          collectionGuid={collectionGuid}
          onOpen={open}
          onRetry={
            retryUnmatched.isRetrying
              ? undefined
              : (scanId) => void retryUnmatched.start([scanId])
          }
          isSelected={unmatchedSelection.isSelected(tile.entry.scanId)}
          onToggleSelect={
            canSelectUnmatchedCards ? () => toggleUnmatched(false) : undefined
          }
          onRemove={removeInlineUnmatchedCard}
        >
          {unmatchedTile}
        </UnmatchedCardContextMenu>
      );
    }
    return (
      <MoreUnmatchedCardsTile
        key={`more-unmatched-${tile.position}`}
        hiddenCount={tile.hiddenCount}
        onOpen={() => inlineUnmatched.open(tile.position)}
      />
    );
  };

  const renderCardList = (
    entries: GroupedScannedCard[],
    stickyHeaderTop?: string,
  ) => (
    <div className="rounded-card border bg-card">
      <ScannedCardTable
        rows={entries.map(toCardTableRow)}
        stickyHeaderTop={stickyHeaderTop}
        showQuantity={groupDuplicates && !scanTimelineGrouping}
        onOpen={(row) => setOpenScanId(row.scanId)}
        onToggleSelect={(row, options) => handleSelect(row.scanId, options)}
        onTogglePageSelect={
          scanTimelineGrouping
            ? () => toggleSelect(entries.flatMap((entry) => entry.scanIds))
            : togglePageSelect
        }
      />
    </div>
  );

  return (
    <>
      <NoGameBanner />
      <BulkJobCallouts subjectGuid={collectionGuid} className="px-2 pt-2" />
      <div
        ref={setToolbarElement}
        className="sticky top-0 z-50 bg-background/95 p-2 border-b"
      >
        <CardToolbar
          leading={toolbarLeading}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          isLoadingCards={isCardListRefreshing}
          sortKey={sortKey}
          onSortChange={setSortKey}
          sortableFields={sortableFields}
          filterableFields={filterableFields}
          showsAdvancedFilters={showsAdvancedFilters}
          onExport={() => setSummaryOpen(true)}
          onStartReview={startReview}
          needsReviewCount={reviewCount?.totalCount ?? 0}
          onShowUnmatched={() => inlineUnmatched.open(null)}
          unmatchedCount={unmatchedCount}
          onAddCard={() => setAddCardOpen(true)}
          onQuickAdd={() => setQuickAddOpen(true)}
          onImportScans={() => setImportScansOpen(true)}
          onImportCsv={() => setImportCsvOpen(true)}
          collectionName={viewedCollection?.name}
          onShareLink={
            collectionGuid && !readOnly ? () => setShareLinkOpen(true) : undefined
          }
          onClearAll={readOnly ? undefined : handleClearSession}
          hasCards={totalCards > 0}
          activeFilters={filters}
          onFiltersChange={setFilters}
          activeFilterCount={activeFilterCount}
          watchers={viewers}
          allSelected={allSelected}
          onToggleSelectAll={toggleSelectAll}
          availableRarities={stats?.rarities}
          availableColors={stats?.colors}
          availableFoilTypes={stats?.foilTypes}
          filterFacets={stats ?? undefined}
          binCount={computeBinCount(moduleCount)}
          openBuyGuid={openBuyGuid}
          cardCount={collectionCardCount}
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
          density={density}
          onDensityChange={handleDensityChange}
          groupDuplicates={groupDuplicates}
          onGroupDuplicatesChange={handleGroupDuplicatesChange}
          scanTimeline={scanTimeline}
          onScanTimelineChange={handleScanTimelineChange}
          isFilterSidebarOpen={isFilterSidebarOpen}
          onFilterSidebarOpenChange={hasFilterSidebar ? setIsFilterSidebarOpen : undefined}
        />
        {collectionGuid && !readOnly && (
          <ShareMonitorLinkDialog
            collectionGuid={collectionGuid}
            open={shareLinkOpen}
            onOpenChange={setShareLinkOpen}
          />
        )}
      </div>
      <div className="flex min-w-0 flex-1">
      {hasFilterSidebar && isFilterSidebarOpen && (
        <CardFilterSidebar
          stickyTop={`${toolbarHeight}px`}
          filterableFields={filterableFields}
          activeFilters={filters}
          onFiltersChange={setFilters}
          availableRarities={stats?.rarities ?? []}
          availableColors={stats?.colors ?? []}
          availableFoilTypes={stats?.foilTypes ?? []}
          filterFacets={stats ?? undefined}
          binCount={computeBinCount(moduleCount)}
          openBuyGuid={openBuyGuid}
          unmatchedCount={unmatchedCount}
          onShowUnmatched={() => inlineUnmatched.open(null)}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
      {hasFilterSidebar && (
        <div className="px-2 pt-2">
          <CardResultsHeader
            sortKey={sortKey}
            onSortChange={setSortKey}
            sortableFields={sortableFields}
            scanTimeline={scanTimeline}
            filterableFields={filterableFields}
            activeFilters={filters}
            onFiltersChange={setFilters}
            availableRarities={stats?.rarities ?? []}
            availableColors={stats?.colors ?? []}
            availableFoilTypes={stats?.foilTypes ?? []}
            filterFacets={stats ?? undefined}
            binCount={computeBinCount(moduleCount)}
            openBuyGuid={openBuyGuid}
          />
        </div>
      )}
      {totalCards === 0 &&
        visiblePendingScanCards.length === 0 &&
        gridTiles.length === 0 && (
        <EmptyState
          className="flex-1"
          title={t("cardGrid.noCardsMatchFilters")}
          description={
            hiddenDownloadedCount > 0
              ? t("cardGrid.downloadedHidden", {
                  count: hiddenDownloadedCount,
                })
              : t("cardGrid.tryAdjusting")
          }
          action={
            hiddenDownloadedCount > 0 ? (
              <Button
                variant="outline"
                onClick={() => setFilters({ ...filters, hideDownloaded: false })}
              >
                <IconDownload />
                {t("cardFilterPopover.showDownloadedCards")}
              </Button>
            ) : activeFilterCount > 0 ? (
              <Button
                variant="outline"
                onClick={() => setFilters(EMPTY_CARD_FILTERS)}
              >
                {t("cardFilterPopover.resetFilters")}
              </Button>
            ) : undefined
          }
        />
      )}
      <div
        aria-busy={isCardListRefreshing}
        className={cn(
          "p-2 flex-1 transition-opacity duration-150 motion-reduce:transition-none",
          CARD_GRID_SELECTION_GROUP_CLASS,
          isCardListRefreshing && "opacity-60",
        )}
      >
        {scanTimelineGrouping ? (
          <CardScanTimeline
            blocks={scanTimelineBlocks}
            grouping={scanTimelineGrouping}
            loadedCardCount={pagedCards.length}
            totalCardCount={pageData?.totalEntries ?? 0}
            hasMoreCards={scanTimelineCardsQuery.hasNextPage}
            isLoadingMoreCards={scanTimelineCardsQuery.isFetchingNextPage}
            onLoadMoreCards={loadMoreScanTimelineCards}
            selectedScanIds={selectedIds}
            stickyHeaderTopOffset={toolbarHeight}
            onToggleBlockSelect={toggleScanTimelineBlockSelect}
            renderBlockCards={(timelineBlock) =>
              viewMode === "list" ? (
                renderCardList(timelineBlock.cards)
              ) : (
                <div className={CARD_GRID_DENSITY_CLASS[density]}>
                  {timelineBlock.cards.map(renderCardGridItem)}
                </div>
              )
            }
          />
        ) : (
          <>
            <ListPagination
              alignsEnd
              className="pb-2"
              pagination={{
                page: clampedPage + 1,
                pageCount,
                setPage: (nextPage) => setPage(nextPage - 1),
                ...entryRange,
              }}
              pageSize={pageSize}
              onPageSizeChange={changePageSize}
              onPageIntent={prefetchCardPage}
            />
            {viewMode === "list" ? (
              renderCardList(pagedCards, `${toolbarHeight}px`)
            ) : (
              <div className={cn(CARD_GRID_DENSITY_CLASS[density], skeletonRevealClass)}>
                {visiblePendingScanCards.map((pendingScanCard) => (
                  <PendingScanCardItem
                    key={`pending-${pendingScanCard.scanId}`}
                    card={pendingScanCard.card}
                    finish={pendingScanCard.finish}
                    condition={pendingScanCard.condition}
                  />
                ))}
                {gridTiles.map(renderGridTile)}
              </div>
            )}
            <ListPagination
              alignsEnd
              className="pt-4"
              pagination={{
                page: clampedPage + 1,
                pageCount,
                setPage: (nextPage) => setPage(nextPage - 1),
                ...entryRange,
              }}
              pageSize={pageSize}
              onPageSizeChange={changePageSize}
              onPageIntent={prefetchCardPage}
            />
          </>
        )}
      </div>
      </div>
      </div>

      {totalSelectedCount > 0 && (
        <SelectionActionBar
          selectedCount={totalSelectedCount}
          onClear={clearAllSelections}
          onSelectAll={allSelected ? undefined : () => void selectAllMatching()}
          selectAllLabel={t("cardGrid.selectAllMatching", { count: totalCards })}
          isSelectingAll={isSelectingAll}
        >
          {selectedUnmatchedCount > 0 && (
            <>
              <Button
                variant="ghost"
                className={SELECTION_ACTION_BAR_BUTTON_CLASS}
                disabled={isUnmatchedBulkActionRunning}
                onClick={() => unmatchedBulkActions.setIsRetryDialogOpen(true)}
              >
                <IconTextScan2 />
                {t("cardGrid.retryUnmatched", { count: selectedUnmatchedCount })}
              </Button>
              <Button
                variant="destructive"
                className={SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS}
                disabled={isUnmatchedBulkActionRunning}
                onClick={() => unmatchedBulkActions.setIsRemoveDialogOpen(true)}
              >
                {t("cardGrid.removeUnmatched", { count: selectedUnmatchedCount })}
              </Button>
            </>
          )}
          {selectedIds.size > 0 && (
            <>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    disabled={exportingSelected || exportAdapters.length === 0}
                    className={SELECTION_ACTION_BAR_BUTTON_CLASS}
                  />
                }
              >
                {exportingSelected ? (
                  <IconLoader2 className="animate-spin motion-reduce:animate-none" />
                ) : (
                  <IconDownload />
                )}
                {exportingSelected ? t("cardGrid.exporting") : t("cardGrid.export")}
                <IconChevronDown />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="center" side="top">
                <ExportFormatMenuItems adapters={exportAdapters} onSelect={exportListingPrompt.startExport} />
              </DropdownMenuContent>
            </DropdownMenu>
                <CardBulkEditMenu
                  foilOptions={foilOptions}
                  tags={availableCardTags}
                  buttonClassName={SELECTION_ACTION_BAR_BUTTON_CLASS}
                  onSetFoilType={(foilType) => setCardsFoilType(Array.from(selectedIds), foilType)}
                  onSetCondition={(condition) => setCardsCondition(Array.from(selectedIds), condition)}
                  onSetTag={(tag, enabled) => setCardsTags(Array.from(selectedIds), [tag], enabled)}
                />
                <CardBulkSellMenu
                  scanIds={Array.from(selectedIds)}
                  buttonClassName={SELECTION_ACTION_BAR_BUTTON_CLASS}
                  onMarkReadyToList={
                    canListOnMarketplaces
                      ? () => setCardsTags(Array.from(selectedIds), [READY_TO_LIST_CARD_TAG], true)
                      : undefined
                  }
                />
                {(!storageLocked || moveTargetCollections.length > 0) && (
                  <Button
                    variant="ghost"
                    disabled={isMoving || isMovingToCollection}
                    className={SELECTION_ACTION_BAR_BUTTON_CLASS}
                    onClick={() => setMoveSelectedOpen(true)}
                  >
                    <IconBox />
                    {t("cardGrid.moveToLocation")}
                  </Button>
                )}
                <Button
                  variant="destructive"
                  className={SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS}
                  onClick={() => setConfirmOpen(true)}
                >
                  {t("cardGrid.delete")}
                </Button>
            </>
          )}
        </SelectionActionBar>
      )}

      {addCardDialog}

      {collectionGuid && (
        <UnmatchedCardsGridDialog
          open={inlineUnmatched.isMobileDialogOpen}
          onOpenChange={inlineUnmatched.setIsMobileDialogOpen}
          openIndex={inlineUnmatched.mobileDialogIndex}
          onOpenIndexChange={inlineUnmatched.setMobileDialogIndex}
          collectionGuid={collectionGuid}
          canIdentify
          onRemove={removeInlineUnmatchedCard}
          onRemoveAll={removeAllInlineUnmatchedCards}
        />
      )}

      <SessionSummaryDialog
        open={summaryOpen}
        onOpenChange={setSummaryOpen}
        collectionGuid={collectionGuid}
        sessionScanCount={sessionScanCount}
        collectionName={viewedCollection?.name ?? "collection"}
        onExported={(scanIds) => {
          markCardsDownloaded(scanIds);
          if (!readOnly && scanIds.length > 0) setExportedScanIds(scanIds);
        }}
        gridFilters={filters}
        gridFilterCount={activeFilterCount}
      />

      <DeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t("cardGrid.deleteCardsTitle", { count: selectedIds.size })}
        description={t("cardGrid.deleteCardsDescription", {
          count: selectedIds.size,
        })}
        confirm={
          selectedIds.size > 100 ? { type: "keyword" } : { type: "simple" }
        }
        onConfirm={handleBulkDelete}
      >
        <StorageDeleteWarning
          storedCount={selectedStoredCount}
          total={selectedIds.size}
          className="mt-4"
        />
      </DeleteDialog>

      <ConfirmDialog
        open={unmatchedBulkActions.isRetryDialogOpen}
        onOpenChange={unmatchedBulkActions.setIsRetryDialogOpen}
        title={t("scanner:unmatchedCardsPanel.retry.confirmTitle", {
          count: selectedUnmatchedCount,
        })}
        description={t("scanner:unmatchedCardsPanel.retry.confirmDescription")}
        confirmLabel={t("scanner:unmatchedCardsPanel.retry.confirm")}
        cancelLabel={t("common:actions.cancel")}
        onConfirm={unmatchedBulkActions.retrySelected}
      />

      <DeleteDialog
        open={unmatchedBulkActions.isRemoveDialogOpen}
        onOpenChange={unmatchedBulkActions.setIsRemoveDialogOpen}
        title={t("scanner:unmatchedCardsPanel.selection.removeTitle", {
          count: selectedUnmatchedCount,
        })}
        description={t("scanner:unmatchedCardsPanel.removeAllDescription")}
        confirmLabel={t("scanner:unmatchedCardsPanel.selection.remove")}
        onConfirm={() => void unmatchedBulkActions.removeSelected()}
      />

      <MoveToLocationDialog
        open={moveSelectedOpen}
        count={selectedIds.size}
        scanIds={selectedScanIdsToMove}
        isMoving={isMoving || isMovingToCollection}
        showLocations={!storageLocked}
        sourceCollectionGuid={collectionGuid}
        onOpenChange={setMoveSelectedOpen}
        onMove={handleMoveSelected}
        onMoveToCollection={handleMoveSelectedToCollection}
        onMovedByRules={() => setSelectedIds(new Set())}
      />

      <ExportListingDialog {...exportListingPrompt.dialog} />

      <ExportedCardsDialog
        open={exportedScanIds != null && !storageLocked && !confirmDeleteExported}
        count={exportedCount}
        isMoving={isMoving}
        onOpenChange={(open) => {
          if (!open) setExportedScanIds(null);
        }}
        onMove={handleMoveExported}
        onDelete={() => setConfirmDeleteExported(true)}
      />

      <DeleteDialog
        open={
          exportedScanIds != null && (storageLocked || confirmDeleteExported)
        }
        onOpenChange={(open) => {
          if (open) return;
          setConfirmDeleteExported(false);
          setExportedScanIds(null);
        }}
        title={t("cardGrid.exportedDeleteTitle", { count: exportedCount })}
        description={t("cardGrid.exportedDeleteDescription", {
          count: exportedCount,
        })}
        confirm={exportedCount > 100 ? { type: "keyword" } : { type: "simple" }}
        confirmLabel={t("cardGrid.exportedDeleteConfirm", {
          count: exportedCount,
        })}
        cancelLabel={t("cardGrid.exportedKeep")}
        onConfirm={handleDeleteExported}
      >
        <StorageDeleteWarning
          storedCount={exportedStoredCount}
          total={exportedCount}
          className="mt-4"
        />
      </DeleteDialog>
      {detailViewMode !== "page" && (
        <CardDetailOverlay
          mode={detailViewMode}
          open={!!openCardDetail}
          title={openEntry?.card.name ?? t("cardDetailPanel.cardDetailsFallback")}
          onClose={() => setOpenScanId(null)}
        >
          {openCardDetail}
        </CardDetailOverlay>
      )}
    </>
  );
}
