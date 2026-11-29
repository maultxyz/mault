import type { TcgplayerRecentlyListed } from "@magic-vault/shared";
import {
  LISTING_LIMIT_WINDOW_MS,
  TCGPLAYER_DAILY_QUANTITY_LIMITS_BY_SELLER_LEVEL,
  TCGPLAYER_SELLER_LEVEL_PATTERN,
} from "./constants";
import type { ListingLimitStatus } from "./interfaces";

export function sellerLevelFromPageText(pageText: string): number | null {
  const match = TCGPLAYER_SELLER_LEVEL_PATTERN.exec(pageText);
  return match ? Number(match[1]) : null;
}

export function listingLimitStatus(
  batches: TcgplayerRecentlyListed["batches"],
  sellerLevel: number | null,
  now: Date,
): ListingLimitStatus {
  const windowStart = now.getTime() - LISTING_LIMIT_WINDOW_MS;
  const recentListedAt = batches
    .map((batch) => ({ listedAt: new Date(batch.listed_at).getTime(), quantity: batch.quantity }))
    .filter((batch) => batch.listedAt > windowStart);
  const listedQuantity = recentListedAt.reduce((total, batch) => total + batch.quantity, 0);
  const limit = sellerLevel == null ? null : (TCGPLAYER_DAILY_QUANTITY_LIMITS_BY_SELLER_LEVEL[sellerLevel] ?? null);
  const oldestListedAt = Math.min(...recentListedAt.map((batch) => batch.listedAt));
  return {
    sellerLevel,
    listedQuantity,
    limit,
    remainingQuantity: limit == null ? null : Math.max(0, limit - listedQuantity),
    nextCapacityAt: Number.isFinite(oldestListedAt) ? new Date(oldestListedAt + LISTING_LIMIT_WINDOW_MS).toISOString() : null,
  };
}

export function wouldPassListingLimit(status: ListingLimitStatus, quantityToAdd: number): boolean {
  return status.remainingQuantity != null && quantityToAdd > status.remainingQuantity;
}
