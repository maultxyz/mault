import { listedCardsPath } from "@/features/business/lib/listed-cards";
import { collectionViewPath } from "@/lib/constants/collections";
import type {
  CollectionListingRow,
  MarketplaceListingRow,
  MarketplaceListingRowsInput,
} from "@/lib/interfaces/listings";
import { writeCardFiltersToSearchParams } from "@/lib/card-search-params";
import {
  EMPTY_CARD_FILTERS,
  type BusinessOverview,
  type BusinessOverviewListingCollection,
  type CardFilters,
  type MarketplaceKey,
} from "@magic-vault/shared";

function filteredCollectionPath(collectionGuid: string, filters: Partial<CardFilters>): string {
  const searchParams = new URLSearchParams();
  writeCardFiltersToSearchParams(searchParams, { ...EMPTY_CARD_FILTERS, ...filters });
  return `${collectionViewPath(collectionGuid)}?${searchParams}`;
}

function marketplacesInUse(overview: BusinessOverview): MarketplaceKey[] {
  return (overview.marketplaceListings ?? [])
    .filter((listings) => listings.listedCardCount > 0)
    .sort((a, b) => b.listedCardCount - a.listedCardCount)
    .map((listings) => listings.marketplace);
}

export function collectionListingRows(overview: BusinessOverview): CollectionListingRow[] {
  const [mostUsedMarketplace] = marketplacesInUse(overview);
  const excludesListed: Partial<CardFilters> = mostUsedMarketplace
    ? { marketplaceListing: { marketplace: mostUsedMarketplace, state: "unlisted" } }
    : {};
  return (overview.listingReadiness?.collections ?? [])
    .map((collection) => ({
      ...collection,
      readyPath: filteredCollectionPath(collection.guid, { ...excludesListed, listingReadiness: "ready" }),
      notReadyPath: filteredCollectionPath(collection.guid, { ...excludesListed, listingReadiness: "notReady" }),
      listedPath: listedCardsPath({ collectionGuid: collection.guid }),
    }))
    .sort(
      (a, b) =>
        b.readyCardCount - a.readyCardCount ||
        b.notReadyCardCount - a.notReadyCardCount ||
        a.name.localeCompare(b.name),
    );
}

export function onlyCollectionPath(
  rows: readonly CollectionListingRow[],
  countOf: (row: BusinessOverviewListingCollection) => number,
  pathOf: (row: CollectionListingRow) => string | null,
): string | null {
  const matching = rows.filter((row) => countOf(row) > 0);
  return matching.length === 1 ? pathOf(matching[0]) : null;
}

export function marketplaceListingRows({
  marketplaces,
  overview,
  priceUpdates,
  statuses,
}: MarketplaceListingRowsInput): MarketplaceListingRow[] {
  return marketplaces.map((marketplace) => {
    const listings = overview.marketplaceListings?.find((entry) => entry.marketplace === marketplace.key);
    const comparesPrices = priceUpdates?.currency === marketplace.listingCurrency;
    return {
      marketplace,
      listedCardCount: listings?.listedCardCount ?? 0,
      recentlyListedCardCount: listings?.recentlyListedCardCount ?? 0,
      readyCardCount: overview.listingReadiness?.readyCardCount ?? 0,
      listedPath: listedCardsPath({ marketplace: marketplace.key }),
      priceUpdateCount:
        priceUpdates && comparesPrices
          ? (priceUpdates.counts.find((count) => count.marketplace === marketplace.key)?.copyCount ?? 0)
          : null,
      status: statuses?.find((status) => status.marketplace === marketplace.key) ?? null,
    };
  });
}

export function focusListingsSection(sectionId: string) {
  const heading = document.getElementById(sectionId);
  heading?.scrollIntoView({ block: "start" });
  heading?.focus({ preventScroll: true });
}
