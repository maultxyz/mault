import { RefreshingList } from "@/components/ui/refreshing-list";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, View } from "react-native";
import {
  formatCompactNumber,
  SET_COMPLETION_SORTS,
  SET_COMPLETION_STATUSES,
  setCompletionScopeOptions,
  setCompletionScopePicker,
  type SetCompletionGoal,
  type SetCompletionScopeOption,
  type SetCompletionSort,
  type SetCompletionStatus,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroupItem } from "@/components/ui/list-group-item";
import { ListLoadingFooter } from "@/components/ui/list-loading-footer";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { PickerCard } from "@/components/ui/picker-card";
import { PullToRefreshControl } from "@/components/ui/pull-to-refresh-control";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { setCompletionPagesQueryOptions } from "@/features/set-completion/api/set-completion";
import { SetCompletionFilterBar } from "@/features/set-completion/components/set-completion-filter-bar";
import { SetCompletionRow } from "@/features/set-completion/components/set-completion-row";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useActiveOrgId } from "@/hooks/use-org";
import { LIST_END_THRESHOLD, SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import { SET_COMPLETION_LIST_SKELETON_ROWS } from "@/lib/constants/set-completion";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { LibraryViewProps } from "@/lib/interfaces/library";

export function SetCompletionLibraryView({ title, viewSwitcher }: LibraryViewProps) {
  const { t, i18n } = useTranslation();
  const orgId = useActiveOrgId();
  const { collection: requestedScope } = useLocalSearchParams<{ collection?: string }>();
  const { collection: scanTarget } = useScanTarget();
  const [isPickingGame, setIsPickingGame] = useState(false);
  const [isPickingCollection, setIsPickingCollection] = useState(false);
  const [isPickingStatus, setIsPickingStatus] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const [status, setStatus] = useState<SetCompletionStatus>("all");
  const [sort, setSort] = useState<SetCompletionSort>("completion");
  const [goal, setGoal] = useState<SetCompletionGoal>("single");
  const collections = useQuery(collectionsQueryOptions(orgId));
  const scopeOptions = setCompletionScopeOptions(collections.data ?? [], requestedScope, scanTarget?.guid);
  const selectedScope =
    scopeOptions.find(({ value }) => value === requestedScope) ?? (requestedScope ? undefined : scopeOptions[0]);
  const { games, selectedGame, scopes } = setCompletionScopePicker(scopeOptions, selectedScope);
  const scope = selectedScope?.value ?? "";
  const scopeLabel = ({ collection, includesAllCollections }: SetCompletionScopeOption) =>
    includesAllCollections ? t("setCompletion.allCollections", { game: collection.game?.name }) : collection.name;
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
  } = useInfiniteQuery(setCompletionPagesQueryOptions(scope, { search: debouncedSearch, status, sort, goal }));
  const sets = useMemo(() => data?.pages.flatMap(({ items }) => items), [data]);
  const firstPage = data?.pages[0];
  const totals = firstPage?.totals;
  const shownSetCount = firstPage?.total ?? 0;
  useFocusEffect(
    useCallback(() => {
      if (scope) void refetch({ cancelRefetch: false });
    }, [scope, refetch]),
  );
  const openSet = useCallback(
    (setCode: string) =>
      router.push({ pathname: "/set-completion/cards", params: { collection: scope, set: setCode, goal } }),
    [scope, goal],
  );

  const hasNoCollection = collections.isSuccess && !selectedScope;
  const failedQuery = isError && !sets ? { error, refetch, isFetching } : collections.isError && !collections.data ? collections : null;
  return (
    <Screen
      scroll={false}
      padded={false}
      header={<PageHeader title={title}>{viewSwitcher}</PageHeader>}
    >
      {totals && totals.setCount > 0 ? (
        <SetCompletionFilterBar
          search={search}
          searchLabel={t("setCompletion.searchSets")}
          onSearchChange={setSearch}
          activeFilterCount={status === "all" ? 0 : 1}
          onOpenFilters={() => setIsPickingStatus(true)}
          sort={{
            title: t("setCompletion.sortBy"),
            value: sort,
            defaultValue: "completion",
            options: SET_COMPLETION_SORTS.map((value) => ({
              value,
              label: t(`setCompletion.sort.${value}`),
            })),
            onChange: (value) => setSort(value as SetCompletionSort),
          }}
          playsetSize={firstPage?.playsetSize}
          goal={goal}
          onGoalChange={setGoal}
        />
      ) : null}
      <RefreshingList isRefreshing={isPlaceholderData}>
        <FlatList
          data={sets}
          onEndReachedThreshold={LIST_END_THRESHOLD}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage && !isPlaceholderData) void fetchNextPage();
          }}
          ListFooterComponent={
            isFetchingNextPage ? <ListLoadingFooter /> : undefined
          }
          keyExtractor={(set) => set.code}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.xxl }}
          refreshControl={<PullToRefreshControl onRefresh={() => refetch()} />}
          renderItem={({ item, index }) => (
            <ListGroupItem index={index} count={sets?.length ?? 0}>
              <SetCompletionRow set={item} onPress={openSet} />
            </ListGroupItem>
          )}
          ListHeaderComponent={
            <View style={{ gap: SPACING.md, paddingVertical: SPACING.md }}>
              {games.length > 1 ? (
                <PickerCard
                  icon="game"
                  label={t("setCompletion.game")}
                  value={selectedGame?.collection.game?.name ?? null}
                  placeholder={t("setCompletion.game")}
                  onPress={() => setIsPickingGame(true)}
                />
              ) : null}
              {scopeOptions.length > 0 ? (
                <PickerCard
                  icon="collections"
                  label={t("setCompletion.collection")}
                  value={selectedScope ? scopeLabel(selectedScope) : null}
                  placeholder={t("setCompletion.collection")}
                  onPress={() => setIsPickingCollection(true)}
                />
              ) : null}
              {totals && totals.setCount > 0 ? (
                <>
                  <StatGroup>
                    <StatTile
                      label={t("setCompletion.stats.cardsOwned")}
                      value={formatCompactNumber(totals.ownedCardCount, i18n.language)}
                      exactValue={String(totals.ownedCardCount)}
                      isCompact
                    />
                    <StatTile
                      label={t("setCompletion.status.started")}
                      value={String(totals.startedCount)}
                      isCompact
                      onPress={() => setStatus("started")}
                    />
                    <StatTile
                      label={t("setCompletion.status.complete")}
                      value={String(totals.completeCount)}
                      isCompact
                      onPress={() => setStatus("complete")}
                    />
                  </StatGroup>
                  <AppText size="xs" tone="secondary" accessibilityLiveRegion="polite">
                    {t("setCompletion.shownSets", { count: shownSetCount })}
                  </AppText>
                </>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            failedQuery ? (
              <QueryErrorState
                title={t("setCompletion.loadFailed")}
                error={failedQuery.error}
                onRetry={() => void failedQuery.refetch()}
                isRetrying={failedQuery.isFetching}
              />
            ) : hasNoCollection ? (
              <EmptyState
                icon="collections"
                title={t("setCompletion.noCollectionTitle")}
                description={t("setCompletion.noCollectionDescription")}
              />
            ) : !sets ? (
              <ListSkeleton rows={SET_COMPLETION_LIST_SKELETON_ROWS} leading="thumbnail" hasSubtitle />
            ) : totals?.setCount === 0 ? (
              <EmptyState
                icon="collections"
                title={t("setCompletion.noSetsTitle")}
                description={t("setCompletion.noSetsDescription")}
              />
            ) : (
              <EmptyState
                icon="search"
                title={t("setCompletion.noMatches")}
                action={
                  <Button
                    variant="secondary"
                    label={t("setCompletion.clearFilters")}
                    onPress={() => {
                      setSearch("");
                      setStatus("all");
                    }}
                  />
                }
              />
            )
          }
        />
      </RefreshingList>
      <OptionSheet
        visible={isPickingStatus}
        title={t("setCompletion.show")}
        options={SET_COMPLETION_STATUSES.map((value) => ({ value, label: t(`setCompletion.status.${value}`) }))}
        selected={[status]}
        onSelect={(value) => {
          setStatus(value as SetCompletionStatus);
          setIsPickingStatus(false);
        }}
        onClose={() => setIsPickingStatus(false)}
      />
      <OptionSheet
        visible={isPickingGame}
        title={t("setCompletion.game")}
        options={games.map(({ value, collection }) => ({ value, label: collection.game?.name ?? "" }))}
        selected={selectedGame ? [selectedGame.value] : []}
        onSelect={(value) => {
          if (value !== selectedGame?.value) router.setParams({ collection: value });
          setIsPickingGame(false);
        }}
        onClose={() => setIsPickingGame(false)}
      />
      <OptionSheet
        visible={isPickingCollection}
        title={t("setCompletion.collection")}
        options={scopes.map((option) => ({ value: option.value, label: scopeLabel(option) }))}
        selected={selectedScope ? [selectedScope.value] : []}
        onSelect={(value) => {
          router.setParams({ collection: value });
          setIsPickingCollection(false);
        }}
        onClose={() => setIsPickingCollection(false)}
      />
    </Screen>
  );
}
