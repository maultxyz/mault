import { LoadingResults } from "@/components/loading-results";
import { DeferredSearchInput } from "@/components/deferred-search-input";
import { ListPagination } from "@/components/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { useCardGridDensity } from "@/features/cards/api/use-card-view-preferences";
import { useCardFilterSidebarOpen } from "@/features/cards/api/use-card-filter-sidebar-open";
import { AppliedCardFilters } from "@/features/cards/components/applied-card-filters";
import { CardFilterSidebar } from "@/features/cards/components/card-filter-sidebar";
import { CardFilterSidebarToggle } from "@/features/cards/components/card-filter-sidebar-toggle";
import { ClearCardQueryButton } from "@/features/cards/components/clear-card-query-button";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useSetCardFilterPanelProps } from "@/features/set-completion/api/use-set-card-filter-panel-props";
import { useSetCardDetailLinks } from "@/features/set-completion/api/use-set-card-detail-links";
import { useSetCompletionParams } from "@/features/set-completion/api/use-set-completion-params";
import { SetCardDetailOverlay } from "@/features/set-completion/components/set-card-detail-overlay";
import { SetCardFilters } from "@/features/set-completion/components/set-card-filters";
import { SetCardOwnershipFilter } from "@/features/set-completion/components/set-card-ownership-filter";
import { SetCardTile } from "@/features/set-completion/components/set-card-tile";
import { SetCardsStats } from "@/features/set-completion/components/set-cards-stats";
import { SetCompletionFilterSelect } from "@/features/set-completion/components/set-completion-filter-select";
import { SetCompletionGoalSelect } from "@/features/set-completion/components/set-completion-goal-select";
import { SetCompletionToolbar } from "@/features/set-completion/components/set-completion-toolbar";
import { useCardFiltersSearchParams } from "@/hooks/use-card-filters-search-params";
import { useElementHeight } from "@/hooks/use-element-height";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { CARD_GRID_CLASS, CARD_GRID_DENSITY_CLASS } from "@/lib/constants/card-grid";
import {
  SET_CARDS_TOOLBAR_CLASS,
  SET_COMPLETION_OWNERSHIP_PARAM,
  SET_COMPLETION_SEARCH_PARAM,
  SET_COMPLETION_SORT_PARAM,
} from "@/lib/constants/set-completion";
import { setPageSize, usePageSize } from "@/lib/page-size-store";
import { toServerPagination } from "@/lib/pagination";
import { RarityGameKeyContext } from "@/lib/rarity-game-key-context";
import type { ListPaginationProps } from "@/lib/interfaces/pagination";
import type { SetCardOwnershipFilterProps, SetCardsBrowserProps } from "@/lib/interfaces/set-completion";
import { countActiveCardFilters, SET_CARD_SORTS } from "@magic-vault/shared";
import { IconSearchOff } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router-dom";

export function SetCardsBrowser({
  set,
  game,
  showsCollectionPlaces,
  isLoadingPage,
  onPageIntent,
}: SetCardsBrowserProps) {
  const { t } = useTranslation("collections");
  const isMobile = useIsMobile();
  const { openCardId, opensOnPage, cardLink, closeCard } = useSetCardDetailLinks(game.key);
  const [density] = useCardGridDensity();
  const { filters } = useCardFiltersSearchParams();
  const {
    setPage,
    cardQuery,
    setParam,
    setCardFilters,
    showMissingCards,
    clearFilters,
    clearSearchAndFilters,
  } = useSetCompletionParams();
  const pageSize = usePageSize();
  const resultsTop = useRef<HTMLDivElement>(null);
  const hasFilterSidebar = useFeatureFlag("advancedCardFilters") && !isMobile;
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useCardFilterSidebarOpen();
  const [toolbarElement, setToolbarElement] = useState<HTMLDivElement | null>(null);
  const toolbarHeight = useElementHeight(toolbarElement);
  const panelProps = useSetCardFilterPanelProps({
    facets: set.facets,
    game,
    filters,
    onFiltersChange: setCardFilters,
  });

  if (openCardId && opensOnPage) {
    const { to, state } = cardLink(openCardId);
    return <Navigate to={to} state={state} replace />;
  }

  const activeFilterCount = countActiveCardFilters(filters) + (cardQuery.ownership === "all" ? 0 : 1);
  const ownershipProps: SetCardOwnershipFilterProps = {
    copiesPerCard: set.stats.copiesPerCard,
    ownership: cardQuery.ownership,
    onOwnershipChange: (ownership) =>
      setParam(SET_COMPLETION_OWNERSHIP_PARAM, ownership === "all" ? null : ownership),
  };
  const pagination = toServerPagination(set, (nextPage) => {
    setPage(nextPage);
    resultsTop.current?.scrollIntoView({ block: "start" });
  });
  const changePageSize = (nextPageSize: number) => {
    setPageSize(nextPageSize);
    setPage(1);
  };
  const paginationProps: ListPaginationProps = {
    alignsEnd: true,
    pagination,
    pageSize,
    onPageSizeChange: changePageSize,
    onPageIntent,
  };
  const changeSearch = (search: string) => setParam(SET_COMPLETION_SEARCH_PARAM, search || null);

  const filterButton = (
    <SetCardFilters
      {...ownershipProps}
      panelProps={panelProps}
      activeFilterCount={activeFilterCount}
      onClear={clearFilters}
    />
  );
  const goalSelect = <SetCompletionGoalSelect playsetSize={set.playsetSize} />;
  const sortSelect = (
    <SetCompletionFilterSelect
      label={t("setCompletion.sortBy")}
      value={cardQuery.sort}
      options={SET_CARD_SORTS.map((sort) => ({ value: sort, label: t(`setCompletion.cardSort.${sort}`) }))}
      onChange={(sort) => setParam(SET_COMPLETION_SORT_PARAM, sort)}
    />
  );
  const shownCount = (
    <p role="status" className="text-xs text-foreground/70 tabular-nums">
      {t("setCompletion.shownCards", { count: set.total })}
    </p>
  );
  const stats = (
    <SetCardsStats stats={set.stats} gameKey={game.key} cardLink={cardLink} onShowMissing={showMissingCards} />
  );
  const cardGrid =
    set.total === 0 ? (
      <EmptyState
        icon={IconSearchOff}
        title={t("setCompletion.noMatches")}
        action={
          <Button variant="outline" onClick={clearSearchAndFilters}>
            {t("setCompletion.clearFilters")}
          </Button>
        }
      />
    ) : (
      <RarityGameKeyContext value={game.key}>
        <ListPagination {...paginationProps} />
        <LoadingResults isLoading={isLoadingPage} contentClassName="@container">
          <ul className={isMobile ? CARD_GRID_CLASS : CARD_GRID_DENSITY_CLASS[density]}>
            {pagination.pageItems.map((card) => {
              const { to, state } = cardLink(card.cardId);
              return (
                <SetCardTile
                  key={card.cardId}
                  card={card}
                  copiesPerCard={set.stats.copiesPerCard}
                  setCode={set.code}
                  setName={set.name}
                  showsCollectionPlaces={showsCollectionPlaces}
                  linkTo={to}
                  linkState={state}
                />
              );
            })}
          </ul>
        </LoadingResults>
        <ListPagination {...paginationProps} className="pt-2" />
      </RarityGameKeyContext>
    );
  const openCard = openCardId
    ? ([...set.items, ...set.stats.mostValuableMissing].find(({ cardId }) => cardId === openCardId) ?? {
        cardId: openCardId,
        name: "",
      })
    : null;
  const cardDetail = (
    <SetCardDetailOverlay
      card={openCard}
      gameKey={game.key}
      onClose={closeCard}
    />
  );

  if (isMobile) {
    return (
      <>
        <SetCompletionToolbar
          search={cardQuery.search}
          searchLabel={t("setCompletion.searchCards")}
          onSearchChange={changeSearch}
        >
          {filterButton}
          {goalSelect}
          {sortSelect}
        </SetCompletionToolbar>
        {stats}
        <div ref={resultsTop}>{shownCount}</div>
        {cardGrid}
        {cardDetail}
      </>
    );
  }

  return (
    <>
      <div ref={setToolbarElement} className={SET_CARDS_TOOLBAR_CLASS}>
        <DeferredSearchInput
          value={cardQuery.search}
          onValueChange={changeSearch}
          placeholder={t("setCompletion.searchCards")}
          ariaLabel={t("setCompletion.searchCards")}
          variant="responsive"
          isHotkeySearchTarget
        />
        {hasFilterSidebar ? (
          <CardFilterSidebarToggle
            isOpen={isFilterSidebarOpen}
            onOpenChange={setIsFilterSidebarOpen}
            activeFilterCount={activeFilterCount}
          />
        ) : (
          filterButton
        )}
        <ClearCardQueryButton
          searchQuery={cardQuery.search}
          activeFilterCount={activeFilterCount}
          onClear={clearSearchAndFilters}
        />
      </div>
      <div className="flex min-w-0 flex-1">
        {hasFilterSidebar && isFilterSidebarOpen && (
          <CardFilterSidebar
            {...panelProps}
            stickyTop={`${toolbarHeight}px`}
            leadingFilters={<SetCardOwnershipFilter {...ownershipProps} />}
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2 p-2">
          {stats}
          <div ref={resultsTop} className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {shownCount}
            {hasFilterSidebar && <AppliedCardFilters {...panelProps} onClearAll={clearFilters} />}
            <div className="ml-auto flex items-center gap-1.5">
              {goalSelect}
              {sortSelect}
            </div>
          </div>
          {cardGrid}
        </div>
      </div>
      {cardDetail}
    </>
  );
}
