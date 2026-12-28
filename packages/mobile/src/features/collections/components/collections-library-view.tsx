import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast-provider";
import { deleteCollection, emptyCollection } from "@/features/collections/api/collections";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { SearchInput } from "@/components/ui/search-input";
import { OptionSheet } from "@/components/ui/option-sheet";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { CollectionChangeTrend } from "@/features/collections/components/collection-change-trend";
import { widgetSummaryQueryOptions } from "@/features/widgets/api/widget-summary";
import { isPreviousDayYesterday, matchLanguagesSummary, valueChangeOf } from "@magic-vault/shared";
import { PillButton } from "@/components/ui/pill-button";
import { SectionHeader } from "@/components/ui/section-header";
import { CollectionShareLinksSheet } from "@/features/collections/components/collection-share-links-sheet";
import { collectionShareLinksQueryOptions } from "@/features/share-links/api/share-links";
import { LibrarySummary } from "@/features/collections/components/library-summary";
import { billingQueryOptions } from "@/features/org/api/billing";
import { openOrgReview, valueChangeCaption } from "@/features/home/lib/org-review";
import { relativeTimeLabel } from "@/lib/relative-time-label";
import { LIBRARY_CHANGE_PILL_MIN_WIDTH, LIBRARY_CHANGE_SPARKLINE, LIBRARY_COLLECTION_SORTS } from "@/lib/constants/library";
import { LIBRARY_COLLECTION_SORT_KEY } from "@/lib/constants/storage-keys";
import { readKv, writeKv } from "@/lib/storage/kv";
import { absoluteUrl } from "@/lib/url";
import { playSelectionHaptic } from "@/lib/haptics";
import type { LibraryCollectionSort } from "@/lib/interfaces/library";
import { useCollectionActions } from "@/features/collections/api/use-collection-actions";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { orgOverviewQueryOptions } from "@/features/home/api/overview";
import { HomeCollectionRow } from "@/features/home/components/home-collection-row";
import { useScanLocks } from "@/features/stream/api/use-app-stream";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePrefetchCollectionFirstPage } from "@/hooks/use-prefetch-collection-first-page";
import { usePricing } from "@/hooks/use-pricing";
import { useSession } from "@/lib/auth/session";
import { useMobileCatchUpEnabled } from "@/features/org/api/use-mobile-catch-up-enabled";
import { COLLECTION_EMPTY_GUIDS_SEPARATOR, COLLECTION_SEARCH_MIN_COUNT } from "@/lib/constants/collections";
import { SPACING } from "@/lib/constants/theme";
import type { CollectionActionTarget } from "@/lib/interfaces/collections";
import type { LibraryViewProps } from "@/lib/interfaces/library";
import { errorMessageWithReason } from "@/lib/error-reason";

export function CollectionsLibraryView({ title, viewSwitcher }: LibraryViewProps) {
  const { t, i18n } = useTranslation();
  const pricing = usePricing();
  const orgId = useActiveOrgId();
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const showsMatchLanguages = billing?.featureFlags?.collectionMatchLanguages === true;
  const showsShareLinks = billing?.featureFlags?.collectionShareLinksMenu === true;
  const { data: collectionShareLinks } = useQuery(collectionShareLinksQueryOptions(orgId, showsShareLinks));
  const shareLinksOf = (guid: string) =>
    showsShareLinks ? (collectionShareLinks ?? []).filter((link) => link.subjectGuid === guid) : [];
  const [shareLinksGuid, setShareLinksGuid] = useState<string | null>(null);
  const prefetchCollectionFirstPage = usePrefetchCollectionFirstPage();
  const { user } = useSession();
  const [search, setSearch] = useState("");
  const locks = useScanLocks();
  const { collection: scanTarget, collections: allCollections, collectionsQuery } = useScanTarget();
  const overview = useQuery(orgOverviewQueryOptions(orgId));
  const widgetSummary = useQuery({
    ...widgetSummaryQueryOptions(orgId, false),
    refetchInterval: false,
  });
  const trendsByGuid = new Map((widgetSummary.data?.collections ?? []).map((trend) => [trend.guid, trend]));
  const rowValue = (value: number | undefined) => (value != null ? pricing.formatCompact(value) : null);
  const rowExactValue = (value: number | undefined) => (value != null ? pricing.format(value) : null);
  const rowChange = (guid: string) => {
    const trend = trendsByGuid.get(guid);
    const change = trend ? valueChangeOf(trend, pricing.format, i18n.language) : null;
    const values = trend ? [...trend.valueHistory.map((point) => point.totalValue), trend.totalValue] : [];
    const label = change ? `${change.change}, ${change.percent}` : t("library.noChange");
    const addedToday =
      trend && trend.previousCardCount != null && isPreviousDayYesterday(trend.previousDay)
        ? trend.cardCount - trend.previousCardCount
        : 0;
    return { change, values, baseline: trend?.previousValue ?? null, label, addedToday };
  };
  const scanTargetGuid = scanTarget?.guid;
  const [collectionSort, setCollectionSort] = useState<LibraryCollectionSort>(() => {
    const stored = readKv(LIBRARY_COLLECTION_SORT_KEY);
    return LIBRARY_COLLECTION_SORTS.find((sort) => sort === stored) ?? "recent";
  });
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const collectionValues = overview.data?.collectionValues;
  const [actionsCollection, setActionsCollection] = useState<CollectionActionTarget | null>(null);
  const collectionActions = useCollectionActions({
    includesScanInto: true,
    shareLinkCountGuid: actionsCollection?.guid,
    sessionCollectionGuid: actionsCollection?.guid,
  });

  const sorted = useMemo(
    () =>
      [...allCollections].sort((first, second) => {
        if (collectionSort === "name") return first.name.localeCompare(second.name);
        if (collectionSort === "cards") return second.cardCount - first.cardCount;
        if (collectionSort === "value") {
          return (collectionValues?.[second.guid] ?? 0) - (collectionValues?.[first.guid] ?? 0);
        }
        const firstIsLive = !!locks[first.guid];
        const secondIsLive = !!locks[second.guid];
        if (firstIsLive !== secondIsLive) return firstIsLive ? -1 : 1;
        const firstIsTarget = first.guid === scanTargetGuid;
        const secondIsTarget = second.guid === scanTargetGuid;
        if (firstIsTarget !== secondIsTarget) return firstIsTarget ? -1 : 1;
        return new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime();
      }),
    [allCollections, locks, scanTargetGuid, collectionSort, collectionValues],
  );
  const query = search.trim().toLowerCase();
  const filtered = query ? sorted.filter((collection) => collection.name.toLowerCase().includes(query)) : sorted;
  const overviewData = overview.data;
  const summaryData = widgetSummary.data;
  const orgChange = summaryData ? valueChangeOf(summaryData.all, pricing.format, i18n.language) : null;
  const now = Date.now();
  const openNewCollection = () => router.push("/collection-new");
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const isCatchUpEnabled = useMobileCatchUpEnabled();
  const [isSelecting, setIsSelecting] = useState(false);
  const [listMenuOpen, setListMenuOpen] = useState(false);
  const runListMenuAction = (action: string) => {
    setListMenuOpen(false);
    if (action === "select") setIsSelecting(true);
  };
  const [selectedGuids, setSelectedGuids] = useState<string[]>([]);
  const stopSelecting = () => {
    setIsSelecting(false);
    setSelectedGuids([]);
  };
  const toggleSelected = (guid: string) => {
    playSelectionHaptic();
    setSelectedGuids((current) =>
      current.includes(guid) ? current.filter((selected) => selected !== guid) : [...current, guid],
    );
  };
  const allSelected = filtered.length > 0 && filtered.every((collection) => selectedGuids.includes(collection.guid));
  const bulk = useMutation({
    mutationFn: async (action: "empty" | "delete") => {
      for (const guid of selectedGuids) {
        if (action === "empty") await emptyCollection(guid);
        else await deleteCollection(guid);
      }
    },
    onSuccess: (_result, action) => {
      showToast({
        message: t(action === "empty" ? "collections.bulk.emptied" : "collections.bulk.deleted", {
          count: selectedGuids.length,
        }),
        tone: "success",
      });
      stopSelecting();
    },
    onError: (error) => showToast({ message: errorMessageWithReason(t("collections.bulk.failed"), error, t), tone: "destructive" }),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      void queryClient.invalidateQueries({ queryKey: ["collection-cards"] });
      void queryClient.invalidateQueries({ queryKey: ["org-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["billing"] });
    },
  });
  const confirmBulk = (action: "empty" | "delete") =>
    Alert.alert(
      t(action === "empty" ? "collections.bulk.emptyTitle" : "collections.bulk.deleteTitle", {
        count: selectedGuids.length,
      }),
      t(action === "empty" ? "collections.bulk.emptyDescription" : "collections.bulk.deleteDescription"),
      [
        { text: t("collections.cancel"), style: "cancel" },
        {
          text: t(action === "empty" ? "collections.emptyConfirm" : "collections.deleteConfirm"),
          style: "destructive",
          onPress: () => bulk.mutate(action),
        },
      ],
    );

  return (
    <Screen
      onRefresh={() => Promise.all([collectionsQuery.refetch(), overview.refetch(), widgetSummary.refetch()])}
      header={
        <PageHeader
          title={title}
          actions={
            <View style={{ flexDirection: "row", gap: SPACING.sm }}>
              {sorted.length > 0 ? (
                <IconButton
                  icon={isSelecting ? "close" : "more"}
                  accessibilityLabel={isSelecting ? t("collections.bulk.doneSelecting") : t("listRow.moreActions")}
                  onPress={() => (isSelecting ? stopSelecting() : setListMenuOpen(true))}
                />
              ) : null}
              {sorted.length > 0 && !isSelecting ? (
                <IconButton icon="plus" variant="primary" accessibilityLabel={t("collections.new")} onPress={openNewCollection} />
              ) : null}
            </View>
          }
        >
          {viewSwitcher}
          {isSelecting ? (
            <View style={{ gap: SPACING.sm }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SPACING.sm }}>
                <AppText size="sm" weight="semibold" accessibilityLiveRegion="polite">
                  {t("collections.bulk.selectedCount", { count: selectedGuids.length })}
                </AppText>
                <Button
                  size="sm"
                  variant="ghost"
                  label={allSelected ? t("collections.bulk.clear") : t("collections.bulk.selectAll")}
                  onPress={() => setSelectedGuids(allSelected ? [] : filtered.map((collection) => collection.guid))}
                />
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("collections.empty")}
                  disabled={selectedGuids.length === 0 || bulk.isPending}
                  onPress={() =>
                    isCatchUpEnabled
                      ? router.push({
                          pathname: "/collection-empty",
                          params: { guids: selectedGuids.join(COLLECTION_EMPTY_GUIDS_SEPARATOR) },
                        })
                      : confirmBulk("empty")
                  }
                />
                <Button
                  size="sm"
                  variant="destructive"
                  label={t("collections.delete")}
                  disabled={selectedGuids.length === 0 || bulk.isPending}
                  loading={bulk.isPending}
                  onPress={() => confirmBulk("delete")}
                />
              </View>
            </View>
          ) : null}
          {sorted.length > COLLECTION_SEARCH_MIN_COUNT ? (
            <SearchInput
              value={search}
              onChangeText={setSearch}
              placeholder={t("home.searchPlaceholder")}
              accessibilityLabel={t("home.searchPlaceholder")}
            />
          ) : null}
        </PageHeader>
      }
    >
      {collectionsQuery.isError ? (
        <Callout
          tone="destructive"
          title={t("collections.loadFailed")}
          action={
            <Button
              size="sm"
              variant="secondary"
              label={t("recovery.retry")}
              loading={collectionsQuery.isRefetching}
              onPress={() => void collectionsQuery.refetch()}
            />
          }
        />
      ) : null}
      {(collectionsQuery.isPending || sorted.length > 0) && !isSelecting ? (
        <LibrarySummary
          totalValue={overviewData && !overviewData.isValuePending ? pricing.format(overviewData.totalValue) : null}
          change={orgChange}
          changeCaption={valueChangeCaption(summaryData?.all.previousDay, t, i18n.language)}
          cardCount={overviewData?.cardCount ?? null}
          scansToday={overviewData?.scansToday ?? null}
          reviewCount={summaryData?.review.needsReviewCount ?? 0}
          isLoading={overview.isPending || collectionsQuery.isPending}
          onOpenReview={() => openOrgReview(summaryData?.review.cards[0])}
        />
      ) : null}
      {widgetSummary.isError ? (
        <Callout
          tone="destructive"
          title={t("library.changeLoadFailed")}
          action={<Button label={t("recovery.retry")} onPress={() => void widgetSummary.refetch()} />}
        />
      ) : null}
      {collectionActions.empty.isError || collectionActions.remove.isError ? (
        <Callout
          tone="destructive"
          title={collectionActions.empty.isError ? t("collections.emptyFailed") : t("collections.deleteFailed")}
        />
      ) : null}

      {collectionsQuery.isPending ? (
        <ListSkeleton rows={5} hasSubtitle />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon="collections"
          title={t("collections.emptyTitle")}
          description={t("collections.createDescription")}
          action={<Button icon="plus" label={t("collections.new")} onPress={openNewCollection} />}
        />
      ) : filtered.length === 0 ? (
        <EmptyState icon="search" title={t("home.noSearchResultsTitle")} description={t("home.noSearchResultsDescription")} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader
            title={t("library.collectionsCount", { count: filtered.length })}
            action={
              <PillButton
                icon="selector"
                label={t(`library.sort.options.${collectionSort}`)}
                accessibilityLabel={t("library.sortCurrent", { sort: t(`library.sort.options.${collectionSort}`) })}
                onPress={() => setSortSheetOpen(true)}
              />
            }
          />
          <ListGroup>
            {filtered.map((collection) => {
              const value = overviewData?.collectionValues[collection.guid];
              const lock = locks[collection.guid];
              const change = rowChange(collection.guid);
              const shareLinkCount = shareLinksOf(collection.guid).length;
              const isScanTarget = collection.guid === scanTargetGuid;
              const statusLabel = lock
                ? lock.userId === user?.id
                  ? t("home.live.yourSession")
                  : t("home.live.scanningBy", { name: lock.displayName })
                : isScanTarget
                  ? t("collections.scanTarget")
                  : null;
              return (
                <HomeCollectionRow
                  key={collection.guid}
                  onPressIn={() => prefetchCollectionFirstPage(collection.guid)}
                  name={collection.name}
                  isPrivate={collection.isPrivate}
                  sideAction={
                    shareLinkCount > 0 && !isSelecting ? (
                      <IconButton
                        icon="link"
                        variant="plain"
                        accessibilityLabel={t("shareLinks.collectionMenuLabel", {
                          count: shareLinkCount,
                          name: collection.name,
                        })}
                        onPress={() => setShareLinksGuid(collection.guid)}
                      />
                    ) : undefined
                  }
                  previewImageUrls={collection.previewImages.flatMap((image) => absoluteUrl(image) ?? [])}
                  isScanTarget={isScanTarget}
                  isLive={!!lock}
                  value={rowValue(value)}
                  exactValue={rowExactValue(value)}
                  caption={
                    lock
                      ? null
                      : t("library.updatedAgo", { time: relativeTimeLabel(collection.updatedAt, t, i18n.language, now) })
                  }
                  trailing={
                    <View style={{ alignItems: "flex-end", gap: SPACING.xs, flexShrink: 0 }}>
                      {rowValue(value) ? (
                        <AppText weight="semibold" numberOfLines={1}>
                          {rowValue(value)}
                        </AppText>
                      ) : null}
                      {widgetSummary.isPending ? (
                        <Skeleton width={LIBRARY_CHANGE_SPARKLINE.width + LIBRARY_CHANGE_PILL_MIN_WIDTH} height={LIBRARY_CHANGE_SPARKLINE.height} />
                      ) : (
                        <CollectionChangeTrend
                          values={change.values}
                          baseline={change.baseline}
                          change={change.change}
                          noChangeLabel={t("library.noChange")}
                        />
                      )}
                    </View>
                  }
                  trailingAccessibilityLabel={[rowExactValue(value), widgetSummary.isPending ? null : change.label]
                    .filter(Boolean)
                    .join(", ")}
                  subtitle={[
                    statusLabel,
                    collection.game?.name,
                    showsMatchLanguages && collection.game
                      ? matchLanguagesSummary(collection, t("collections.everyLanguage"))
                      : null,
                    t("collection.cardsCount", { count: collection.cardCount }),
                    change.addedToday > 0 ? t("library.addedToday", { count: change.addedToday }) : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  checked={isSelecting ? selectedGuids.includes(collection.guid) : undefined}
                  onPress={() =>
                    isSelecting
                      ? toggleSelected(collection.guid)
                      : router.push({ pathname: "/collection/[guid]", params: { guid: collection.guid } })
                  }
                  onLongPress={
                    isSelecting ? undefined : () => setActionsCollection({ guid: collection.guid, name: collection.name })
                  }
                  longPressLabel={t("collections.actions")}
                />
              );
            })}
          </ListGroup>
        </View>
      )}
      <CollectionShareLinksSheet
        collectionGuid={shareLinksGuid}
        links={shareLinksGuid ? shareLinksOf(shareLinksGuid) : []}
        onClose={() => setShareLinksGuid(null)}
      />
      <OptionSheet
        visible={listMenuOpen}
        title={title}
        options={[
          { value: "select", label: t("collections.bulk.select") },
        ]}
        selected={[]}
        onSelect={runListMenuAction}
        onClose={() => setListMenuOpen(false)}
      />
      <OptionSheet
        visible={sortSheetOpen}
        title={t("library.sort.title")}
        options={LIBRARY_COLLECTION_SORTS.map((sort) => ({ value: sort, label: t(`library.sort.options.${sort}`) }))}
        selected={[collectionSort]}
        onSelect={(sort) => {
          const nextSort = LIBRARY_COLLECTION_SORTS.find((candidate) => candidate === sort) ?? "recent";
          setSortSheetOpen(false);
          setCollectionSort(nextSort);
          writeKv(LIBRARY_COLLECTION_SORT_KEY, nextSort);
        }}
        onClose={() => setSortSheetOpen(false)}
      />
      <OptionSheet
        visible={actionsCollection !== null}
        title={actionsCollection?.name ?? t("collections.actions")}
        options={collectionActions.options}
        selected={[]}
        onSelect={(action) => {
          const collection = actionsCollection;
          setActionsCollection(null);
          if (collection) collectionActions.runAction(collection, action);
        }}
        onClose={() => setActionsCollection(null)}
      />
    </Screen>
  );
}
