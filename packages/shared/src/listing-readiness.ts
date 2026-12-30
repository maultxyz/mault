import type { BusinessOverviewListingCollection } from "./interfaces/business.interface";

export function collectionsWithUnmarkedCards(
  collections: readonly BusinessOverviewListingCollection[],
): BusinessOverviewListingCollection[] {
  return collections
    .filter((collection) => collection.notReadyCardCount > 0)
    .sort((a, b) => b.notReadyCardCount - a.notReadyCardCount || a.name.localeCompare(b.name));
}
