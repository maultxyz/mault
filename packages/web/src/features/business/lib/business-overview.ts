import { pricingWorkspacePath } from "@/features/business/lib/pricing-workspace";
import {
  BUSINESS_PRICING_PATH,
  LISTINGS_PATH,
  priceReviewPath,
  PRICE_WARNINGS_PATH,
  PRICING_UPDATES_PATH,
  READY_PICKS_PATH,
  RESERVATIONS_PATH,
} from "@/lib/constants/business";
import { CARD_FILTER_LISTING_READINESS_PARAM } from "@/lib/constants/cards";
import { collectionViewPath, COLLECTIONS_PATH } from "@/lib/constants/collections";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import type { BusinessOverviewTaskPathOptions } from "@/lib/interfaces/business";
import type {
  BusinessOverviewListingCollection,
  BusinessOverviewTaskKey,
  ListingReadinessFilter,
} from "@magic-vault/shared";

export function listingCollectionPath(
  collection: BusinessOverviewListingCollection,
  readiness: ListingReadinessFilter,
): string {
  const params = new URLSearchParams({ [CARD_FILTER_LISTING_READINESS_PARAM]: readiness });
  return `${collectionViewPath(collection.guid)}?${params}`;
}

export function readyToListPath(
  collections: readonly BusinessOverviewListingCollection[],
  hasListingsPage: boolean,
): string {
  if (hasListingsPage) return LISTINGS_PATH;
  const withReadyCards = collections.filter((collection) => collection.readyCardCount > 0);
  return withReadyCards.length === 1
    ? listingCollectionPath(withReadyCards[0]!, "ready")
    : COLLECTIONS_PATH;
}

export function businessOverviewTaskPath(
  key: Exclude<BusinessOverviewTaskKey, "readyToList">,
  { isMobile, canReviewPricesOnPhone, hasListingsPage }: BusinessOverviewTaskPathOptions,
): string {
  const pricingReviewPath = (view: "held" | "noPrice") => {
    if (!isMobile) return pricingWorkspacePath(view);
    return canReviewPricesOnPhone ? priceReviewPath(view) : BUSINESS_PRICING_PATH;
  };
  switch (key) {
    case "readyForPickup":
    case "toPull":
      return RESERVATIONS_PATH;
    case "readyToComplete":
      return READY_PICKS_PATH;
    case "takeDown":
      return hasListingsPage ? LISTINGS_PATH : SETTINGS_PATHS.marketplaces;
    case "heldPrices":
      return pricingReviewPath("held");
    case "noPrice":
      return pricingReviewPath("noPrice");
    case "priceWarnings":
      return PRICE_WARNINGS_PATH;
    case "priceUpdates":
      return PRICING_UPDATES_PATH;
  }
}

export function formatShortDay(date: Date, locale: string, timeZone?: string): string {
  return date.toLocaleDateString(locale, { month: "short", day: "numeric", timeZone });
}
