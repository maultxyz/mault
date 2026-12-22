import { tcgplayerId } from "./card-export/tcgplayer";
import { MARKETPLACES } from "./constants/marketplaces.constant";
import { TCGPLAYER_PRODUCT_MANAGE_URL_PREFIX } from "./constants/tcgplayer-listings.constant";
import type { PlayingCard } from "./interfaces/card.interface";
import type { MarketplacePriceChange } from "./interfaces/business.interface";
import type { ValueChange } from "./interfaces/value-change.interface";
import type { ResolvedFeatureFlags } from "./interfaces/feature-flags.interface";
import type {
  CardMarketplaceListing,
  CardMarketplaceListings,
  Marketplace,
  MarketplaceKey,
  MarketplaceListedTag,
  MarketplacePriceUpdateNotice,
  MarketplacePriceUpdateResult,
  MarketplacePriceUpdateSummary,
} from "./interfaces/marketplaces.interface";

export function marketplaceByKey(key: string | null | undefined): Marketplace | null {
  return MARKETPLACES.find((marketplace) => marketplace.key === key) ?? null;
}

export function isMarketplaceReleased(
  marketplace: Marketplace,
  featureFlags: Partial<ResolvedFeatureFlags> | null | undefined,
): boolean {
  return marketplace.releaseFlag === null || featureFlags?.[marketplace.releaseFlag] === true;
}

export function releasedMarketplaces(featureFlags: Partial<ResolvedFeatureFlags> | null | undefined): Marketplace[] {
  return MARKETPLACES.filter((marketplace) => isMarketplaceReleased(marketplace, featureFlags));
}

export function marketplaceByListedTag(tag: string): Marketplace | null {
  return MARKETPLACES.find((marketplace) => marketplace.listedTag === tag) ?? null;
}

export function cardMarketplaceListings(listings: CardMarketplaceListings | null | undefined): CardMarketplaceListing[] {
  return MARKETPLACES.flatMap((marketplace) => {
    const listedAt = listings?.[marketplace.key];
    return listedAt ? [{ marketplace, listedAt }] : [];
  });
}

export function withMarketplaceListedTags(
  listings: CardMarketplaceListings | undefined,
  tags: readonly string[],
  enabled: boolean,
  listedAt: string,
): CardMarketplaceListings | undefined {
  const changed = MARKETPLACES.filter((marketplace) => tags.includes(marketplace.listedTag));
  if (changed.length === 0) return listings;
  const next: CardMarketplaceListings = { ...listings };
  for (const marketplace of changed) {
    if (enabled) next[marketplace.key] = listedAt;
    else delete next[marketplace.key];
  }
  return next;
}

export function marketplaceListedTagsSetOn(listings: CardMarketplaceListings | null | undefined): MarketplaceListedTag[] {
  return cardMarketplaceListings(listings).map(({ marketplace }) => marketplace.listedTag);
}

export function marketplaceSellerListingUrl(marketplaceKey: MarketplaceKey, card: PlayingCard): string | null {
  if (marketplaceKey !== "tcgplayer") return null;
  const productId = tcgplayerId(card);
  return productId ? `${TCGPLAYER_PRODUCT_MANAGE_URL_PREFIX}${productId}` : null;
}

export function marketplacePriceUpdateSummary(result: MarketplacePriceUpdateResult): MarketplacePriceUpdateSummary {
  const notices: MarketplacePriceUpdateNotice[] = result.outcomes.flatMap(({ marketplace, updatedCopyCount, errorCode }) => [
    ...(errorCode ? [{ key: `errors.${errorCode}`, marketplace }] : []),
    ...(updatedCopyCount > 0 ? [{ key: "updated", marketplace, count: updatedCopyCount }] : []),
  ]);
  if (result.outcomes.some((outcome) => outcome.errorCode)) return { tone: "error", notices };
  return notices.length > 0 ? { tone: "success", notices } : { tone: "neutral", notices: [{ key: "allCurrent" }] };
}

export function marketplacePriceChangeDirection(change: Pick<MarketplacePriceChange, "sentPrice" | "price">): ValueChange["direction"] {
  if (change.sentPrice == null || change.price === change.sentPrice) return "flat";
  return change.price > change.sentPrice ? "up" : "down";
}
