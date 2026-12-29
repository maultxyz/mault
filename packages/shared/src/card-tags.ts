import type {
  CardTag,
  CardTagFlags,
  CardTagNameKey,
} from "./interfaces/card-tags.interface";
import { BUSINESS_CARD_TAGS, CARD_TAGS, DEPRECATED_CARD_TAGS, READY_TO_LIST_CARD_TAG } from "./constants/card-tags.constant";
import type { ResolvedFeatureFlags } from "./interfaces/feature-flags.interface";
import {
  isMarketplaceReleased,
  marketplaceByListedTag,
  marketplaceListedTagsSetOn,
  withMarketplaceListedTags,
} from "./marketplaces";

export function isBusinessCardTag(tag: string): boolean {
  return BUSINESS_CARD_TAGS.some((businessTag) => businessTag === tag);
}

export function cardTagsFor(
  hasBusinessTools: boolean,
  featureFlags: Partial<ResolvedFeatureFlags> | null | undefined,
): readonly CardTag[] {
  return CARD_TAGS.filter((tag) => {
    if (DEPRECATED_CARD_TAGS.includes(tag)) return false;
    if (!isBusinessCardTag(tag)) return true;
    if (!hasBusinessTools) return false;
    const marketplace = marketplaceByListedTag(tag);
    return !marketplace || isMarketplaceReleased(marketplace, featureFlags);
  });
}

export function isAwaitingListing(card: CardTagFlags): boolean {
  return !!card.isReadyToList && marketplaceListedTagsSetOn(card.marketplaceListings).length === 0;
}

export function cardTagChanges(
  tags: readonly CardTag[],
  enabled: boolean,
): CardTagFlags {
  const changes: CardTagFlags = {};
  if (tags.includes("downloaded")) changes.isDownloaded = enabled;
  if (tags.includes("reviewed")) changes.reviewed = enabled;
  if (tags.includes("corrected")) changes.corrected = enabled;
  if (tags.includes(READY_TO_LIST_CARD_TAG)) changes.isReadyToList = enabled;
  if (!enabled && tags.some((tag) => marketplaceByListedTag(tag))) changes.isReadyToList = false;
  if (tags.includes("reviewed") || tags.includes("corrected")) {
    changes.autoReviewed = false;
  }
  if (enabled && (tags.includes("reviewed") || tags.includes("corrected"))) {
    changes.reviewed = true;
    changes.lowConfidenceMatch = false;
  }
  return changes;
}

export function withCardTags<T extends CardTagFlags>(
  card: T,
  tags: readonly CardTag[],
  enabled: boolean,
): T {
  const marketplaceListings = withMarketplaceListedTags(
    card.marketplaceListings,
    tags,
    enabled,
    new Date().toISOString(),
  );
  return {
    ...card,
    ...cardTagChanges(tags, enabled),
    ...(marketplaceListings === card.marketplaceListings ? {} : { marketplaceListings }),
  };
}

export function cardTagNameKey(
  tag: CardTag,
  card: CardTagFlags,
): CardTagNameKey {
  return tag === "reviewed" && card.autoReviewed ? "autoReviewed" : tag;
}

export function cardTagsSetOn(card: CardTagFlags): CardTag[] {
  return [
    ...(card.isDownloaded ? (["downloaded"] as const) : []),
    ...(card.reviewed ? (["reviewed"] as const) : []),
    ...(card.corrected ? (["corrected"] as const) : []),
    ...(card.isReadyToList ? ([READY_TO_LIST_CARD_TAG] as const) : []),
    ...marketplaceListedTagsSetOn(card.marketplaceListings),
  ];
}
