import { CARD_LIST_SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import { DeferredSearchInput } from "@/components/deferred-search-input";
import { Button } from "@/components/ui/button";
import { CardViewOptionsDrawer } from "@/features/cards/components/card-view-options-drawer";
import { CardFilterSidebarToggle } from "@/features/cards/components/card-filter-sidebar-toggle";
import { ClearCardQueryButton } from "@/features/cards/components/clear-card-query-button";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_ICON_BUTTON_CLASS } from "@/lib/constants/nav";
import type { StorageCardQueryToolbarProps } from "@/lib/interfaces/storage";
import { EMPTY_CARD_FILTERS } from "@magic-vault/shared";
import { IconCheckbox } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function StorageCardQueryToolbar({
  cardQuery,
  isLoadingCards,
  allSelected,
  canSelectAll,
  onToggleSelectAll,
  viewMode,
  onViewModeChange,
  density,
  onDensityChange,
  isFilterSidebarOpen,
  onFilterSidebarOpenChange,
}: StorageCardQueryToolbarProps) {
  const { t } = useTranslation("storage");
  const { t: tCards } = useTranslation("cards");
  const isMobile = useIsMobile();
  const {
    searchQuery,
    setSearchQuery,
    sortKey,
    setSortKey,
    sortableFields,
    filterableFields,
    showsAdvancedFilters,
    filters,
    setFilters,
    activeFilterCount,
    stats,
  } = cardQuery;
  const hasQuery = !!searchQuery.trim() || activeFilterCount > 0;
  const iconButtonClassName = isMobile ? MOBILE_ICON_BUTTON_CLASS : undefined;

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <DeferredSearchInput
        value={searchQuery}
        onValueChange={setSearchQuery}
        placeholder={t("cards.searchPlaceholder")}
        delayMs={CARD_LIST_SEARCH_DEBOUNCE_MS}
        isLoading={isLoadingCards}
        variant={isMobile ? "mobile" : "desktop"}
      />
      {(!isMobile || hasQuery) && (
        <ClearCardQueryButton
          searchQuery={searchQuery}
          activeFilterCount={activeFilterCount}
          className={iconButtonClassName}
          onClear={() => {
            setSearchQuery("");
            setFilters(EMPTY_CARD_FILTERS);
          }}
        />
      )}
      {showsAdvancedFilters && !isMobile && onFilterSidebarOpenChange && (
        <CardFilterSidebarToggle
          isOpen={!!isFilterSidebarOpen}
          onOpenChange={onFilterSidebarOpenChange}
          activeFilterCount={activeFilterCount}
        />
      )}
      {!isMobile && (
        <Button
          variant={allSelected ? "selected" : "outline"}
          size="icon"
          disabled={!canSelectAll}
          aria-pressed={allSelected}
          aria-label={tCards(
            allSelected ? "cardToolbar.deselectAll" : "cardToolbar.selectAll",
          )}
          title={tCards(
            allSelected ? "cardToolbar.deselectAll" : "cardToolbar.selectAll",
          )}
          onClick={onToggleSelectAll}
        >
          <IconCheckbox />
        </Button>
      )}
      <CardViewOptionsDrawer
        leavesQueryToSidebar={showsAdvancedFilters && !!onFilterSidebarOpenChange}
        sortKey={sortKey}
        onSortChange={setSortKey}
        sortableFields={sortableFields}
        filterableFields={filterableFields}
        showsAdvancedFilters={showsAdvancedFilters}
        defaultSortLabel={t("cards.positionOrder")}
        activeFilters={filters}
        onFiltersChange={setFilters}
        activeFilterCount={activeFilterCount}
        availableRarities={stats?.rarities ?? []}
        availableColors={stats?.colors ?? []}
        availableFoilTypes={stats?.foilTypes ?? []}
        filterFacets={stats ?? undefined}
        viewMode={viewMode}
        onViewModeChange={onViewModeChange}
        density={density}
        onDensityChange={onDensityChange}
        triggerClassName={iconButtonClassName}
      />
    </div>
  );
}
