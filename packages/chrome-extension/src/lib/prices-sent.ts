import type {
  TcgplayerPricesSentGroup,
  TcgplayerSyncMode,
  TcgplayerSyncPlan,
} from "../../../shared/src/interfaces/tcgplayer-listings.interface";
import { tcgplayerPricesSent } from "../../../shared/src/tcgplayer-listings";
import type { HandListing } from "./interfaces";

export function pricesSentForHandListingItems(
  plan: TcgplayerSyncPlan,
  mode: TcgplayerSyncMode,
): (TcgplayerPricesSentGroup | null)[] {
  return plan.rows
    .filter((listing) => listing.sku_id != null && listing.price != null)
    .map((listing) => tcgplayerPricesSent({ ...plan, rows: [listing] }, mode)[0] ?? null);
}

export function pricesSentForHandListingItem(
  handListing: HandListing,
  itemIndex: number,
): TcgplayerPricesSentGroup[] {
  const group = handListing.pricesSent?.[itemIndex];
  return group ? [group] : [];
}

export function batchPricesSent(
  groups: TcgplayerPricesSentGroup[],
  maxGroupsPerRequest: number,
): TcgplayerPricesSentGroup[][] {
  const batches: TcgplayerPricesSentGroup[][] = [];
  for (let start = 0; start < groups.length; start += maxGroupsPerRequest) {
    batches.push(groups.slice(start, start + maxGroupsPerRequest));
  }
  return batches;
}
