import type { BusinessOverviewListingCollection } from "@magic-vault/shared";
import type { ListingMarketplaceRow, ListingMarketplaceRowsInput } from "@/lib/interfaces/business";

export function sortedListingCollections(
  collections: readonly BusinessOverviewListingCollection[],
): BusinessOverviewListingCollection[] {
  return [...collections].sort(
    (a, b) =>
      b.readyCardCount - a.readyCardCount ||
      b.notReadyCardCount - a.notReadyCardCount ||
      a.name.localeCompare(b.name),
  );
}

export function listingMarketplaceRows({
  marketplaces,
  overview,
  priceUpdates,
  statuses,
}: ListingMarketplaceRowsInput): ListingMarketplaceRow[] {
  return marketplaces.map((marketplace) => {
    const listings = overview.marketplaceListings?.find((entry) => entry.marketplace === marketplace.key);
    const comparesPrices = priceUpdates?.currency === marketplace.listingCurrency;
    return {
      marketplace,
      listedCardCount: listings?.listedCardCount ?? 0,
      recentlyListedCardCount: listings?.recentlyListedCardCount ?? 0,
      readyCardCount: overview.listingReadiness?.readyCardCount ?? 0,
      priceUpdateCount: comparesPrices
        ? (priceUpdates.counts.find((count) => count.marketplace === marketplace.key)?.copyCount ?? 0)
        : null,
      status: statuses?.find((status) => status.marketplace === marketplace.key) ?? null,
    };
  });
}
