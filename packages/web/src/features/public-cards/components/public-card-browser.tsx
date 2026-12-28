import { CardRightsNotice } from "@/components/card-rights-notice";
import { PublicPageBrand } from "@/features/public-cards/components/public-page-brand";
import { PublicCardNoResults } from "@/features/public-cards/components/public-card-no-results";
import { PublicCardResultsToolbar } from "@/features/public-cards/components/public-card-results-toolbar";
import { usePublicCardAppliedFilters } from "@/features/public-cards/lib/use-public-card-applied-filters";
import { ViewTabs } from "@/components/view-tabs";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import {
  publicLookingForOverviewQueryOptions,
  publicLookingForQueryOptions,
} from "@/features/looking-for-list/api/looking-for-list";
import { PublicLookingForBoard } from "@/features/looking-for-list/components/public-looking-for-board";
import { PublicLookingForPanel } from "@/features/looking-for-list/components/public-looking-for-panel";
import {
  NO_LOOKING_FOR_SOURCE,
  PUBLIC_BROWSE_LOOKING_FOR_VIEW_PARAM_VALUE,
  PUBLIC_BROWSE_VIEW_PARAM,
} from "@/lib/constants/looking-for-list";
import type { PublicBrowseView } from "@/lib/interfaces/looking-for-list";
import { DeferredSearchInput } from "@/components/deferred-search-input";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import {
  publicCardsFacetsQueryOptions,
  publicCardsNarrowedFacetsQueryOptions,
  publicCardsPageQueryOptions,
} from "@/features/public-cards/api/public-cards";
import { CardReservationsHeaderButton } from "@/features/card-reservations/components/card-reservations-header-button";
import { CardReservationsProvider } from "@/features/card-reservations/components/card-reservations-provider";
import { ReservationComposerPage } from "@/features/card-reservations/components/reservation-composer-page";
import { ReservationReviewBar } from "@/features/card-reservations/components/reservation-review-bar";
import {
  PUBLIC_RESERVATION_COMPOSER_PARAM,
  PUBLIC_RESERVATION_COMPOSER_PARAM_VALUE,
} from "@/lib/constants/card-reservations";
import { TradeOfferHeaderButton } from "@/features/trade-offers/components/trade-offer-header-button";
import { PublicAccountHeaderButton } from "@/features/public-cards/components/public-account-header-button";
import { TradeOfferPage } from "@/features/trade-offers/components/trade-offer-page";
import { TradeOfferReviewBar } from "@/features/trade-offers/components/trade-offer-review-bar";
import { TradeOfferProvider } from "@/features/trade-offers/components/trade-offer-provider";
import { PoweredByMault } from "@/features/public-cards/components/powered-by-mault";
import { PublicCardDetailOverlay } from "@/features/public-cards/components/public-card-detail-overlay";
import { PublicCardGameSwitcher } from "@/features/public-cards/components/public-card-game-switcher";
import { PublicCardFilterPanel } from "@/features/public-cards/components/public-card-filter-panel";
import { PublicCardResults } from "@/features/public-cards/components/public-card-results";
import {
  facetsFollowingSearch,
  hasPublicCardFilters,
  parsePriceInput,
} from "@/features/public-cards/lib/public-card-filters";
import { useDebouncedSearchParamText } from "@/hooks/use-debounced-search-param-text";
import { CARD_LIST_SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import {
  clearPublicCardPriceSearchParams,
  readPageNumberSearchParam,
  readPublicCardFiltersFromSearchParams,
  readPublicCardSortFromSearchParams,
  searchParamsSubsetKey,
  writePageNumberSearchParam,
  writePublicCardFiltersToSearchParams,
  writeTextSearchParam,
} from "@/lib/card-search-params";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import {
  PUBLIC_CARD_GAME_PARAM,
  PUBLIC_CARD_MAX_PRICE_PARAM,
  PUBLIC_CARD_MIN_PRICE_PARAM,
  PUBLIC_CARD_PAGE_PARAM,
  PUBLIC_CARD_PARAM,
  PUBLIC_CARD_PARAM_NAMES_CLEARED_ON_TEXT_CHANGE,
  PUBLIC_CARD_SEARCH_QUERY_PARAM,
  PUBLIC_CARD_SORT_PARAM,
  PUBLIC_CARD_VIEW_STATE_PARAM_NAMES,
  PUBLIC_CATALOG_MODE_PARAM,
  PUBLIC_CATALOG_RESERVE_MODE,
  PUBLIC_CATALOG_TRADE_MODE,
  PUBLIC_TRADE_OFFER_PARAM,
  PUBLIC_TRADE_OFFER_PARAM_VALUE,
  PUBLIC_PAGE_FOOTER_CLASS,
  PUBLIC_PAGE_HEADER_CLASS,
  PUBLIC_PAGE_PANEL_CLASS,
  PUBLIC_PAGE_SHELL_CLASS,
  PUBLIC_PAGE_SIDEBAR_CLASS,
} from "@/lib/constants/public-cards";
import { applyPrimaryColorName } from "@/lib/primary-color";
import { cn } from "@/lib/utils";
import type { PublicCardBrowserProps, PublicCatalogMode } from "@/lib/interfaces/public-cards";
import {
  DEFAULT_PUBLIC_CARD_SORT,
  EMPTY_PUBLIC_CARD_FILTERS,
  PRICE_SOURCE_FIELDS,
  PUBLIC_CARDS_PAGE_SIZE,
  PUBLIC_CARD_PRICE_SORTS,
  PUBLIC_CARDS_SEARCH_MAX_LENGTH,
  PUBLIC_CARD_SORTS,
  type PublicCardFilters,
  toConditionScale,
  type PublicCardSort,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { RarityGameKeyContext } from "@/lib/rarity-game-key-context";
import { ConditionScaleProvider } from "@/hooks/use-condition-scale";

export function PublicCardBrowser(props: PublicCardBrowserProps) {
  const conditionScale = toConditionScale(props.info.conditionScale);
  const { source } = props;
  const scaledSource = useMemo(
    () =>
      conditionScale === "cardmarket"
        ? { ...source, linkParams: { ...source.linkParams, conditionScale } }
        : source,
    [conditionScale, source],
  );
  return (
    <ConditionScaleProvider value={conditionScale}>
      <PublicCardBrowserContent {...props} source={scaledSource} />
    </ConditionScaleProvider>
  );
}

function PublicCardBrowserContent({
  source,
  title,
  info,
  resultsNote,
  resultsTop,
  sidebarBottom,
  lookingForSource,
  tradeOfferLink,
  reservationHoldDays = null,
  reservationsRequireAccount = false,
  reservationsAreKiosk = false,
  reservationPolicy,
}: PublicCardBrowserProps) {
  const { t } = useTranslation("cards");
  const isMobile = useIsMobile();
  const resultsRef = useRef<HTMLDivElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    text: search,
    setText: setSearch,
    debouncedText: debouncedSearchText,
  } = useDebouncedSearchParamText(PUBLIC_CARD_SEARCH_QUERY_PARAM, {
    paramNamesClearedOnChange: PUBLIC_CARD_PARAM_NAMES_CLEARED_ON_TEXT_CHANGE,
    debounceMs: 0,
  });
  const {
    text: minPriceInput,
    setText: setMinPriceInput,
    debouncedText: debouncedMinPriceInput,
  } = useDebouncedSearchParamText(PUBLIC_CARD_MIN_PRICE_PARAM, {
    paramNamesClearedOnChange: PUBLIC_CARD_PARAM_NAMES_CLEARED_ON_TEXT_CHANGE,
  });
  const {
    text: maxPriceInput,
    setText: setMaxPriceInput,
    debouncedText: debouncedMaxPriceInput,
  } = useDebouncedSearchParamText(PUBLIC_CARD_MAX_PRICE_PARAM, {
    paramNamesClearedOnChange: PUBLIC_CARD_PARAM_NAMES_CLEARED_ON_TEXT_CHANGE,
  });
  const sorts = PUBLIC_CARD_SORTS.filter(
    (option) =>
      info.showsPrices ||
      !(PUBLIC_CARD_PRICE_SORTS as readonly string[]).includes(option),
  );
  const sortInUrl = readPublicCardSortFromSearchParams(searchParams);
  const sort = sorts.includes(sortInUrl) ? sortInUrl : DEFAULT_PUBLIC_CARD_SORT;
  const gameKeyInUrl = searchParams.get(PUBLIC_CARD_GAME_PARAM);
  const shownGame = info.games.find((game) => game.key === gameKeyInUrl) ?? info.games[0];
  const shownGameKey = shownGame?.key ?? null;
  const viewStateKey = searchParamsSubsetKey(
    searchParams,
    PUBLIC_CARD_VIEW_STATE_PARAM_NAMES,
  );
  const filters = useMemo(
    () => readPublicCardFiltersFromSearchParams(new URLSearchParams(viewStateKey)),
    [viewStateKey],
  );
  const requestedPage = readPageNumberSearchParam(
    searchParams,
    PUBLIC_CARD_PAGE_PARAM,
  );
  const [showsFilterDrawer, setShowsFilterDrawer] = useState(false);
  const debouncedSearch = debouncedSearchText.trim();
  useEffect(() => {
    applyPrimaryColorName(info.primaryColor);
    return () => applyPrimaryColorName(null);
  }, [info.primaryColor]);
  const debouncedMinPrice = parsePriceInput(debouncedMinPriceInput);
  const debouncedMaxPrice = parsePriceInput(debouncedMaxPriceInput);
  const appliedFilters = useMemo<PublicCardFilters>(
    () => ({ ...filters, minPrice: debouncedMinPrice, maxPrice: debouncedMaxPrice }),
    [filters, debouncedMinPrice, debouncedMaxPrice],
  );
  const facets = useQuery(publicCardsFacetsQueryOptions(source, shownGameKey));
  const helpsFindCards = info.helpsFindCards === true;
  const isNarrowed = !!debouncedSearch || hasPublicCardFilters(appliedFilters);
  const narrowedFacets = useQuery({
    ...publicCardsNarrowedFacetsQueryOptions(source, shownGameKey, debouncedSearch, appliedFilters),
    enabled: helpsFindCards && isNarrowed,
  });
  const shownFacets =
    facets.data && isNarrowed && narrowedFacets.data
      ? facetsFollowingSearch(facets.data, narrowedFacets.data, appliedFilters)
      : facets.data;
  const cards = useQuery(
    publicCardsPageQueryOptions(source, {
      page: requestedPage,
      pageSize: PUBLIC_CARDS_PAGE_SIZE,
      sort,
      search: debouncedSearch,
      gameKey: shownGameKey,
      filters: appliedFilters,
    }),
  );
  const openScanId = searchParams.get(PUBLIC_CARD_PARAM);
  const takesReservations = reservationHoldDays !== null;
  const offersCatalogModes = !!tradeOfferLink && takesReservations;
  const catalogMode: PublicCatalogMode =
    !offersCatalogModes || searchParams.get(PUBLIC_CATALOG_MODE_PARAM) === PUBLIC_CATALOG_TRADE_MODE
      ? PUBLIC_CATALOG_TRADE_MODE
      : PUBLIC_CATALOG_RESERVE_MODE;
  const activeTradeOfferLink = catalogMode === PUBLIC_CATALOG_TRADE_MODE ? tradeOfferLink : undefined;
  const [hasOpenedTradeMode, setHasOpenedTradeMode] = useState(!!activeTradeOfferLink);
  if (activeTradeOfferLink && !hasOpenedTradeMode) setHasOpenedTradeMode(true);
  const showsTradeOffer =
    !!activeTradeOfferLink &&
    searchParams.get(PUBLIC_TRADE_OFFER_PARAM) === PUBLIC_TRADE_OFFER_PARAM_VALUE;
  const showsReservationComposer =
    takesReservations &&
    searchParams.get(PUBLIC_RESERVATION_COMPOSER_PARAM) === PUBLIC_RESERVATION_COMPOSER_PARAM_VALUE;
  const showsComposer = showsTradeOffer || showsReservationComposer;
  const listScrollTop = useRef(0);
  const restoresListScroll = useRef(false);

  const openTradeOffer = useCallback(() => {
    listScrollTop.current = resultsRef.current?.scrollTop ?? 0;
    restoresListScroll.current = true;
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set(PUBLIC_TRADE_OFFER_PARAM, PUBLIC_TRADE_OFFER_PARAM_VALUE);
      next.delete(PUBLIC_CARD_PARAM);
      return next;
    });
  }, [setSearchParams]);
  const closeTradeOffer = () =>
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete(PUBLIC_TRADE_OFFER_PARAM);
      return next;
    });

  const openReservationComposer = useCallback(() => {
    listScrollTop.current = resultsRef.current?.scrollTop ?? 0;
    restoresListScroll.current = true;
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set(PUBLIC_RESERVATION_COMPOSER_PARAM, PUBLIC_RESERVATION_COMPOSER_PARAM_VALUE);
      next.delete(PUBLIC_CARD_PARAM);
      return next;
    });
  }, [setSearchParams]);
  const closeReservationComposer = () =>
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete(PUBLIC_RESERVATION_COMPOSER_PARAM);
      return next;
    });

  const changeCatalogMode = (mode: PublicCatalogMode) =>
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (mode === PUBLIC_CATALOG_TRADE_MODE) {
          next.set(PUBLIC_CATALOG_MODE_PARAM, PUBLIC_CATALOG_TRADE_MODE);
        } else {
          next.delete(PUBLIC_CATALOG_MODE_PARAM);
        }
        next.delete(PUBLIC_TRADE_OFFER_PARAM);
        next.delete(PUBLIC_RESERVATION_COMPOSER_PARAM);
        return next;
      },
      { replace: true },
    );

  const openCard = (scanId: string) =>
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.set(PUBLIC_CARD_PARAM, scanId);
        return next;
      },
      { replace: openScanId !== null },
    );
  const closeCard = () =>
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete(PUBLIC_CARD_PARAM);
      return next;
    });

  const lookingForOverview = useQuery({
    ...publicLookingForOverviewQueryOptions(lookingForSource ?? NO_LOOKING_FOR_SOURCE),
    enabled: !!lookingForSource,
  });
  const { data: lookingForCards = [] } = useQuery({
    ...publicLookingForQueryOptions(lookingForSource ?? NO_LOOKING_FOR_SOURCE),
    enabled:
      !!lookingForSource &&
      (lookingForOverview.isError || lookingForOverview.data?.usesFullList === false),
  });
  const fullLookingForList = lookingForOverview.data?.usesFullList ? lookingForOverview.data : null;
  const hasLookingForList = fullLookingForList
    ? fullLookingForList.mostWanted.length > 0 || fullLookingForList.games.length > 0
    : lookingForCards.length > 0;
  const browseView: PublicBrowseView =
    hasLookingForList &&
    searchParams.get(PUBLIC_BROWSE_VIEW_PARAM) === PUBLIC_BROWSE_LOOKING_FOR_VIEW_PARAM_VALUE
      ? "lookingFor"
      : "cards";
  const changeBrowseView = (view: PublicBrowseView) =>
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (view === "lookingFor") {
          next.set(PUBLIC_BROWSE_VIEW_PARAM, PUBLIC_BROWSE_LOOKING_FOR_VIEW_PARAM_VALUE);
        } else {
          next.delete(PUBLIC_BROWSE_VIEW_PARAM);
        }
        return next;
      },
      { replace: true },
    );

  const openLookingFor = () =>
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete(PUBLIC_TRADE_OFFER_PARAM);
      next.set(PUBLIC_BROWSE_VIEW_PARAM, PUBLIC_BROWSE_LOOKING_FOR_VIEW_PARAM_VALUE);
      return next;
    });

  const leaveComposerForResults = () =>
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete(PUBLIC_CARD_PARAM);
      next.delete(PUBLIC_TRADE_OFFER_PARAM);
      next.delete(PUBLIC_RESERVATION_COMPOSER_PARAM);
      return next;
    });

  useLayoutEffect(() => {
    if (showsComposer || !restoresListScroll.current) return;
    restoresListScroll.current = false;
    resultsRef.current?.scrollTo({ top: listScrollTop.current });
  }, [showsComposer]);

  const changeResultsViewState = (
    writeViewState: (nextSearchParams: URLSearchParams) => void,
  ) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        writeViewState(next);
        next.delete(PUBLIC_CARD_PAGE_PARAM);
        next.delete(PUBLIC_CARD_PARAM);
        next.delete(PUBLIC_TRADE_OFFER_PARAM);
        next.delete(PUBLIC_RESERVATION_COMPOSER_PARAM);
        return next;
      },
      { replace: true },
    );
  };
  const changeFilters = (nextFilters: PublicCardFilters) =>
    changeResultsViewState((nextSearchParams) =>
      writePublicCardFiltersToSearchParams(nextSearchParams, nextFilters),
    );
  const changeGameKey = (nextGameKey: string) =>
    changeResultsViewState((nextSearchParams) => {
      nextSearchParams.set(PUBLIC_CARD_GAME_PARAM, nextGameKey);
      nextSearchParams.delete(PUBLIC_BROWSE_VIEW_PARAM);
      writePublicCardFiltersToSearchParams(nextSearchParams, {
        ...EMPTY_PUBLIC_CARD_FILTERS,
        finish: filters.finish,
      });
    });
  const changeSort = (nextSort: PublicCardSort) =>
    changeResultsViewState((nextSearchParams) =>
      writeTextSearchParam(
        nextSearchParams,
        PUBLIC_CARD_SORT_PARAM,
        nextSort,
        DEFAULT_PUBLIC_CARD_SORT,
      ),
    );
  const clearFilters = () => {
    setMinPriceInput("");
    setMaxPriceInput("");
    changeResultsViewState((nextSearchParams) => {
      writePublicCardFiltersToSearchParams(
        nextSearchParams,
        EMPTY_PUBLIC_CARD_FILTERS,
      );
      clearPublicCardPriceSearchParams(nextSearchParams);
    });
  };
  const clearPrice = () => {
    setMinPriceInput("");
    setMaxPriceInput("");
    changeResultsViewState(clearPublicCardPriceSearchParams);
  };
  const appliedFilterList = usePublicCardAppliedFilters({
    filters: appliedFilters,
    facets: facets.data,
    gameKey: shownGameKey,
    onFiltersChange: changeFilters,
    onClearPrice: clearPrice,
  });
  const showAllCopies = (cardName: string) => {
    clearFilters();
    setSearch(cardName.slice(0, PUBLIC_CARDS_SEARCH_MAX_LENGTH));
    resultsRef.current?.scrollTo({ top: 0 });
  };
  const changePage = (nextPage: number) =>
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      writePageNumberSearchParam(next, PUBLIC_CARD_PAGE_PARAM, nextPage);
      return next;
    }, { replace: true });
  const filterPanel = (
    <PublicCardFilterPanel
      info={info}
      facets={shownFacets}
      isLoading={facets.isPending}
      gameKey={shownGameKey}
      isHeadingHidden={isMobile}
      activeFilterCount={appliedFilterList.length}
      filters={filters}
      onFiltersChange={changeFilters}
      minPriceInput={minPriceInput}
      maxPriceInput={maxPriceInput}
      onMinPriceInputChange={setMinPriceInput}
      onMaxPriceInputChange={setMaxPriceInput}
      onClear={clearFilters}
    />
  );

  const gameSwitcher = info.games.length > 1 && shownGameKey && (
    <PublicCardGameSwitcher
      games={info.games}
      selectedGameKey={shownGameKey}
      onChange={changeGameKey}
    />
  );
  const joinsGameSwitcher = !isMobile && !!gameSwitcher;
  const viewBar = (offersCatalogModes || hasLookingForList) && (
    <div className="flex shrink-0 items-end gap-3 border-b px-4 md:min-h-10 md:px-3">
      {hasLookingForList && (
        <ViewTabs<PublicBrowseView>
          className="border-b-0"
          label={t("lookingFor.tabsLabel")}
          items={[
            { key: "cards", label: t("lookingFor.cardsTab") },
            { key: "lookingFor", label: t("lookingFor.heading") },
          ]}
          value={browseView}
          onChange={changeBrowseView}
        />
      )}
      {offersCatalogModes && (
        <div className={cn("py-1.5", hasLookingForList && "ml-auto")}>
          <ResponsiveSegmented<PublicCatalogMode>
            label={t("publicBrowse.catalogModeLabel")}
            items={[
              { key: PUBLIC_CATALOG_RESERVE_MODE, label: t("publicBrowse.catalogModeReserve") },
              { key: PUBLIC_CATALOG_TRADE_MODE, label: t("publicBrowse.catalogModeTrade") },
            ]}
            value={catalogMode}
            onChange={changeCatalogMode}
          />
        </div>
      )}
    </div>
  );
  const pageEnd = (
    <div className="mt-8 flex flex-col gap-3 pb-2">
      <CardRightsNotice />
      <PoweredByMault className="self-center md:hidden" />
    </div>
  );

  const page = (
    <main id={MAIN_CONTENT_ID} tabIndex={-1} className={PUBLIC_PAGE_SHELL_CLASS}>
      <header className={PUBLIC_PAGE_HEADER_CLASS}>
        <div className="flex min-w-0 items-center gap-1.5">
          <PublicPageBrand
            title={title}
            shopLogos={info.shopLogos}
            shopPhotoUrl={info.shopPhotoUrl}
            cardCount={info.cardCount}
            profileUrl={info.profileUrl}
          />
          {isMobile && (
            <>
              <TradeOfferHeaderButton isIconOnly />
              <CardReservationsHeaderButton isIconOnly />
              <ThemeToggle variant="outline" size="icon" />
              <PublicAccountHeaderButton isIconOnly />
            </>
          )}
        </div>
        <ButtonGroup
          aria-label={t("publicBrowse.searchPlaceholder")}
          className={cn("w-full min-w-0", isMobile && showsComposer && "hidden")}
        >
          {joinsGameSwitcher && gameSwitcher}
          <DeferredSearchInput
            value={search}
            onValueChange={setSearch}
            onDraftChange={() => {
              if (showsComposer) leaveComposerForResults();
              if (browseView === "lookingFor") changeBrowseView("cards");
            }}
            placeholder={t("publicBrowse.searchPlaceholder")}
            maxLength={PUBLIC_CARDS_SEARCH_MAX_LENGTH}
            delayMs={CARD_LIST_SEARCH_DEBOUNCE_MS}
            isLoading={cards.isPlaceholderData}
            variant="responsive"
            className={cn(
              joinsGameSwitcher && "focus-within:z-10 [&_input]:rounded-l-none [&_input]:border-l-0",
            )}
          />
        </ButtonGroup>
        {!isMobile && (
          <div className="flex items-center justify-end gap-1.5">
            <TradeOfferHeaderButton />
            <CardReservationsHeaderButton />
            <ThemeToggle variant="outline" size="icon" />
            <PublicAccountHeaderButton />
          </div>
        )}
      </header>
      <div className={PUBLIC_PAGE_PANEL_CLASS}>
        <div className={cn("flex min-h-0 flex-1 flex-col", showsComposer && "hidden")}>
          {!isMobile && viewBar}
          <div className="flex min-h-0 flex-1">
            {browseView === "cards" && !isMobile && (
              <aside className={PUBLIC_PAGE_SIDEBAR_CLASS}>
                {filterPanel}
                {sidebarBottom}
              </aside>
            )}
            <div ref={resultsRef} className="min-w-0 flex-1 overflow-y-auto px-4 md:px-3">
              {isMobile && viewBar && <div className="-mx-4">{viewBar}</div>}
              {browseView === "lookingFor" && lookingForSource ? (
                <div className="py-4 md:py-3">
                  {fullLookingForList ? (
                    <PublicLookingForBoard source={lookingForSource} overview={fullLookingForList} />
                  ) : (
                    <PublicLookingForPanel cards={lookingForCards} />
                  )}
                </div>
              ) : (
                <>
                  {resultsTop && <div className="pt-3 md:pt-2">{resultsTop}</div>}
                  <PublicCardResultsToolbar
                    total={cards.data?.total}
                    appliedFilters={appliedFilterList}
                    onClearFilters={clearFilters}
                    onOpenFilters={() => setShowsFilterDrawer(true)}
                    sort={sort}
                    sorts={sorts}
                    onSortChange={changeSort}
                    gameSwitcher={isMobile && gameSwitcher}
                  />
                  {resultsNote && (
                    <p className="pb-2 text-xs text-foreground/70">{resultsNote}</p>
                  )}
                  <div
                    aria-busy={cards.isPlaceholderData}
                    className={cn(
                      "transition-opacity duration-150 motion-reduce:transition-none",
                      cards.isPlaceholderData && "opacity-60",
                    )}
                  >
                    <PublicCardResults
                      info={info}
                      page={cards.data}
                      isPending={cards.isPending}
                      isError={cards.isError}
                      onRetry={() => void cards.refetch()}
                      onPageChange={(next) => {
                        changePage(next);
                        resultsRef.current?.scrollTo({ top: 0 });
                      }}
                      onOpenCard={openCard}
                      noResults={
                        <PublicCardNoResults
                          source={source}
                          search={debouncedSearch}
                          games={info.games}
                          shownGameKey={shownGameKey}
                          suggestsOtherGames={helpsFindCards}
                          activeFilterCount={appliedFilterList.length}
                          onClearFilters={clearFilters}
                          onClearSearch={() => setSearch("")}
                          onChangeGame={changeGameKey}
                        />
                      }
                    />
                  </div>
                </>
              )}
              {pageEnd}
            </div>
          </div>
        </div>
        {tradeOfferLink && hasOpenedTradeMode && (
          <div className={cn("min-h-0 flex-1 overflow-y-auto", !showsTradeOffer && "hidden")}>
            <TradeOfferPage
              link={tradeOfferLink}
              sourceName={title}
              defaultGameKey={shownGameKey}
              cashCurrency={PRICE_SOURCE_FIELDS[info.priceSource].currency}
              priceSource={info.priceSource}
              showsPrices={info.showsPrices}
              isVisible={showsTradeOffer}
              onBack={closeTradeOffer}
              onOpenLookingFor={openLookingFor}
              pageEnd={pageEnd}
            />
          </div>
        )}
        {takesReservations && (
          <div className={cn("min-h-0 flex-1 overflow-y-auto", !showsReservationComposer && "hidden")}>
            <ReservationComposerPage
              source={source}
              sourceName={title}
              showsPrices={info.showsPrices}
              policy={reservationPolicy}
              isVisible={showsReservationComposer}
              onBack={closeReservationComposer}
              onOpenCard={openCard}
              pageEnd={pageEnd}
            />
          </div>
        )}
      </div>
      {isMobile && activeTradeOfferLink && !showsComposer && (
        <TradeOfferReviewBar showsPrices={info.showsPrices} />
      )}
      {isMobile && takesReservations && !activeTradeOfferLink && !showsComposer && (
        <ReservationReviewBar showsPrices={info.showsPrices} />
      )}
      <PublicCardDetailOverlay
        source={source}
        scanId={openScanId}
        cards={cards.data?.cards ?? []}
        games={info.games}
        onOpenCard={openCard}
        onClose={closeCard}
        copies={
          helpsFindCards ? { showsPrices: info.showsPrices, onShowAll: showAllCopies } : undefined
        }
      />
      <DynamicDialog
        open={showsFilterDrawer}
        onOpenChange={setShowsFilterDrawer}
        title={t("publicBrowse.filtersHeading")}
        footer={
          <Button className="w-full" onClick={() => setShowsFilterDrawer(false)}>
            {t("publicBrowse.showResults", { count: cards.data?.total ?? 0 })}
          </Button>
        }
      >
        {filterPanel}
        {sidebarBottom}
      </DynamicDialog>
      <footer className={PUBLIC_PAGE_FOOTER_CLASS}>
        <PoweredByMault />
      </footer>
    </main>
  );

  const pageWithRarityGame = (
    <RarityGameKeyContext value={shownGameKey}>{page}</RarityGameKeyContext>
  );

  const pageWithReservations =
    reservationHoldDays === null ? (
      pageWithRarityGame
    ) : (
      <CardReservationsProvider
        source={source}
        holdDays={reservationHoldDays}
        requiresAccount={reservationsRequireAccount}
        isKiosk={reservationsAreKiosk}
        onOpenComposer={openReservationComposer}
      >
        {pageWithRarityGame}
      </CardReservationsProvider>
    );

  return tradeOfferLink ? (
    <TradeOfferProvider
      isActive={!!activeTradeOfferLink}
      draftLinkToken={tradeOfferLink.draftKey}
      onOpenComposer={openTradeOffer}
    >
      {pageWithReservations}
    </TradeOfferProvider>
  ) : (
    pageWithReservations
  );
}
