import {
  MANAPOOL_UPLOAD_SKIP_REASONS,
  type ManapoolUploadSkipReason,
  type ManapoolUploadSkipped,
  type ScannedCard,
} from "@magic-vault/shared";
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
  ManapoolFinishId,
  ManapoolInventoryListItem,
  ManapoolInventoryUpdateItem,
  ManapoolListingDraft,
  ManapoolListingPlan,
  ManapoolProductIdKind,
} from "../interfaces/manapool";
import { UUID_PATTERN } from "../constants/validation";

function copyLanguage(card: ScannedCard): string {
  return (card.language ?? card.card.lang ?? MANAPOOL_ENGLISH_LANGUAGE).toLowerCase();
}

function finishIdOf(card: ScannedCard): ManapoolFinishId {
  if (!card.isFoil) return "NF";
  return card.foilType === SCRYFALL_ETCHED_FINISH ? "EF" : "FO";
}

function productIdOf(card: ScannedCard, language: string): { idKind: ManapoolProductIdKind; productId: string } | null {
  const tcgplayerProductId = card.card.tcgplayerId ?? "";
  if (MANAPOOL_TCGPLAYER_ID_PATTERN.test(tcgplayerProductId)) return { idKind: "tcgplayer_id", productId: tcgplayerProductId };
  if (language === MANAPOOL_ENGLISH_LANGUAGE && UUID_PATTERN.test(card.card.id)) {
    return { idKind: "scryfall_id", productId: card.card.id.toLowerCase() };
  }
  return null;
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

export function planManapoolListings(copies: ManapoolCopy[]): ManapoolListingPlan {
  const listings = new Map<string, ManapoolListingDraft>();
  const skippedCounts = new Map<ManapoolUploadSkipReason, number>();
  const skip = (reason: ManapoolUploadSkipReason) => skippedCounts.set(reason, (skippedCounts.get(reason) ?? 0) + 1);
  for (const copy of copies) {
    const language = copyLanguage(copy.card);
    const languageId = MANAPOOL_LANGUAGE_IDS[language];
    if (!languageId) {
      skip("unsupportedLanguage");
      continue;
    }
    const product = productIdOf(copy.card, language);
    if (!product) {
      skip("noProduct");
      continue;
    }
    const priceCents = copy.price == null ? null : Math.round(copy.price * 100);
    if (priceCents == null || priceCents < MANAPOOL_MIN_PRICE_CENTS) {
      skip("noPrice");
      continue;
    }
    const finishId = finishIdOf(copy.card);
    const conditionId = copy.card.condition ?? "NM";
    const key = manapoolListingKey(product.idKind, product.productId, languageId, finishId, conditionId);
    const listing = listings.get(key) ?? {
      key,
      ...product,
      languageId,
      finishId,
      conditionId,
      priceCents,
      cardIds: [],
    };
    listing.priceCents = Math.max(listing.priceCents, priceCents);
    listing.cardIds.push(copy.scanId);
    listings.set(key, listing);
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

export function manapoolInventoryUpdate(
  listing: ManapoolListingDraft,
  listedQuantities: ReadonlyMap<string, number>,
): ManapoolInventoryUpdateItem {
  const quantity = Math.min((listedQuantities.get(listing.key) ?? 0) + listing.cardIds.length, MANAPOOL_MAX_QUANTITY);
  return {
    ...(listing.idKind === "tcgplayer_id"
      ? { tcgplayer_id: Number(listing.productId) }
      : { scryfall_id: listing.productId }),
    language_id: listing.languageId,
    finish_id: listing.finishId,
    condition_id: listing.conditionId,
    price_cents: listing.priceCents,
    quantity,
  };
}
