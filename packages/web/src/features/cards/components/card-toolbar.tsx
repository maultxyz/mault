import { DeleteDialog } from "@/components/delete-dialog";
import { Button } from "@/components/ui/button";
import { AddCardButtonGroup } from "@/features/cards/components/add-card-button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { WatcherStack } from "@/components/ui/watcher-stack";
import { CardViewOptionsDrawer } from "@/features/cards/components/card-view-options-drawer";
import { CardFilterSidebarToggle } from "@/features/cards/components/card-filter-sidebar-toggle";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { CardSearchInput } from "@/features/cards/components/card-search-input";
import { ClearCardQueryButton } from "@/features/cards/components/clear-card-query-button";
import { ButtonGroup } from "@/components/ui/button-group";
import type { CardToolbarProps } from "@/lib/interfaces/cards";
import {
  IconCheckbox,
  IconDots,
  IconDownload,
  IconFileImport,
  IconListCheck,
  IconPhotoUp,
  IconShare,
  IconTrash,
} from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EMPTY_CARD_FILTERS } from "@magic-vault/shared";

export function CardToolbar({
  searchQuery,
  onSearchChange,
  isLoadingCards = false,
  sortKey,
  onSortChange,
  sortableFields,
  filterableFields,
  showsAdvancedFilters,
  onExport,
  onStartReview,
  needsReviewCount,
  onShowUnmatched,
  unmatchedCount,
  onClearAll,
  hasCards,
  activeFilters,
  onFiltersChange,
  activeFilterCount,
  watchers,
  allSelected,
  onToggleSelectAll,
  availableRarities,
  availableColors,
  availableFoilTypes,
  filterFacets,
  binCount,
  openBuyGuid,
  cardCount,
  viewMode,
  onViewModeChange,
  density,
  onDensityChange,
  groupDuplicates,
  onGroupDuplicatesChange,
  scanTimeline,
  onScanTimelineChange,
  leading,
  onShareLink,
  onAddCard,
  onQuickAdd,
  onImportScans,
  onImportCsv,
  isFilterSidebarOpen,
  onFilterSidebarOpenChange,
}: CardToolbarProps) {
  const { t } = useTranslation("cards");
  const isMobile = useIsMobile();
  const [clearAllDialogOpen, setClearAllDialogOpen] = useState(false);
  const hasMoreActions =
    !!onShareLink ||
    !!onToggleSelectAll ||
    !!onExport ||
    !!onImportScans ||
    !!onImportCsv ||
    !!onClearAll;
  const showReview = !!onStartReview && (needsReviewCount ?? 0) > 0;

  return (
    <div className="w-full">
      <div className="flex min-w-0 flex-row items-center gap-1.5">
        {leading}
        {watchers && watchers.length > 0 && (
          <WatcherStack watchers={watchers} />
        )}
        <CardSearchInput
          value={searchQuery}
          onChange={onSearchChange}
          isLoading={isLoadingCards}
        />
        {showsAdvancedFilters && !isMobile && onFilterSidebarOpenChange && (
          <CardFilterSidebarToggle
            isOpen={!!isFilterSidebarOpen}
            onOpenChange={onFilterSidebarOpenChange}
            activeFilterCount={activeFilterCount}
          />
        )}
        <ButtonGroup className="shrink-0">
          <CardViewOptionsDrawer
            leavesQueryToSidebar={showsAdvancedFilters && !!onFilterSidebarOpenChange}
            sortKey={sortKey}
            onSortChange={onSortChange}
            sortableFields={sortableFields}
            filterableFields={filterableFields}
            showsAdvancedFilters={showsAdvancedFilters}
            activeFilters={activeFilters}
            onFiltersChange={onFiltersChange}
            activeFilterCount={activeFilterCount}
            availableRarities={availableRarities ?? []}
            availableColors={availableColors ?? []}
            availableFoilTypes={availableFoilTypes ?? []}
            filterFacets={filterFacets}
            binCount={binCount}
            openBuyGuid={openBuyGuid}
            unmatchedCount={unmatchedCount}
            onShowUnmatched={onShowUnmatched}
            viewMode={viewMode}
            onViewModeChange={onViewModeChange}
            density={density}
            onDensityChange={onDensityChange}
            groupDuplicates={groupDuplicates}
            onGroupDuplicatesChange={onGroupDuplicatesChange}
            scanTimeline={scanTimeline}
            onScanTimelineChange={onScanTimelineChange}
          />
          <ClearCardQueryButton
            searchQuery={searchQuery}
            activeFilterCount={activeFilterCount}
            onClear={() => {
              onSearchChange("");
              onFiltersChange(EMPTY_CARD_FILTERS);
            }}
          />
        </ButtonGroup>
        {showReview && (
          <Button
            variant="outline"
            className="shrink-0"
            title={t("cardToolbar.reviewCards")}
            onClick={onStartReview}
          >
            <IconListCheck />
            {t("cardToolbar.reviewCount", { count: needsReviewCount })}
          </Button>
        )}
        {onAddCard && (
          <AddCardButtonGroup
            onAddCard={onAddCard}
            onQuickAdd={onQuickAdd}
            className="shrink-0"
          />
        )}
        {hasMoreActions && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                  aria-label={t("cardToolbar.moreActions")}
                  title={t("cardToolbar.moreActions")}
                  data-tour="export-collection"
                />
              }
            >
              <IconDots />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {onShareLink && (
                <DropdownMenuItem onClick={onShareLink}>
                  <IconShare />
                  {t("cardToolbar.shareLink")}
                </DropdownMenuItem>
              )}
              {onToggleSelectAll && (
                <DropdownMenuItem
                  disabled={!hasCards}
                  onClick={onToggleSelectAll}
                >
                  <IconCheckbox />
                  {allSelected
                    ? t("cardToolbar.deselectAll")
                    : t("cardToolbar.selectAll")}
                </DropdownMenuItem>
              )}
              {onExport && (
                <DropdownMenuItem disabled={!hasCards} onClick={onExport}>
                  <IconDownload />
                  {t("cardToolbar.export")}
                </DropdownMenuItem>
              )}
              {onImportScans && (
                <DropdownMenuItem onClick={onImportScans}>
                  <IconPhotoUp />
                  {t("importScans.button")}
                </DropdownMenuItem>
              )}
              {onImportCsv && (
                <DropdownMenuItem onClick={onImportCsv}>
                  <IconFileImport />
                  {t("importCsv.button")}
                </DropdownMenuItem>
              )}
              {onClearAll && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={!hasCards}
                    onClick={() => setClearAllDialogOpen(true)}
                  >
                    <IconTrash />
                    {t("cardToolbar.clearAll")}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <DeleteDialog
        open={clearAllDialogOpen}
        onOpenChange={setClearAllDialogOpen}
        title={t("cardToolbar.deleteScannedCardsTitle")}
        description={t("cardToolbar.deleteScannedCardsDescription")}
        confirm={cardCount > 100 ? { type: "keyword" } : { type: "simple" }}
        confirmLabel={t("cardToolbar.clearAll")}
        onConfirm={() => onClearAll?.()}
      />
    </div>
  );
}
