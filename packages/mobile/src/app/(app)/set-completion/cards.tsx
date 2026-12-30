import { RefreshingList } from "@/components/ui/refreshing-list";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, useWindowDimensions, View } from "react-native";
import {
  cardFilterableFields,
  computeBinCount,
  countActiveCardFilters,
  DEFAULT_MODULE_COUNT,
  EMPTY_CARD_FILTERS,
  MISSING_PRICE_TEXT,
  SET_CARD_OWNERSHIPS,
  SET_CARD_PLACES_SHOWN_MAX,
  SET_CARD_SORTS,
  setCompletionScopeOptions,
  type CardFilters,
  type SetCardPlace,
  type SetCardOwnership,
  type SetCardSort,
  type SetCompletionGoal,
} from "@magic-vault/shared";
import { useAdaptiveColumns } from "@/hooks/use-adaptive-columns";
import { CARD_TILE_TARGET_WIDTH } from "@/lib/constants/layout";
import { CardTile } from "@/components/cards/card-tile";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListLoadingFooter } from "@/components/ui/list-loading-footer";
import { PageHeader } from "@/components/ui/page-header";
import { PullToRefreshControl } from "@/components/ui/pull-to-refresh-control";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { CollectionGridSkeleton } from "@/features/collections/components/collection-grid-skeleton";
import { CardViewOptionsSheet } from "@/features/collections/components/card-view-options-sheet";
import { FilterChip } from "@/features/collections/components/filter-chip";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { toStatsBreakdown } from "@/features/stats/lib/stats-breakdown";
import { setCardsPagesQueryOptions } from "@/features/set-completion/api/set-completion";
import { SetCardStatsPanel } from "@/features/set-completion/components/set-card-stats-panel";
import { SetCompletionFilterBar } from "@/features/set-completion/components/set-completion-filter-bar";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import {
  CARD_GRID_COLUMNS,
  CARD_GRID_GAP_X,
  CARD_GRID_GAP_Y,
  CARD_GRID_GUTTER,
  CARD_GRID_LIST_WINDOW_SIZE,
  LIST_END_THRESHOLD,
  SEARCH_DEBOUNCE_MS,
} from "@/lib/constants/collections";
import { SPACING } from "@/lib/constants/theme";
import { absoluteUrl } from "@/lib/url";

export default function SetCompletionCardsScreen() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const orgId = useActiveOrgId();
  const { collection: scope = "", set: setCode = "", goal: openedGoal } = useLocalSearchParams<{
    collection: string;
    set: string;
    goal?: SetCompletionGoal;
  }>();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const [ownership, setOwnership] = useState<SetCardOwnership>("all");
  const [goal, setGoal] = useState<SetCompletionGoal>(openedGoal === "playset" ? "playset" : "single");
  const [filters, setFilters] = useState<CardFilters>(EMPTY_CARD_FILTERS);
  const [isFiltering, setIsFiltering] = useState(false);
  const [sort, setSort] = useState<SetCardSort>("number");
  const { data: collections } = useQuery(collectionsQueryOptions(orgId));
  const selectedScope = setCompletionScopeOptions(collections ?? [], scope, null).find(({ value }) => value === scope);
  const game = selectedScope?.collection.game;
  const gameKey = game?.key;
  const scopeName = selectedScope?.includesAllCollections
    ? t("setCompletion.allCollections", { game: game?.name })
    : selectedScope?.collection.name;
  const {
    data,
    isError,
    error,
    isFetching,
    isPlaceholderData,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteQuery(setCardsPagesQueryOptions(scope, setCode, { search: debouncedSearch, ownership, sort, goal, filters }));
  const set = data?.pages[0];
  const copiesPerCard = set?.stats.copiesPerCard ?? 1;
  const shownCards = useMemo(() => data?.pages.flatMap(({ items }) => items), [data]);
  const sorter = useSorter();
  const pricing = usePricing();
  const showsAdvancedFilters = useQuery(billingQueryOptions(orgId)).data?.featureFlags?.advancedCardFilters === true;
  const filterableFields = useMemo(
    () => (showsAdvancedFilters ? cardFilterableFields(game?.fieldDefinitions ?? []) : []),
    [showsAdvancedFilters, game?.fieldDefinitions],
  );
  const facets = set?.facets;
  const breakdown = useMemo(() => (facets ? toStatsBreakdown({ ...facets, sets: [] }, gameKey) : null), [facets, gameKey]);
  const clearFilters = () => {
    setOwnership("all");
    setFilters(EMPTY_CARD_FILTERS);
  };
  const showMissing = (rarity?: string) => {
    setSearch("");
    setOwnership("missing");
    setFilters({ ...EMPTY_CARD_FILTERS, rarities: rarity ? [rarity] : [] });
  };
  const openCard = (cardId: string) => {
    if (gameKey) router.push({ pathname: "/set-completion/card", params: { id: cardId, gameKey } });
  };
  useFocusEffect(
    useCallback(() => {
      if (scope && setCode) void refetch({ cancelRefetch: false });
    }, [scope, setCode, refetch]),
  );
  const placeCaptions = (allPlaces: SetCardPlace[]) => {
    const places = selectedScope?.includesAllCollections
      ? allPlaces
      : allPlaces.filter(({ kind }) => kind === "storage");
    const hiddenCount = places.length - SET_CARD_PLACES_SHOWN_MAX;
    const shown = places
      .slice(0, SET_CARD_PLACES_SHOWN_MAX)
      .map(({ name, copies }) => (places.length > 1 ? `${name} ×${copies}` : name));
    return [...new Set(shown), ...(hiddenCount > 0 ? [t("setCompletion.morePlaces", { count: hiddenCount })] : [])];
  };
  const gridColumns = useAdaptiveColumns(CARD_GRID_COLUMNS, CARD_TILE_TARGET_WIDTH.medium);
  const tileWidth = (width - CARD_GRID_GUTTER * 2 - CARD_GRID_GAP_X * (gridColumns - 1)) / gridColumns;

  return (
    <Screen
      scroll={false}
      padded={false}
      header={
        <PageHeader
          title={set?.name ?? setCode.toUpperCase()}
          subtitle={scopeName}
          onBack={() => router.back()}
        />
      }
    >
      {set ? (
        <SetCompletionFilterBar
          search={search}
          searchLabel={t("setCompletion.searchCards")}
          onSearchChange={setSearch}
          activeFilterCount={countActiveCardFilters(filters) + (ownership === "all" ? 0 : 1)}
          onOpenFilters={() => setIsFiltering(true)}
          sort={{
            title: t("setCompletion.sortBy"),
            value: sort,
            defaultValue: "number",
            options: SET_CARD_SORTS.map((value) => ({ value, label: t(`setCompletion.cardSort.${value}`) })),
            onChange: (value) => setSort(value as SetCardSort),
          }}
          playsetSize={set.playsetSize}
          goal={goal}
          onGoalChange={setGoal}
        />
      ) : null}
      <RefreshingList isRefreshing={isPlaceholderData}>
        <FlatList
          data={shownCards}
          keyExtractor={(card) => card.cardId}
          onEndReachedThreshold={LIST_END_THRESHOLD}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage && !isPlaceholderData) void fetchNextPage();
          }}
          ListFooterComponent={isFetchingNextPage ? <ListLoadingFooter /> : undefined}
          key={gridColumns}
          numColumns={gridColumns}
          windowSize={CARD_GRID_LIST_WINDOW_SIZE}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          columnWrapperStyle={{ gap: CARD_GRID_GAP_X }}
          contentContainerStyle={{ paddingHorizontal: CARD_GRID_GUTTER, paddingBottom: SPACING.xxl, gap: CARD_GRID_GAP_Y }}
          refreshControl={<PullToRefreshControl onRefresh={() => refetch()} />}
          renderItem={({ item }) => (
            <View style={{ width: tileWidth }}>
              <CardTile
                name={item.name}
                captionHighlight={
                  item.copies === 0
                    ? { text: t("setCompletion.ownership.missing"), tone: "warning" }
                    : item.copies < copiesPerCard
                      ? {
                          text: t("setCompletion.progress", { owned: item.copies, total: copiesPerCard }),
                          tone: "warning",
                        }
                      : null
                }
                caption={item.marketPrice != null ? pricing.format(item.marketPrice) : MISSING_PRICE_TEXT}
                quantity={item.copies}
                extraCaptions={[
                  ...(item.collectorNumber ? [`#${item.collectorNumber}`] : []),
                  ...placeCaptions(item.places),
                ]}
                imageUrl={absoluteUrl(item.imageSmall)}
                isArtDimmed={item.copies === 0}
                onPress={() => openCard(item.cardId)}
              />
            </View>
          )}
          ListHeaderComponent={
            set ? (
              <View style={{ gap: SPACING.md, paddingTop: SPACING.md }}>
                <SetCardStatsPanel
                  stats={set.stats}
                  gameKey={gameKey}
                  onShowMissing={showMissing}
                  onOpenCard={openCard}
                />
                <AppText size="xs" tone="secondary" accessibilityLiveRegion="polite">
                  {t("setCompletion.shownCards", { count: set.total })}
                </AppText>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            set ? (
              <EmptyState
                icon="search"
                title={t("setCompletion.noMatches")}
                action={
                  <Button
                    variant="secondary"
                    label={t("setCompletion.clearFilters")}
                    onPress={() => {
                      setSearch("");
                      clearFilters();
                    }}
                  />
                }
              />
            ) : isError ? (
              <QueryErrorState
                title={t("setCompletion.loadFailed")}
                error={error}
                onRetry={() => void refetch()}
                isRetrying={isFetching}
              />
            ) : (
              <View style={{ paddingTop: SPACING.lg }}>
                <CollectionGridSkeleton tileWidth={tileWidth} />
              </View>
            )
          }
        />
      </RefreshingList>
      <CardViewOptionsSheet
        visible={isFiltering}
        title={t("setCompletion.filters")}
        filters={filters}
        filterableFields={filterableFields}
        showsAdvancedFilters={showsAdvancedFilters}
        breakdown={breakdown}
        binCount={computeBinCount(sorter.device?.moduleCount ?? DEFAULT_MODULE_COUNT)}
        onChange={setFilters}
        onReset={clearFilters}
        onClose={() => setIsFiltering(false)}
      >
        <View style={{ gap: SPACING.sm }}>
          <AppText size="sm" weight="semibold">
            {t("setCompletion.show")}
          </AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
            {SET_CARD_OWNERSHIPS.map((option) => (
              <FilterChip
                key={option}
                label={
                  copiesPerCard > 1 && option !== "all"
                    ? t(`setCompletion.playsetOwnership.${option}`)
                    : t(`setCompletion.ownership.${option}`)
                }
                selectionRole="radio"
                selected={ownership === option}
                onPress={() => setOwnership(option)}
              />
            ))}
          </View>
        </View>
      </CardViewOptionsSheet>
    </Screen>
  );
}
