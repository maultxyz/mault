import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMobileScanToolsEnabled } from "@/features/scanner/api/use-mobile-scan-tools-enabled";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, ScrollView, View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { cardTileArtSources } from "@/lib/card-art";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { SearchInput } from "@/components/ui/search-input";
import { SectionHeader } from "@/components/ui/section-header";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { FilterChip } from "@/features/collections/components/filter-chip";
import { rememberCatalogCard } from "@/features/search/api/catalog-card-search";
import { useCatalogCardSearch } from "@/features/search/api/use-catalog-card-search";
import { useCatalogGames } from "@/features/search/api/use-catalog-games";
import { ownedCardSearchQueryOptions } from "@/features/search/api/owned-card-search";
import { searchLocally } from "@/features/search/lib/global-search";
import { storageLocationsQueryOptions } from "@/features/storage/api/storage";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePricing } from "@/hooks/use-pricing";
import { useLedRulesEnabled } from "@/features/led-rules/api/use-led-rules-enabled";
import { useSettingsRegroupEnabled } from "@/features/settings/api/use-settings-regroup-enabled";
import { useActiveOrgId } from "@/hooks/use-org";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import { useCsvExportTemplatesEnabled } from "@/features/csv-export-templates/api/use-csv-export-templates-enabled";
import { EXPORTS_SETTINGS_KEY } from "@/lib/constants/csv-export-templates";
import { settingsSectionLinks } from "@/features/settings/lib/settings-section-links";
import { SPACING } from "@/lib/constants/theme";
import { absoluteUrl } from "@/lib/url";
import { Button } from "@/components/ui/button";
import { forgetRecentSearches, readRecentSearches, rememberRecentSearch } from "@/features/search/lib/recent-searches";
import { subscribeToGlobalSearchRequests, takeRequestedGlobalSearch } from "@/features/search/lib/global-search-requests";
import { GLOBAL_SEARCH_TAB_VIEW_KEY } from "@/lib/constants/search";
import type { AddCardTargetRouteParams, GlobalSearchViewProps, RecentSearch } from "@/lib/interfaces/search";
import {
  CATALOG_SEARCH_MIN_QUERY_LENGTH,
  GLOBAL_SEARCH_MIN_QUERY_LENGTH,
  globalSearchGamesFor,
  isGlobalSearchGameSelected,
  selectedGlobalSearchGameKey,
  ownedCardSearchPlacementOf,
  savedCardFinish,
  toggledGlobalSearchSections,
  type GlobalSearchSectionKey,
} from "@magic-vault/shared";
import { privateTitleIcon } from "@/lib/private-title-icon";

export function GlobalSearchView({ onBack }: GlobalSearchViewProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const addCardTarget = useLocalSearchParams<AddCardTargetRouteParams>();
  const [search, setSearch] = useState("");
  const [collapsedSections, setCollapsedSections] = useState<GlobalSearchSectionKey[]>([]);
  const toggleSection = (section: GlobalSearchSectionKey) =>
    setCollapsedSections((current) => toggledGlobalSearchSections(current, section));
  const searchViewKey = useId();
  const isSearchTab = !onBack;
  const hasScanTools = useMobileScanToolsEnabled();
  useEffect(() => {
    const viewKeys = isSearchTab ? [searchViewKey, GLOBAL_SEARCH_TAB_VIEW_KEY] : [searchViewKey];
    const applyRequestedSearch = () => {
      const requestedQuery = takeRequestedGlobalSearch(viewKeys);
      if (requestedQuery != null) setSearch(requestedQuery);
    };
    applyRequestedSearch();
    return subscribeToGlobalSearchRequests(applyRequestedSearch);
  }, [isSearchTab, searchViewKey]);
  const [recentSearches, setRecentSearches] = useState(readRecentSearches);
  const clearRecentSearches = () => {
    forgetRecentSearches();
    setRecentSearches([]);
  };
  const query = search.trim();
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const searchesCards = debouncedQuery.length >= GLOBAL_SEARCH_MIN_QUERY_LENGTH;
  const searchesCatalog = debouncedQuery.length >= CATALOG_SEARCH_MIN_QUERY_LENGTH;
  const { collections, collection: scanTargetCollection } = useScanTarget();
  const queryClient = useQueryClient();
  const pricing = usePricing();
  const [requestedGameKey, setRequestedGameKey] = useState<string | null | undefined>(undefined);
  const { catalogGames: availableGames } = useCatalogGames();
  const selectedGameKey = selectedGlobalSearchGameKey(availableGames, requestedGameKey, scanTargetCollection?.game?.key);
  const rememberSearch = () =>
    setRecentSearches(rememberRecentSearch(search, availableGames.length > 0 ? selectedGameKey : requestedGameKey));
  const searchAgain = ({ query: recentQuery, gameKey }: RecentSearch) => {
    setSearch(recentQuery);
    if (gameKey !== undefined) setRequestedGameKey(gameKey);
  };
  const recentSearchGameName = ({ gameKey }: RecentSearch) =>
    gameKey === undefined || availableGames.length <= 1
      ? undefined
      : (availableGames.find((game) => game.gameKey === gameKey)?.gameName ?? t("search.allGames"));
  const catalogGames = useMemo(
    () => globalSearchGamesFor(availableGames, selectedGameKey),
    [availableGames, selectedGameKey],
  );
  const searchableCollections = useMemo(
    () => collections.filter((collection) => isGlobalSearchGameSelected(selectedGameKey, collection.game?.key)),
    [collections, selectedGameKey],
  );
  const catalog = useCatalogCardSearch(catalogGames, debouncedQuery, searchesCatalog);
  const locations = useQuery(storageLocationsQueryOptions(orgId, true));
  const cards = useInfiniteQuery(ownedCardSearchQueryOptions(orgId, debouncedQuery, selectedGameKey, searchesCards));
  const isLedRulesEnabled = useLedRulesEnabled();
  const isSettingsRegroupEnabled = useSettingsRegroupEnabled();
  const isExportsEnabled = useCsvExportTemplatesEnabled();
  const localResults = useMemo(
    () =>
      searchLocally(
        query,
        searchableCollections,
        locations.data ?? [],
        settingsSectionLinks(isLedRulesEnabled, isSettingsRegroupEnabled).filter(
          (section) => isExportsEnabled || section.key !== EXPORTS_SETTINGS_KEY,
        ),
        (section) => t(`settings.sections.${section.key}.title`),
      ),
    [query, searchableCollections, locations.data, t, isLedRulesEnabled, isSettingsRegroupEnabled, isExportsEnabled],
  );
  const cardResults = searchesCards ? (cards.data?.pages.flatMap((page) => page.results) ?? []) : [];
  const catalogResults = searchesCatalog ? catalog.results : [];
  const isSearchingCatalog = searchesCatalog && catalog.isLoadingFirstResults;
  const isLoadingOtherCatalogGames = searchesCatalog && catalog.isLoadingOtherGames;
  const catalogFailed = searchesCatalog && catalog.failed;
  const cardsFailed = cards.isError && !cards.isFetchNextPageError;
  const showsGameName = catalogGames.length > 1;
  const isSearchingCards = searchesCards && cards.isLoading;
  const isWaitingForDebounce = query.length >= GLOBAL_SEARCH_MIN_QUERY_LENGTH && query !== debouncedQuery;
  const resultCount =
    cardResults.length +
    catalogResults.length +
    localResults.collections.length +
    localResults.locations.length +
    localResults.settingsSections.length;
  useEffect(() => {
    if (!searchesCards || !cards.isSuccess || isSearchingCatalog || isLoadingOtherCatalogGames || debouncedQuery !== query) return;
    AccessibilityInfo.announceForAccessibility(t("search.resultsCount", { count: resultCount }));
  }, [
    searchesCards,
    cards.isSuccess,
    cards.dataUpdatedAt,
    isSearchingCatalog,
    isLoadingOtherCatalogGames,
    debouncedQuery,
    query,
    resultCount,
    t,
  ]);
  const hasAnyResult =
    cardResults.length > 0 ||
    catalogResults.length > 0 ||
    localResults.collections.length > 0 ||
    localResults.locations.length > 0 ||
    localResults.settingsSections.length > 0;

  return (
    <Screen
      onRefresh={() => Promise.all([locations.refetch(), searchesCards ? cards.refetch() : null])}
      header={
        <PageHeader
          title={t("search.title")}
          onBack={onBack}
          actions={
            onBack && hasScanTools ? (
              <Button
                size="sm"
                variant="secondary"
                label={t("quickAdd.button")}
                onPress={() =>
                  router.push({
                    pathname: "/quick-add",
                    params: { collectionGuid: addCardTarget.addToCollection, locationGuid: addCardTarget.addToLocation },
                  })
                }
              />
            ) : undefined
          }
        />
      }
    >
      <SearchInput
        value={search}
        onChangeText={setSearch}
        placeholder={t("search.placeholder")}
        accessibilityLabel={t("search.placeholder")}
        onClear={() => setSearch("")}
        clearAccessibilityLabel={t("search.clear")}
      />

      {availableGames.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityRole="radiogroup"
          accessibilityLabel={t("search.gameFilterLabel")}
          contentContainerStyle={{ gap: SPACING.sm }}
        >
          <FilterChip
            label={t("search.allGames")}
            selected={selectedGameKey === null}
            selectionRole="radio"
            onPress={() => setRequestedGameKey(null)}
          />
          {availableGames.map((game) => (
            <FilterChip
              key={game.gameKey}
              label={game.gameName}
              selected={selectedGameKey === game.gameKey}
              selectionRole="radio"
              onPress={() => setRequestedGameKey(game.gameKey)}
            />
          ))}
        </ScrollView>
      ) : null}

      {!query && recentSearches.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader
            title={t("search.recent.title")}
            action={<Button variant="ghost" size="sm" label={t("search.recent.clear")} onPress={clearRecentSearches} />}
          />
          <ListGroup>
            {recentSearches.map((recentSearch) => (
              <ListRow
                key={`${recentSearch.gameKey}-${recentSearch.query}`}
                icon="clock"
                title={recentSearch.query}
                subtitle={recentSearchGameName(recentSearch)}
                accessibilityHint={t("search.recent.searchAgain")}
                onPress={() => searchAgain(recentSearch)}
              />
            ))}
          </ListGroup>
        </View>
      ) : null}

      {!query && recentSearches.length === 0 ? (
        <EmptyState icon="search" title={t("search.promptTitle")} description={t("search.promptDescription")} />
      ) : null}

      {!query ? null : (
        <>
          {cardsFailed ? <Callout tone="destructive" title={t("search.loadFailed")} /> : null}

          {isSearchingCards || isWaitingForDebounce || cardResults.length > 0 ? (
            <View style={{ gap: SPACING.sm }}>
              <SectionHeader
                title={t("search.sections.cards")}
                isCollapsed={collapsedSections.includes("cards")}
                onToggleCollapsed={() => toggleSection("cards")}
              />
              {collapsedSections.includes("cards") ? null : (
                <>
                  {isSearchingCards || isWaitingForDebounce ? (
                    <ListSkeleton rows={3} leading="thumbnail" hasSubtitle hasTrailing={false} />
                  ) : (
                    <ListGroup>
                      {cardResults.map((result) => {
                        const placement = ownedCardSearchPlacementOf(result);
                        const placementText =
                          placement?.kind === "location"
                            ? placement.slot
                              ? t("search.locationPosition", { location: placement.locationName, position: placement.slot })
                              : placement.locationName
                            : placement?.kind === "bin"
                              ? t("search.inBin", { bin: placement.binNumber })
                              : null;
                        const imageUrl = absoluteUrl(result.imageUrl);
                        return (
                          <ListRow
                            key={result.scanId}
                            title={result.cardName}
                            subtitle={[
                              placementText,
                              result.collectionName,
                              result.setName ?? result.setCode?.toUpperCase(),
                              result.isFoil ? t("search.foil") : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                            leading={<CardThumbnail imageUrl={imageUrl} />}
                            onPress={() => {
                              rememberSearch();
                              router.push({
                                pathname: "/card/[scanId]",
                                params: { scanId: result.scanId, guid: result.collectionGuid },
                              });
                            }}
                          />
                        );
                      })}
                      {searchesCards && cards.hasNextPage ? (
                        <ListRow
                          icon="expand"
                          title={cards.isFetchingNextPage ? t("search.loadingMore") : t("search.showMoreCards")}
                          subtitle={cards.isFetchNextPageError ? t("search.loadMoreFailed") : undefined}
                          tone={cards.isFetchNextPageError ? "destructive" : "default"}
                          disabled={cards.isFetchingNextPage}
                          onPress={() => void cards.fetchNextPage()}
                        />
                      ) : null}
                    </ListGroup>
                  )}
                </>
              )}
            </View>
          ) : null}

          {isSearchingCatalog || (isWaitingForDebounce && catalogGames.length > 0) || catalogResults.length > 0 ? (
            <View style={{ gap: SPACING.sm }}>
              <SectionHeader
                title={t("search.sections.catalog")}
                isCollapsed={collapsedSections.includes("catalog")}
                onToggleCollapsed={() => toggleSection("catalog")}
              />
              {collapsedSections.includes("catalog") ? null : (
                <>
                  {isSearchingCatalog || isWaitingForDebounce ? (
                    <ListSkeleton rows={3} leading="thumbnail" hasSubtitle hasTrailing={false} />
                  ) : (
                    <ListGroup>
                      {catalogResults.map(({ game, card, printingCount }) => {
                        const artSources = cardTileArtSources(card.image);
                        const price = pricing.priceOf(card, savedCardFinish(card));
                        return (
                          <ListRow
                            key={`${game.gameKey}-${card.id}`}
                            title={card.name}
                            subtitle={[
                              card.setName || card.set.toUpperCase(),
                              card.collectorNumber ? `#${card.collectorNumber}` : null,
                              showsGameName ? game.gameName : null,
                              price != null ? pricing.format(price) : null,
                              printingCount > 1 ? t("search.printings.count", { count: printingCount }) : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                            leading={<CardThumbnail {...artSources} />}
                            onPress={() => {
                              rememberSearch();
                              rememberCatalogCard(queryClient, game.gameKey, card);
                              router.push({
                                pathname: "/catalog-card",
                                params: {
                                  id: card.id,
                                  gameKey: game.gameKey,
                                  searchViewKey,
                                  searchQuery: query,
                                  ...(addCardTarget.addToCollection ? { addToCollection: addCardTarget.addToCollection } : {}),
                                  ...(addCardTarget.addToLocation ? { addToLocation: addCardTarget.addToLocation } : {}),
                                },
                              });
                            }}
                          />
                        );
                      })}
                      {searchesCatalog && catalog.hasMore && !isLoadingOtherCatalogGames ? (
                        <ListRow
                          icon="expand"
                          title={catalog.isLoadingMore ? t("search.loadingMore") : t("search.showMoreCatalogCards")}
                          subtitle={catalog.loadMoreFailed && !catalog.isLoadingMore ? t("search.loadMoreFailed") : undefined}
                          tone={catalog.loadMoreFailed && !catalog.isLoadingMore ? "destructive" : "default"}
                          disabled={catalog.isLoadingMore}
                          onPress={catalog.loadMore}
                        />
                      ) : null}
                    </ListGroup>
                  )}
                  {isLoadingOtherCatalogGames && !isWaitingForDebounce ? (
                    <ListSkeleton rows={1} leading="thumbnail" hasSubtitle hasTrailing={false} />
                  ) : null}
                </>
              )}
            </View>
          ) : null}

          {catalogFailed ? <Callout tone="destructive" title={t("search.catalogLoadFailed")} /> : null}

          {localResults.collections.length > 0 ? (
            <View style={{ gap: SPACING.sm }}>
              <SectionHeader
                title={t("search.sections.collections")}
                isCollapsed={collapsedSections.includes("collections")}
                onToggleCollapsed={() => toggleSection("collections")}
              />
              {collapsedSections.includes("collections") ? null : (
                <>
                  <ListGroup>
                    {localResults.collections.map((collection) => (
                      <ListRow
                        key={collection.guid}
                        icon="collections"
                        title={collection.name}
                        titleIcon={privateTitleIcon(collection, t)}
                        subtitle={t("collection.cardsCount", { count: collection.cardCount })}
                        onPress={() => {
                          rememberSearch();
                          router.push({ pathname: "/collection/[guid]", params: { guid: collection.guid } });
                        }}
                      />
                    ))}
                  </ListGroup>
                </>
              )}
            </View>
          ) : null}

          {localResults.locations.length > 0 ? (
            <View style={{ gap: SPACING.sm }}>
              <SectionHeader
                title={t("search.sections.locations")}
                isCollapsed={collapsedSections.includes("locations")}
                onToggleCollapsed={() => toggleSection("locations")}
              />
              {collapsedSections.includes("locations") ? null : (
                <>
                  <ListGroup>
                    {localResults.locations.map((location) => (
                      <ListRow
                        key={location.guid}
                        icon="storage"
                        title={location.name}
                        titleIcon={privateTitleIcon(location, t)}
                        subtitle={t("collection.cardsCount", { count: location.cardCount })}
                        onPress={() => {
                          rememberSearch();
                          router.push({ pathname: "/storage/[guid]", params: { guid: location.guid } });
                        }}
                      />
                    ))}
                  </ListGroup>
                </>
              )}
            </View>
          ) : null}

          {localResults.settingsSections.length > 0 ? (
            <View style={{ gap: SPACING.sm }}>
              <SectionHeader
                title={t("search.sections.settings")}
                isCollapsed={collapsedSections.includes("settings")}
                onToggleCollapsed={() => toggleSection("settings")}
              />
              {collapsedSections.includes("settings") ? null : (
                <>
                  <ListGroup>
                    {localResults.settingsSections.map((section) => (
                      <ListRow
                        key={section.path}
                        icon={section.icon}
                        title={t(`settings.sections.${section.key}.title`)}
                        subtitle={t(`settings.sections.${section.key}.description`)}
                        onPress={() => router.push(section.path)}
                      />
                    ))}
                  </ListGroup>
                </>
              )}
            </View>
          ) : null}

          {!hasAnyResult && !isSearchingCards && !isSearchingCatalog && !isWaitingForDebounce && !cardsFailed ? (
            <EmptyState icon="search" title={t("search.emptyTitle")} description={t("search.emptyDescription")} />
          ) : null}
        </>
      )}
    </Screen>
  );
}
