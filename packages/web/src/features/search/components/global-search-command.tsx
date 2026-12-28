import { GLOBAL_SEARCH_SECTION_KEYS } from "@/lib/constants/search";
import { cn } from "@/lib/utils";
import { ownedCardSearchPlacementOf, savedCardFinish } from "@magic-vault/shared";
import { CardImage } from "@/components/card-image";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { Command, CommandDialog, CommandGroup, CommandInput, CommandList } from "@/components/ui/command";
import { rememberCatalogCard } from "@/features/search/api/global-search";
import { useGlobalSearchResults } from "@/features/search/api/use-global-search-results";
import { GlobalSearchGameBadges } from "@/features/search/components/global-search-game-badges";
import { GlobalSearchSectionHeading } from "@/features/search/components/global-search-section-heading";
import { GlobalSearchLoadingGroup } from "@/features/search/components/global-search-loading-group";
import { GlobalSearchLoadingRow } from "@/features/search/components/global-search-loading-row";
import { GlobalSearchResultItem } from "@/features/search/components/global-search-result-item";
import { GlobalSearchShowMoreItem } from "@/features/search/components/global-search-show-more-item";
import { SearchResultIcon } from "@/features/search/components/search-result-icon";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePriceSource } from "@/hooks/use-price-source";
import { collectionViewPath } from "@/lib/constants/collections";
import { collectionCardPath } from "@/lib/constants/scanner";
import { catalogCardPath, SEARCH_RESULT_THUMBNAIL_CLASS } from "@/lib/constants/search";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { STORAGE_CARD_SEARCH_PARAM, STORAGE_LOCATION_SEARCH_PARAM, STORAGE_PATH } from "@/lib/constants/storage";
import {
  closeGlobalSearch,
  openGlobalSearch,
  selectGlobalSearchGame,
  toggleGlobalSearchSection,
  useGlobalSearchState,
} from "@/lib/global-search-store";
import type { GlobalSearchSectionKey, OwnedCardSearchResult } from "@magic-vault/shared";
import { IconAlbum, IconArchive, IconSearch } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { PrivateLockIcon } from "@/components/private-lock-icon";

export function GlobalSearchCommand() {
  const { t } = useTranslation(["search", "settings"]);
  const headingIdPrefix = useId();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const { priceOf, format } = usePriceSource();
  const { isOpen, initialQuery, selectedGameKey: requestedGameKey, collapsedSections } = useGlobalSearchState();
  const [search, setSearch] = useState(initialQuery);
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setSearch(initialQuery);
  }
  const results = useGlobalSearchResults(search, isOpen, requestedGameKey);

  useHotkeys({
    openGlobalSearch: () => (isOpen ? closeGlobalSearch() : openGlobalSearch()),
  });

  const openPath = (path: string, beforeNavigate?: () => void) => {
    beforeNavigate?.();
    closeGlobalSearch();
    navigate(path);
  };
  const ownedCardPath = (result: OwnedCardSearchResult) => {
    if (!isMobile) return `${collectionViewPath(result.collectionGuid)}/cards/${result.scanId}`;
    if (!result.locationGuid) return collectionCardPath(result.collectionGuid, result.scanId);
    return `${STORAGE_PATH}?${new URLSearchParams({
      [STORAGE_LOCATION_SEARCH_PARAM]: result.locationGuid,
      [STORAGE_CARD_SEARCH_PARAM]: result.scanId,
    })}`;
  };
  const collectionPath = collectionViewPath;
  const sectionHeadingId = (section: GlobalSearchSectionKey) => `${headingIdPrefix}-${section}`;
  const sectionHeading = (section: GlobalSearchSectionKey) => (
    <GlobalSearchSectionHeading
      id={sectionHeadingId(section)}
      label={t(`sections.${section}`)}
      isCollapsed={collapsedSections.includes(section)}
      onToggle={() => toggleGlobalSearchSection(section)}
    />
  );

  const hasNoResults =
    !!results.query && results.resultCount === 0 && results.isSettled && !results.cardsFailed;

  return (
    <CommandDialog
      open={isOpen}
      onOpenChange={(open) => (open ? openGlobalSearch(search) : closeGlobalSearch())}
      title={t("title")}
      description={t("paletteDescription")}
      className="sm:max-w-xl"
    >
      <Command shouldFilter={false} loop label={t("title")}>
        <CommandInput autoFocus value={search} onValueChange={setSearch} placeholder={t("placeholder")} />
        {results.availableGames.length > 1 && (
          <GlobalSearchGameBadges
            label={t("gameFilterLabel")}
            allGamesLabel={t("allGames")}
            games={results.availableGames}
            selectedGameKey={results.selectedGameKey}
            onSelect={selectGlobalSearchGame}
          />
        )}
        <p role="status" className="sr-only">
          {results.query && results.isSettled ? t("resultsCount", { count: results.resultCount }) : ""}
        </p>
        {!results.query && (
          <div className="flex flex-col items-center gap-1 px-4 py-6 text-center">
            <IconSearch aria-hidden="true" className="size-5 text-foreground/70" />
            <p className="text-sm font-medium">{t("promptTitle")}</p>
            <p className="text-xs text-foreground/70">{t("promptDescription")}</p>
          </div>
        )}
        {results.query && results.cardsFailed && (
          <div className="p-1">
            <LoadErrorCallout message={t("loadFailed")} onRetry={results.retryCards} />
          </div>
        )}
        {hasNoResults && (
          <div className="flex flex-col items-center gap-1 px-4 py-6 text-center">
            <p className="text-sm font-medium">{t("emptyTitle")}</p>
            <p className="text-xs text-foreground/70">{t("emptyDescription")}</p>
          </div>
        )}
        {results.resultCount > 0 && (
          <div
            role="group"
            aria-label={t("gameFilterLabel")}
            aria-owns={GLOBAL_SEARCH_SECTION_KEYS.map(sectionHeadingId).join(" ")}
          />
        )}
        <CommandList className={cn((!results.query || hasNoResults) && "hidden")}>
          {results.query && (
            <>
              {results.isLoadingCards ? (
                <GlobalSearchLoadingGroup heading={t("sections.cards")} />
              ) : (
                results.cardResults.length > 0 && (
                  <CommandGroup>
                    {sectionHeading("cards")}
                    {!collapsedSections.includes("cards") && (
                      <>
                        {results.cardResults.map((result) => {
                          const placement = ownedCardSearchPlacementOf(result);
                          const placementText =
                            placement?.kind === "location"
                              ? placement.slot
                                ? t("locationPosition", { location: placement.locationName, position: placement.slot })
                                : placement.locationName
                              : placement?.kind === "bin"
                                ? t("inBin", { bin: placement.binNumber })
                                : null;
                          return (
                            <GlobalSearchResultItem
                              key={result.scanId}
                              value={`card-${result.scanId}`}
                              onSelect={() => openPath(ownedCardPath(result))}
                              title={result.cardName}
                              subtitle={[
                                placementText,
                                result.collectionName,
                                result.setName ?? result.setCode?.toUpperCase(),
                                result.isFoil ? t("foil") : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                              leading={
                                <span className={SEARCH_RESULT_THUMBNAIL_CLASS}>
                                  <CardImage src={result.imageUrl ?? undefined} alt="" />
                                </span>
                              }
                            />
                          );
                        })}
                        {results.loadMoreCardsFailed && (
                          <p role="alert" className="px-2.5 py-1.5 text-xs text-destructive">
                            {t("loadMoreFailed")}
                          </p>
                        )}
                        {results.hasMoreCards && (
                          <GlobalSearchShowMoreItem
                            value="show-more-cards"
                            label={results.isLoadingMoreCards ? t("loadingMore") : t("showMoreCards")}
                            isLoading={results.isLoadingMoreCards}
                            onSelect={results.loadMoreCards}
                          />
                        )}
                      </>
                    )}
                  </CommandGroup>
                )
              )}

              {results.isLoadingCatalog ? (
                <GlobalSearchLoadingGroup heading={t("sections.catalog")} />
              ) : (
                results.catalogResults.length > 0 && (
                  <CommandGroup>
                    {sectionHeading("catalog")}
                    {!collapsedSections.includes("catalog") && (
                      <>
                        {results.catalogResults.map(({ game, card, printingCount }) => {
                          const price = priceOf(card, savedCardFinish(card));
                          return (
                            <GlobalSearchResultItem
                              key={`${game.gameKey}-${card.id}`}
                              value={`catalog-${game.gameKey}-${card.id}`}
                              onSelect={() =>
                                openPath(catalogCardPath(game.gameKey, card.id, results.query), () =>
                                  rememberCatalogCard(queryClient, game.gameKey, card),
                                )
                              }
                              title={card.name}
                              subtitle={[
                                card.setName || card.set.toUpperCase(),
                                card.collectorNumber ? `#${card.collectorNumber}` : null,
                                results.showsGameName ? game.gameName : null,
                                price != null ? format(price) : null,
                                printingCount > 1 ? t("printings.count", { count: printingCount }) : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                              leading={
                                <span className={SEARCH_RESULT_THUMBNAIL_CLASS}>
                                  <CardImage src={card.image?.small} alt="" />
                                </span>
                              }
                            />
                          );
                        })}
                        {results.isLoadingOtherCatalogGames && <GlobalSearchLoadingRow label={t("loadingMore")} />}
                        {results.loadMoreCatalogCardsFailed && (
                          <p role="alert" className="px-2.5 py-1.5 text-xs text-destructive">
                            {t("loadMoreFailed")}
                          </p>
                        )}
                        {results.hasMoreCatalogCards && (
                          <GlobalSearchShowMoreItem
                            value="show-more-catalog-cards"
                            label={results.isLoadingMoreCatalogCards ? t("loadingMore") : t("showMoreCatalogCards")}
                            isLoading={results.isLoadingMoreCatalogCards}
                            onSelect={results.loadMoreCatalogCards}
                          />
                        )}
                      </>
                    )}
                  </CommandGroup>
                )
              )}

              {results.catalogFailed && (
                <div className="p-1">
                  <LoadErrorCallout message={t("catalogLoadFailed")} onRetry={results.retryCatalog} />
                </div>
              )}

              {results.matchedCollections.length > 0 && (
                <CommandGroup>
                  {sectionHeading("collections")}
                  {!collapsedSections.includes("collections") && (
                    <>
                      {results.matchedCollections.map((collection) => (
                        <GlobalSearchResultItem
                          key={collection.guid}
                          value={`collection-${collection.guid}`}
                          onSelect={() => openPath(collectionPath(collection.guid))}
                          title={collection.name}
                          titleAccessory={<PrivateLockIcon isPrivate={collection.isPrivate} />}
                          subtitle={t("cardsCount", { count: collection.cardCount })}
                          leading={<SearchResultIcon icon={IconAlbum} />}
                        />
                      ))}
                    </>
                  )}
                </CommandGroup>
              )}

              {results.locationsFailed && (
                <div className="p-1">
                  <LoadErrorCallout message={t("locationsLoadFailed")} onRetry={results.retryLocations} />
                </div>
              )}

              {results.matchedLocations.length > 0 && (
                <CommandGroup>
                  {sectionHeading("locations")}
                  {!collapsedSections.includes("locations") && (
                    <>
                      {results.matchedLocations.map((location) => (
                        <GlobalSearchResultItem
                          key={location.guid}
                          value={`location-${location.guid}`}
                          onSelect={() =>
                            openPath(
                              `${STORAGE_PATH}?${new URLSearchParams({ [STORAGE_LOCATION_SEARCH_PARAM]: location.guid })}`,
                            )
                          }
                          title={location.name}
                          titleAccessory={<PrivateLockIcon isPrivate={location.isPrivate} />}
                          subtitle={t("cardsCount", { count: location.cardCount })}
                          leading={<SearchResultIcon icon={IconArchive} />}
                        />
                      ))}
                    </>
                  )}
                </CommandGroup>
              )}

              {results.matchedSettingsSections.length > 0 && (
                <CommandGroup>
                  {sectionHeading("settings")}
                  {!collapsedSections.includes("settings") && (
                    <>
                      {results.matchedSettingsSections.map((section) => (
                        <GlobalSearchResultItem
                          key={section.path}
                          value={`settings-${section.path}`}
                          onSelect={() => openPath(SETTINGS_PATHS[section.path])}
                          title={t(`settings:${section.labelKey}`)}
                          subtitle={t(`settings:${section.introKey}`)}
                          leading={<SearchResultIcon icon={section.icon} />}
                        />
                      ))}
                    </>
                  )}
                </CommandGroup>
              )}
            </>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
