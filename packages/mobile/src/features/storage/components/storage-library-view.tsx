import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useMobileScanToolsEnabled } from "@/features/scanner/api/use-mobile-scan-tools-enabled";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { parseStorageLocationSort, STORAGE_LOCATION_BULK_MAX, STORAGE_LOCATION_SORTS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { formatStorageSlot } from "@magic-vault/shared";
import { FlatList, View } from "react-native";
import { PullToRefreshControl } from "@/components/ui/pull-to-refresh-control";
import { CardRow } from "@/components/cards/card-row";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListRow } from "@/components/ui/list-row";
import { IconButton } from "@/components/ui/icon-button";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SearchInput } from "@/components/ui/search-input";
import { OptionSheet } from "@/components/ui/option-sheet";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { ListGroupItem } from "@/components/ui/list-group-item";
import { ListGroup } from "@/components/ui/list-group";
import { SectionHeader } from "@/components/ui/section-header";
import { AppText } from "@/components/ui/app-text";
import { ListLoadingFooter } from "@/components/ui/list-loading-footer";
import { CheckboxIndicator } from "@/components/ui/checkbox-indicator";
import { PillButton } from "@/components/ui/pill-button";
import { StorageLocationRow } from "@/features/storage/components/storage-location-row";
import { STORAGE_LOCATION_SORT_KEY } from "@/lib/constants/storage-keys";
import { readKv, writeKv } from "@/lib/storage/kv";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { useStorageBulkActions } from "@/features/storage/api/use-storage-bulk-actions";
import { useStoragePlanUses } from "@/features/storage/api/use-storage-plan-uses";
import { setStorageSelection } from "@/features/storage/lib/storage-selection-store";
import { billingQueryOptions } from "@/features/org/api/billing";
import { storageLocationsPageQueryOptions, storageSearchQueryOptions } from "@/features/storage/api/storage";
import { usePrefetchStorageLocation } from "@/features/storage/api/use-prefetch-storage-location";
import { useStorageLocationActions } from "@/features/storage/api/use-storage-location-actions";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import { LIST_END_THRESHOLD, SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import { STORAGE_LABELS_ROUTE, STORAGE_ADD_ROUTES, STORAGE_BULK_SIZE_ROUTE } from "@/lib/constants/storage";
import { storageLocationFillLabel } from "@/features/storage/lib/storage-location-fill";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { LibraryViewProps } from "@/lib/interfaces/library";
import { LibrarySelectableRow } from "@/features/collections/components/library-selectable-row";
import type { StorageLocationActionTarget, StoragePlanBulkMode } from "@/lib/interfaces/storage";
import { absoluteUrl } from "@/lib/url";
import { privateTitleIcon } from "@/lib/private-title-icon";

export function StorageLibraryView({ title, viewSwitcher, selectedGuid, onSelectGuid }: LibraryViewProps) {
  const openLocation = (guid: string) =>
    onSelectGuid ? onSelectGuid(guid) : router.push({ pathname: "/storage/[guid]", params: { guid } });
  const { t } = useTranslation();
  const pricing = usePricing();
  const orgId = useActiveOrgId();
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const [locationSort, setLocationSort] = useState(() => parseStorageLocationSort(readKv(STORAGE_LOCATION_SORT_KEY)));
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const locations = useInfiniteQuery(storageLocationsPageQueryOptions(orgId, locationSort));
  const firstPage = locations.data?.pages[0];
  const totals = firstPage?.summary;
  const results = useQuery(storageSearchQueryOptions(query));
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const locked = billing?.storage === false;
  const [actionsLocation, setActionsLocation] = useState<StorageLocationActionTarget | null>(null);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [listMenuOpen, setListMenuOpen] = useState(false);
  const locationActions = useStorageLocationActions({ shareLinkCountGuid: actionsLocation?.guid });
  const prefetchStorageLocation = usePrefetchStorageLocation();
  const list = useMemo(() => locations.data?.pages.flatMap((page) => page.items) ?? [], [locations.data]);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedGuids, setSelectedGuids] = useState<string[]>([]);
  const [planMode, setPlanMode] = useState<StoragePlanBulkMode | null>(null);
  const { sets: presets } = useRulesData();
  const stopSelecting = () => {
    setIsSelecting(false);
    setSelectedGuids([]);
  };
  const bulk = useStorageBulkActions({ selectedGuids, onFinished: stopSelecting });
  const { usesOf } = useStoragePlanUses();
  const toggleSelected = (guid: string) =>
    setSelectedGuids((current) =>
      current.includes(guid)
        ? current.filter((selected) => selected !== guid)
        : current.length < STORAGE_LOCATION_BULK_MAX
          ? [...current, guid]
          : current,
    );
  const matchingLocations = query
    ? list.filter((location) => location.name.toLowerCase().includes(query.toLowerCase()))
    : [];
  const allSelected = list.length > 0 && list.every((location) => selectedGuids.includes(location.guid));
  const planPresets =
    planMode === "remove"
      ? presets.filter((preset) => preset.fillStorageLocationGuids.some((guid) => selectedGuids.includes(guid)))
      : presets;
  const hasScanTools = useMobileScanToolsEnabled();
  const hasSelection = selectedGuids.length > 0;
  const isBulkPending = bulk.remove.isPending || bulk.plan.isPending;

  return (
    <Screen
      scroll={false}
      contentStartsWithList
      header={
        <PageHeader
          title={title}
          subtitle={
            totals
              ? [t("collection.cardsCount", { count: totals.cardCount }), pricing.formatCompact(totals.totalValue)].join(" · ")
              : t("storage.subtitle")
          }
          actions={
            <View style={{ flexDirection: "row", gap: SPACING.sm }}>
              {isSelecting || list.length > 0 ? (
                <IconButton
                  icon={isSelecting ? "close" : "more"}
                  accessibilityLabel={isSelecting ? t("storage.bulk.doneSelecting") : t("listRow.moreActions")}
                  onPress={() => (isSelecting ? stopSelecting() : setListMenuOpen(true))}
                />
              ) : null}
              {!locked && !isSelecting ? (
                <IconButton icon="plus" variant="primary" accessibilityLabel={t("storage.newLocation")} onPress={() => setIsAddMenuOpen(true)} />
              ) : null}
            </View>
          }
        >
          {viewSwitcher}
          {isSelecting ? (
            <View style={{ gap: SPACING.sm }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SPACING.sm }}>
                <AppText size="sm" weight="semibold" accessibilityLiveRegion="polite">
                  {t("storage.bulk.selectedCount", { count: selectedGuids.length })}
                </AppText>
                <Button
                  size="sm"
                  variant="ghost"
                  label={allSelected ? t("storage.bulk.clear") : t("storage.bulk.selectAll")}
                  onPress={() =>
                    setSelectedGuids(
                      allSelected ? [] : list.slice(0, STORAGE_LOCATION_BULK_MAX).map((location) => location.guid),
                    )
                  }
                />
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
                {hasScanTools ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    label={t("storage.labels.print")}
                    disabled={!hasSelection || isBulkPending}
                    onPress={() => {
                      setStorageSelection(selectedGuids);
                      router.push(STORAGE_LABELS_ROUTE);
                    }}
                  />
                ) : null}
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("storage.bulk.setSize")}
                  disabled={!hasSelection || isBulkPending}
                  onPress={() => {
                    setStorageSelection(selectedGuids);
                    router.push(STORAGE_BULK_SIZE_ROUTE);
                  }}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("storage.bulk.addToPlan")}
                  disabled={!hasSelection || isBulkPending || presets.length === 0}
                  onPress={() => setPlanMode("add")}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("storage.bulk.removeFromPlan")}
                  disabled={!hasSelection || isBulkPending || presets.length === 0}
                  onPress={() => setPlanMode("remove")}
                />
                <Button
                  size="sm"
                  variant="destructive"
                  label={t("storage.delete")}
                  disabled={!hasSelection || isBulkPending}
                  loading={bulk.remove.isPending}
                  onPress={bulk.confirmDelete}
                />
              </View>
            </View>
          ) : null}
          {list.length > 0 && !isSelecting ? (
            <SearchInput
              value={search}
              onChangeText={setSearch}
              placeholder={t("storage.searchPlaceholder")}
              accessibilityLabel={t("storage.searchPlaceholder")}
            />
          ) : null}
        </PageHeader>
      }
    >
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        style={{ marginHorizontal: -SCREEN_GUTTER }}
        data={query ? [] : list}
        keyExtractor={(location) => location.guid}
        contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, paddingTop: SCREEN_GUTTER, paddingBottom: SPACING.xxl }}
        keyboardShouldPersistTaps="handled"
        onEndReachedThreshold={LIST_END_THRESHOLD}
        onEndReached={() => {
          if (!query && locations.hasNextPage && !locations.isFetchingNextPage) void locations.fetchNextPage();
        }}
        refreshControl={
          <PullToRefreshControl
            onRefresh={() => locations.refetch()}
          />
        }
        ListHeaderComponent={
          locked || (locations.isError && list.length > 0) || locationActions.remove.isError || query || list.length > 0 ? (
            <View style={{ gap: SPACING.lg, paddingBottom: query ? SPACING.lg : SPACING.sm }}>
              {locked ? (
                <Callout
                  tone="info"
                  title={t("storage.businessOnly")}
                  description={list.length > 0 ? t("storage.lockedWithLocations") : t("storage.locked")}
                />
              ) : null}
              {locations.isError && list.length > 0 ? (
                <Callout
                  tone="destructive"
                  title={t("storage.loadFailed")}
                  action={
                    <Button
                      size="sm"
                      variant="secondary"
                      label={t("recovery.retry")}
                      loading={locations.isRefetching}
                      onPress={() => void locations.refetch()}
                    />
                  }
                />
              ) : null}
              {locationActions.remove.isError ? <Callout tone="destructive" title={t("storage.deleteFailed")} /> : null}
              {!query && list.length > 0 ? (
                <SectionHeader
                  title={t("storage.locationsCount", { count: firstPage?.total ?? list.length })}
                  action={
                    <PillButton
                      icon="selector"
                      label={t(`storage.sort.options.${locationSort}`)}
                      accessibilityLabel={t("storage.sortCurrent", { sort: t(`storage.sort.options.${locationSort}`) })}
                      onPress={() => setSortSheetOpen(true)}
                    />
                  }
                />
              ) : null}
              {matchingLocations.length > 0 ? (
                <View style={{ gap: SPACING.sm }}>
                  <SectionHeader title={t("storage.matchingLocations")} />
                  <ListGroup>
                    {matchingLocations.map((location) => (
                      <ListRow
                        key={location.guid}
                        icon="storage"
                        title={location.name}
                        titleIcon={privateTitleIcon(location, t)}
                        subtitle={storageLocationFillLabel(location, t)}
                        onPress={() => openLocation(location.guid)}
                        onPressIn={() => prefetchStorageLocation(location.guid)}
                      />
                    ))}
                  </ListGroup>
                </View>
              ) : null}
              {query ? (
                results.isError ? (
                  <Callout
                    tone="destructive"
                    title={t("storage.searchFailed")}
                    action={
                      <Button
                        size="sm"
                        variant="secondary"
                        label={t("recovery.retry")}
                        loading={results.isRefetching}
                        onPress={() => void results.refetch()}
                      />
                    }
                  />
                ) : results.isPending ? (
                  <ListSkeleton rows={3} leading="thumbnail" hasSubtitle hasTrailing={false} />
                ) : results.data.length === 0 ? (
                  matchingLocations.length > 0 ? null : (
                    <EmptyState icon="search" title={t("storage.noResultsTitle")} description={t("storage.noResultsDescription", { query })} />
                  )
                ) : (
                  <ListGroup>
                    {results.data.map((entry) => (
                      <CardRow
                        key={entry.scanId}
                        name={entry.card.name}
                        subtitle={`${entry.locationName} · ${t("storage.position", { position: formatStorageSlot(entry.position, entry.locationBatchSize) })}`}
                        imageUrl={absoluteUrl(entry.card.image?.small)}
                        onPress={() =>
                          router.push({
                            pathname: "/card/[scanId]",
                            params: { scanId: entry.scanId, guid: entry.collectionGuid },
                          })
                        }
                      />
                    ))}
                  </ListGroup>
                )
              ) : null}
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          query ? undefined : locations.isPending ? (
            <ListSkeleton rows={5} hasSubtitle />
          ) : locations.isError ? (
            <QueryErrorState
              title={t("storage.loadFailed")}
              error={locations.error}
              onRetry={() => void locations.refetch()}
              isRetrying={locations.isRefetching}
            />
          ) : (
            <EmptyState icon="storage" title={t("storage.emptyTitle")} description={t("storage.emptyDescription")} />
          )
        }
        ListFooterComponent={
          locations.isFetchingNextPage ? <ListLoadingFooter /> : undefined
        }
        renderItem={({ item: location, index }) => (
          <ListGroupItem index={index} count={list.length}>
            {isSelecting ? (
              <ListRow
                title={location.name}
                titleIcon={privateTitleIcon(location, t)}
                subtitle={storageLocationFillLabel(location, t, usesOf(location.guid).length)}
                leading={<CheckboxIndicator checked={selectedGuids.includes(location.guid)} />}
                checked={selectedGuids.includes(location.guid)}
                onPress={() => toggleSelected(location.guid)}
              />
            ) : (
              <LibrarySelectableRow isSelected={location.guid === selectedGuid}>
                <StorageLocationRow
                  location={location}
                  isSelected={onSelectGuid ? location.guid === selectedGuid : undefined}
                  showsLastUsed={locationSort === "recent"}
                  value={pricing.formatCompact(location.totalValue)}
                  exactValue={pricing.format(location.totalValue)}
                  onPress={() => openLocation(location.guid)}
                  onPressIn={() => prefetchStorageLocation(location.guid)}
                  onLongPress={locked ? undefined : () => setActionsLocation({ guid: location.guid, name: location.name })}
                  longPressLabel={t("storage.actions")}
                />
              </LibrarySelectableRow>
            )}
          </ListGroupItem>
        )}
      />
      <OptionSheet
        visible={actionsLocation !== null}
        title={actionsLocation?.name ?? t("storage.actions")}
        options={locationActions.options}
        selected={[]}
        onSelect={(action) => {
          const location = actionsLocation;
          setActionsLocation(null);
          if (location) locationActions.runAction(location, action);
        }}
        onClose={() => setActionsLocation(null)}
      />
      <OptionSheet
        visible={listMenuOpen}
        title={t("storage.title")}
        options={[
          { value: "pickList", label: t("storage.pickList.open"), description: t("storage.pickList.description") },
          ...(locked ? [] : [{ value: "select", label: t("storage.bulk.select") }]),
        ]}
        selected={[]}
        onSelect={(action) => {
          setListMenuOpen(false);
          if (action === "select") setIsSelecting(true);
          else router.push("/storage-pick-list");
        }}
        onClose={() => setListMenuOpen(false)}
      />
      <OptionSheet
        visible={sortSheetOpen}
        title={t("storage.sort.title")}
        options={STORAGE_LOCATION_SORTS.map((sort) => ({ value: sort, label: t(`storage.sort.options.${sort}`) }))}
        selected={[locationSort]}
        onSelect={(sort) => {
          const nextSort = parseStorageLocationSort(sort);
          setSortSheetOpen(false);
          setLocationSort(nextSort);
          writeKv(STORAGE_LOCATION_SORT_KEY, nextSort);
        }}
        onClose={() => setSortSheetOpen(false)}
      />
      <OptionSheet
        visible={planMode !== null}
        title={planMode === "remove" ? t("storage.bulk.removeFromPlan") : t("storage.bulk.addToPlan")}
        description={t("storage.bulk.pickPreset", { count: selectedGuids.length })}
        options={planPresets.map((preset) => ({ value: preset.guid, label: preset.name }))}
        emptyMessage={t("storage.bulk.noPresets")}
        selected={[]}
        onSelect={(presetGuid) => {
          const mode = planMode;
          setPlanMode(null);
          if (mode) bulk.plan.mutate({ presetGuid, mode });
        }}
        onClose={() => setPlanMode(null)}
      />
      <OptionSheet
        visible={isAddMenuOpen}
        title={t("storage.add")}
        options={[
          { value: "location", label: t("storage.newLocation") },
          { value: "series", label: t("storage.series.title"), description: t("storage.series.menuDescription") },
        ]}
        selected={[]}
        onSelect={(choice) => {
          setIsAddMenuOpen(false);
          router.push(STORAGE_ADD_ROUTES[choice === "series" ? "series" : "location"]);
        }}
        onClose={() => setIsAddMenuOpen(false)}
      />
    </Screen>
  );
}
