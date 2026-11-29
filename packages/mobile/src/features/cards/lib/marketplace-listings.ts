import { cardMarketplaceListings, type CardMarketplaceListings } from "@magic-vault/shared";
import { NO_LISTED_MARKETPLACES } from "@/lib/constants/collections";

const namesByMarketplaceKeys = new Map<string, readonly string[]>();

export function listedMarketplaceNames(listings: CardMarketplaceListings | null | undefined): readonly string[] {
  const listed = cardMarketplaceListings(listings);
  if (listed.length === 0) return NO_LISTED_MARKETPLACES;
  const cacheKey = listed.map(({ marketplace }) => marketplace.key).join(",");
  const cached = namesByMarketplaceKeys.get(cacheKey);
  if (cached) return cached;
  const names = listed.map(({ marketplace }) => marketplace.name);
  namesByMarketplaceKeys.set(cacheKey, names);
  return names;
}
