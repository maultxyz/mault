import type {
  BusinessOverviewListingReadiness,
  BusinessOverviewMarketplaceListings,
} from "@magic-vault/shared";

export interface BusinessMarketplaceOverviews {
  marketplaceListings: BusinessOverviewMarketplaceListings[];
  listingReadiness: BusinessOverviewListingReadiness;
}
