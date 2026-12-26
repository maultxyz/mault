import { CardRightsNotice } from "@/components/card-rights-notice";
import { CountDot } from "@/components/count-dot";
import { BrandIcon } from "@/components/brand-icon";
import { ShopPhoto } from "@/features/public-cards/components/shop-photo";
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
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import {
  publicCardsFacetsQueryOptions,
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
import { PublicCardDetailView } from "@/features/public-cards/components/public-card-detail";
import { PublicCardGameSwitcher } from "@/features/public-cards/components/public-card-game-switcher";
import { PublicCardFilterPanel } from "@/features/public-cards/components/public-card-filter-panel";
import { PublicCardResults } from "@/features/public-cards/components/public-card-results";
import {
  countActivePublicCardFilters,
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
} from "@/lib/constants/public-cards";
import { applyPrimaryColorName } from "@/lib/primary-color";
import { cn } from "@/lib/utils";
import type { PublicCardBrowserProps, PublicCatalogMode } from "@/lib/interfaces/public-cards";
import {
  BRAND_ICON_TIGHT_ASPECT_RATIO,
  BRAND_ICON_TIGHT_VIEW_BOX,
  DEFAULT_PUBLIC_CARD_SORT,
  EMPTY_PUBLIC_CARD_FILTERS,
  PRICE_SOURCE_FIELDS,
  PUBLIC_CARDS_PAGE_SIZE,
  PUBLIC_CARD_PRICE_SORTS,
  PUBLIC_CARDS_SEARCH_MAX_LENGTH,
  PUBLIC_CARD_SORTS,
  type PublicCardFilters,
  type PublicCardSort,
} from "@magic-vault/shared";
import { IconAdjustmentsHorizontal } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { RarityGameKeyContext } from "@/lib/rarity-game-key-context";

export function PublicCardBrowser({
  source,
  title,
  info,
  resultsNote,
  sidebarTop,
  lookingForSource,
  tradeOfferLink,
  reservationHoldDays = null,
  reservationsRequireAccount = false,
  reservationsAreKiosk = false,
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
  const activeFilterCount = countActivePublicCardFilters(appliedFilters);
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
  const lastOpenedScanId = useRef<string | null>(null);
  const restoresListScroll = useRef(false);

  const openTradeOffer = useCallback(() => {
    if (!searchParams.get(PUBLIC_CARD_PARAM)) {
      listScrollTop.current = resultsRef.current?.scrollTop ?? 0;
      restoresListScroll.current = true;
    }
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set(PUBLIC_TRADE_OFFER_PARAM, PUBLIC_TRADE_OFFER_PARAM_VALUE);
      next.delete(PUBLIC_CARD_PARAM);
      return next;
    });
  }, [searchParams, setSearchParams]);
  const closeTradeOffer = () =>
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete(PUBLIC_TRADE_OFFER_PARAM);
      return next;
    });

  const openReservationComposer = useCallback(() => {
    if (!searchParams.get(PUBLIC_CARD_PARAM)) {
      listScrollTop.current = resultsRef.current?.scrollTop ?? 0;
      restoresListScroll.current = true;
    }
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set(PUBLIC_RESERVATION_COMPOSER_PARAM, PUBLIC_RESERVATION_COMPOSER_PARAM_VALUE);
      next.delete(PUBLIC_CARD_PARAM);
      return next;
    });
  }, [searchParams, setSearchParams]);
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

  const openCard = (scanId: string) => {
    if (!showsComposer) listScrollTop.current = resultsRef.current?.scrollTop ?? 0;
    lastOpenedScanId.current = scanId;
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set(PUBLIC_CARD_PARAM, scanId);
      next.delete(PUBLIC_RESERVATION_COMPOSER_PARAM);
      return next;
    });
  };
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

  const leaveCardForResults = () => {
    lastOpenedScanId.current = null;
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete(PUBLIC_CARD_PARAM);
      next.delete(PUBLIC_TRADE_OFFER_PARAM);
      next.delete(PUBLIC_RESERVATION_COMPOSER_PARAM);
      return next;
    });
  };

  useLayoutEffect(() => {
    if (openScanId || showsComposer || !restoresListScroll.current) return;
    restoresListScroll.current = false;
    resultsRef.current?.scrollTo({ top: listScrollTop.current });
  }, [openScanId, showsComposer]);

  useLayoutEffect(() => {
    const scanId = lastOpenedScanId.current;
    if (openScanId || !scanId) return;
    lastOpenedScanId.current = null;
    resultsRef.current?.scrollTo({ top: listScrollTop.current });
    document
      .querySelector<HTMLElement>(`[data-shop-card="${CSS.escape(scanId)}"]`)
      ?.focus();
  }, [openScanId]);

  const changeResultsViewState = (
    writeViewState: (nextSearchParams: URLSearchParams) => void,
  ) => {
    lastOpenedScanId.current = null;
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
  const changePage = (nextPage: number) =>
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      writePageNumberSearchParam(next, PUBLIC_CARD_PAGE_PARAM, nextPage);
      return next;
    }, { replace: true });
  const filterPanel = (
    <PublicCardFilterPanel
      info={info}
      facets={facets.data}
      gameKey={shownGameKey}
      sort={sort}
      sorts={sorts}
      onSortChange={changeSort}
      filters={filters}
      onFiltersChange={changeFilters}
      minPriceInput={minPriceInput}
      maxPriceInput={maxPriceInput}
      onMinPriceInputChange={setMinPriceInput}
      onMaxPriceInputChange={setMaxPriceInput}
      onClear={clearFilters}
    />
  );

  const page = (
    <main
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className="flex h-dvh flex-col bg-background outline-none"
    >
      <header className="grid shrink-0 grid-cols-1 items-center gap-3 border-b px-4 py-3 md:px-3 md:py-2 md:grid-cols-[minmax(0,1fr)_minmax(0,36rem)_minmax(0,1fr)]">
        <div className="flex min-w-0 items-center gap-3">
          <ShopPhoto
            src={info.shopPhotoUrl}
            className="h-12 w-20 shrink-0 rounded-lg object-cover md:h-14 md:w-24"
            fallback={
              <span
                aria-hidden
                className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-card text-foreground md:size-14"
              >
                <BrandIcon
                  viewBox={BRAND_ICON_TIGHT_VIEW_BOX}
                  className="h-5 shrink-0 md:h-6"
                  style={{ aspectRatio: BRAND_ICON_TIGHT_ASPECT_RATIO }}
                />
              </span>
            }
          />
          <h1 className="min-w-0 truncate font-heading text-base font-semibold md:text-sm">
            {title}
          </h1>
        </div>
        <div className="flex w-full min-w-0 flex-col gap-1.5 md:flex-row md:items-center">
          {info.games.length > 1 && shownGameKey && (
            <PublicCardGameSwitcher
              games={info.games}
              selectedGameKey={shownGameKey}
              onChange={changeGameKey}
            />
          )}
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <DeferredSearchInput
              value={search}
              onValueChange={setSearch}
              onDraftChange={() => {
                if (openScanId || showsComposer) leaveCardForResults();
                if (browseView === "lookingFor") changeBrowseView("cards");
              }}
              placeholder={t("publicBrowse.searchPlaceholder")}
              maxLength={PUBLIC_CARDS_SEARCH_MAX_LENGTH}
              delayMs={CARD_LIST_SEARCH_DEBOUNCE_MS}
              isLoading={cards.isPlaceholderData}
              variant="responsive"
            />
            {isMobile && (
              <>
                <TradeOfferHeaderButton isIconOnly />
                <CardReservationsHeaderButton isIconOnly />
                <PublicAccountHeaderButton isIconOnly />
                <Button
                  variant={activeFilterCount > 0 ? "selected" : "outline"}
                  size="icon"
                  className="relative shrink-0"
                  aria-label={
                    activeFilterCount > 0
                      ? t("publicBrowse.filtersWithCount", { count: activeFilterCount })
                      : t("publicBrowse.filtersHeading")
                  }
                  onClick={() => setShowsFilterDrawer(true)}
                >
                  <IconAdjustmentsHorizontal />
                  <CountDot count={activeFilterCount} />
                </Button>
              </>
            )}
          </div>
        </div>
        {!isMobile && (
          <div className="flex items-center gap-1.5 justify-end">
            <TradeOfferHeaderButton />
            <CardReservationsHeaderButton />
            <PublicAccountHeaderButton />
          </div>
        )}
      </header>
      <div className={cn("flex min-h-0 flex-1", (openScanId || showsComposer) && "hidden")}>
        {browseView === "cards" && (
          <aside className="hidden w-64 shrink-0 overflow-y-auto border-r bg-muted/50 p-4 md:flex md:flex-col md:gap-5 lg:w-72">
            {sidebarTop}
            {filterPanel}
          </aside>
        )}
        <div
          ref={resultsRef}
          aria-busy={cards.isPlaceholderData}
          className={cn(
            "min-w-0 flex-1 overflow-y-auto p-4 transition-opacity duration-150 motion-reduce:transition-none md:px-3 md:py-2",
            cards.isPlaceholderData && "opacity-60",
          )}
        >
          {offersCatalogModes && (
            <div className="mb-4 md:mb-2">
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
          {hasLookingForList && (
            <div className="sticky top-0 z-40 -mx-4 -mt-4 mb-4 bg-background px-4 pt-4 md:-mx-3 md:-mt-2 md:mb-2 md:px-3 md:pt-2">
              <ViewTabs<PublicBrowseView>
                label={t("lookingFor.tabsLabel")}
                items={[
                  { key: "cards", label: t("lookingFor.cardsTab") },
                  { key: "lookingFor", label: t("lookingFor.heading") },
                ]}
                value={browseView}
                onChange={changeBrowseView}
              />
            </div>
          )}
          {browseView === "lookingFor" && lookingForSource && fullLookingForList ? (
            <PublicLookingForBoard source={lookingForSource} overview={fullLookingForList} />
          ) : browseView === "lookingFor" ? (
            <PublicLookingForPanel cards={lookingForCards} />
          ) : (
            <>
              {resultsNote && (
                <p className="mb-3 text-sm text-foreground/70 md:mb-2">{resultsNote}</p>
              )}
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
              />
            </>
          )}
          <CardRightsNotice className="mt-8" />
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
          />
          <CardRightsNotice className="m-4 max-w-6xl xl:mx-auto" />
        </div>
      )}
      {takesReservations && (
        <div className={cn("min-h-0 flex-1 overflow-y-auto", !showsReservationComposer && "hidden")}>
          <ReservationComposerPage
            source={source}
            sourceName={title}
            showsPrices={info.showsPrices}
            isVisible={showsReservationComposer}
            onBack={closeReservationComposer}
            onOpenCard={openCard}
          />
          <CardRightsNotice className="m-4 max-w-6xl xl:mx-auto" />
        </div>
      )}
      {openScanId && !showsComposer && (
        <div key={openScanId} className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-6xl">
            <PublicCardDetailView
              source={source}
              scanId={openScanId}
              games={info.games}
              onClose={closeCard}
            />
            <CardRightsNotice className="m-4" />
          </div>
        </div>
      )}
      {isMobile && activeTradeOfferLink && !showsTradeOffer && <TradeOfferReviewBar />}
      {isMobile && takesReservations && !activeTradeOfferLink && !showsReservationComposer && (
        <ReservationReviewBar />
      )}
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
        {sidebarTop}
        {filterPanel}
      </DynamicDialog>
      <footer className="flex shrink-0 items-center justify-center bg-black px-4 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] dark:border-t md:justify-end md:px-3 md:py-1">
        <PoweredByMault isInverted />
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
