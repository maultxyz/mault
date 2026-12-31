import {
  MANAPOOL_MARKETPLACE_KEY,
  MANAPOOL_UPLOAD_SKIP_REASONS,
  type ManapoolUploadSkipReason,
  type ManapoolUploadSkipped,
  type ScannedCard,
  tokenBackOf,
} from "@magic-vault/shared";
import { scryfallFoilTreatment } from "../adapters/scryfall/foil-printings";
import { SCRYFALL_ETCHED_FINISH } from "../constants/card-search";
import {
  MANAPOOL_ENGLISH_LANGUAGE,
  MANAPOOL_LANGUAGE_IDS,
  MANAPOOL_MAX_QUANTITY,
  MANAPOOL_MIN_PRICE_CENTS,
  MANAPOOL_TCGPLAYER_ID_PATTERN,
} from "../constants/manapool";
import type {
  ManapoolCopy,
  ManapoolCopyListing,
  ManapoolFinishId,
  ManapoolInventoryChange,
  ManapoolRemovalPlan,
  ManapoolInventoryListItem,
  ManapoolInventoryUpdateItem,
  ManapoolListingDraft,
  ManapoolListingPlan,
  ManapoolProductIdKind,
} from "../interfaces/manapool";
import type { MarketplaceListableCopy } from "../interfaces/marketplace-sync";
import { UUID_PATTERN } from "../constants/validation";

function copyLanguage(card: MarketplaceListableCopy): string {
  return (card.language ?? card.card.lang ?? MANAPOOL_ENGLISH_LANGUAGE).toLowerCase();
}

function finishIdOf(card: MarketplaceListableCopy): ManapoolFinishId {
  if (!card.isFoil) return "NF";
  const foilType = card.foilType?.trim() || card.card.foilOnlyFoilType;
  return foilType && scryfallFoilTreatment(foilType) === SCRYFALL_ETCHED_FINISH ? "EF" : "FO";
}

function productIdOf(
  card: MarketplaceListableCopy,
  language: string,
  finishId: ManapoolFinishId,
): { idKind: ManapoolProductIdKind; productId: string } | null {
  if (card.stamp) {
    const tokenBack = tokenBackOf(card.card, card.stamp);
    return tokenBack ? { idKind: "tcgplayer_id", productId: String(tokenBack.tcgplayerProductId) } : null;
  }
  const scryfallProduct =
    language === MANAPOOL_ENGLISH_LANGUAGE && UUID_PATTERN.test(card.card.id)
      ? { idKind: "scryfall_id" as const, productId: card.card.id.toLowerCase() }
      : null;
  if (finishId === "EF" && scryfallProduct) return scryfallProduct;
  const tcgplayerProductId = card.card.tcgplayerId ?? "";
  if (MANAPOOL_TCGPLAYER_ID_PATTERN.test(tcgplayerProductId)) return { idKind: "tcgplayer_id", productId: tcgplayerProductId };
  return scryfallProduct;
}

export function manapoolListingKey(
  idKind: ManapoolProductIdKind,
  productId: string,
  languageId: string,
  finishId: string,
  conditionId: string,
): string {
  return [idKind, productId.toLowerCase(), languageId, finishId, conditionId].join("|");
}

export function manapoolCopyListing(card: MarketplaceListableCopy): ManapoolCopyListing | ManapoolUploadSkipReason {
  const language = copyLanguage(card);
  const languageId = MANAPOOL_LANGUAGE_IDS[language];
  if (!languageId) return "unsupportedLanguage";
  const finishId = finishIdOf(card);
  const product = productIdOf(card, language, finishId);
  if (!product) return "noProduct";
  const conditionId = card.condition ?? "NM";
  return {
    key: manapoolListingKey(product.idKind, product.productId, languageId, finishId, conditionId),
    ...product,
    languageId,
    finishId,
    conditionId,
  };
}

export function manapoolCopiesMissingFromInventory(
  listedCards: ScannedCard[],
  listedQuantities: ReadonlyMap<string, number>,
): string[] {
  const copiesByKey = new Map<string, ScannedCard[]>();
  for (const card of listedCards) {
    const listing = manapoolCopyListing(card);
    if (typeof listing === "string") continue;
    copiesByKey.set(listing.key, [...(copiesByKey.get(listing.key) ?? []), card]);
  }
  const listedAtOf = (card: ScannedCard) => card.marketplaceListings?.[MANAPOOL_MARKETPLACE_KEY] ?? "";
  return [...copiesByKey].flatMap(([key, cards]) => {
    const missing = cards.length - (listedQuantities.get(key) ?? 0);
    if (missing <= 0) return [];
    return [...cards]
      .sort((a, b) => listedAtOf(b).localeCompare(listedAtOf(a)) || a.scanId.localeCompare(b.scanId))
      .slice(0, missing)
      .map((card) => card.scanId);
  });
}

export function planManapoolListings(copies: ManapoolCopy[]): ManapoolListingPlan {
  const listings = new Map<string, ManapoolListingDraft>();
  const skippedCounts = new Map<ManapoolUploadSkipReason, number>();
  const skip = (reason: ManapoolUploadSkipReason) => skippedCounts.set(reason, (skippedCounts.get(reason) ?? 0) + 1);
  for (const copy of copies) {
    const copyListing = manapoolCopyListing(copy.card);
    if (typeof copyListing === "string") {
      skip(copyListing);
      continue;
    }
    const priceCents = copy.price == null ? null : Math.round(copy.price * 100);
    if (priceCents == null || priceCents < MANAPOOL_MIN_PRICE_CENTS) {
      skip("noPrice");
      continue;
    }
    const listing = listings.get(copyListing.key) ?? { ...copyListing, priceCents, cardIds: [] };
    listing.priceCents = Math.max(listing.priceCents, priceCents);
    listing.cardIds.push(copy.scanId);
    listings.set(copyListing.key, listing);
  }
  return {
    listings: [...listings.values()],
    skipped: MANAPOOL_UPLOAD_SKIP_REASONS.flatMap((reason) => {
      const count = skippedCounts.get(reason) ?? 0;
      return count > 0 ? [{ reason, count }] : [];
    }),
  };
}

export function manapoolListedQuantities(items: ManapoolInventoryListItem[]): Map<string, number> {
  const quantities = new Map<string, number>();
  const add = (key: string, quantity: number) => quantities.set(key, (quantities.get(key) ?? 0) + quantity);
  for (const item of items) {
    const single = item.product.single;
    if (!single) continue;
    if (single.tcgplayer_id != null) {
      add(
        manapoolListingKey("tcgplayer_id", String(single.tcgplayer_id), single.language_id, single.finish_id, single.condition_id),
        item.quantity,
      );
    }
    if (single.scryfall_id) {
      add(
        manapoolListingKey("scryfall_id", single.scryfall_id, single.language_id, single.finish_id, single.condition_id),
        item.quantity,
      );
    }
  }
  return quantities;
}

function manapoolInventoryItem(
  listing: ManapoolCopyListing,
  priceCents: number | null,
  quantity: number | null,
): ManapoolInventoryUpdateItem {
  return {
    ...(listing.idKind === "tcgplayer_id"
      ? { tcgplayer_id: Number(listing.productId) }
      : { scryfall_id: listing.productId }),
    language_id: listing.languageId,
    finish_id: listing.finishId,
    condition_id: listing.conditionId,
    price_cents: priceCents,
    quantity,
  };
}

export function manapoolInventoryUpdate(
  listing: ManapoolListingDraft,
  listedQuantities: ReadonlyMap<string, number>,
): ManapoolInventoryUpdateItem {
  const quantity = Math.min((listedQuantities.get(listing.key) ?? 0) + listing.cardIds.length, MANAPOOL_MAX_QUANTITY);
  return manapoolInventoryItem(listing, listing.priceCents, quantity);
}

export function manapoolPriceUpdate(listing: ManapoolListingDraft): ManapoolInventoryUpdateItem {
  return manapoolInventoryItem(listing, listing.priceCents, null);
}

export function manapoolListingsWithChangedPrices(
  listings: ManapoolListingDraft[],
  sentPrices: ReadonlyMap<string, number | null>,
): ManapoolListingDraft[] {
  return listings.filter((listing) =>
    listing.cardIds.some((cardId) => {
      const sentPrice = sentPrices.get(cardId);
      return sentPrice == null || Math.round(sentPrice * 100) !== listing.priceCents;
    }),
  );
}

export function planManapoolRemovals(
  listedCards: MarketplaceListableCopy[],
  listedQuantities: ReadonlyMap<string, number>,
): ManapoolRemovalPlan {
  const groups = new Map<string, { listing: ManapoolCopyListing; cardIds: string[] }>();
  for (const card of listedCards) {
    const listing = manapoolCopyListing(card);
    if (typeof listing === "string") continue;
    const group = groups.get(listing.key) ?? { listing, cardIds: [] };
    group.cardIds.push(card.scanId);
    groups.set(listing.key, group);
  }
  const changes: ManapoolInventoryChange[] = [];
  const alreadyGoneCardIds: string[] = [];
  for (const { listing, cardIds } of groups.values()) {
    const listedQuantity = listedQuantities.get(listing.key) ?? 0;
    if (listedQuantity === 0) {
      alreadyGoneCardIds.push(...cardIds);
      continue;
    }
    changes.push({
      key: listing.key,
      idKind: listing.idKind,
      item: manapoolInventoryItem(listing, null, Math.max(0, listedQuantity - cardIds.length)),
      cardIds,
    });
  }
  return { changes, alreadyGoneCardIds };
}
