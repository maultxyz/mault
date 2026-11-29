import { csvEscape } from "./card-export/base";
import { TCGPLAYER_IMPORT_HEADERS } from "./constants/tcgplayer-listings.constant";
import type {
  TcgplayerHandListingItem,
  TcgplayerListing,
  TcgplayerPricesSentGroup,
  TcgplayerSyncMode,
  TcgplayerSyncPlan,
} from "./interfaces/tcgplayer-listings.interface";

export function planTcgplayerSync(
  listings: TcgplayerListing[],
  mode: TcgplayerSyncMode,
): TcgplayerSyncPlan {
  const matched = listings.filter((listing) => listing.sku_id != null);
  const rows = matched.filter((listing) =>
    listing.price == null
      ? false
      : mode === "changedPrices"
        ? listing.needs_price_update && listing.listed_card_ids.length > 0
        : mode === "priceOnly" || listing.quantity > 0,
  );
  const addsCopies = mode === "listAndPrice";
  return {
    rows,
    newCopyCount: addsCopies ? rows.reduce((sum, listing) => sum + listing.unlisted_quantity, 0) : 0,
    priceUpdateCount: rows.length,
    unmatchedCopyCount: listings
      .filter((listing) => listing.sku_id == null)
      .reduce((sum, listing) => sum + listing.quantity, 0),
    missingPriceCount: matched.filter((listing) => listing.price == null).length,
    mixedPriceCount: rows.filter((listing) => listing.has_mixed_prices).length,
    cardIdsToMarkListed: addsCopies ? rows.flatMap((listing) => listing.unlisted_card_ids) : [],
  };
}

export function tcgplayerListingsWithCardsListed(
  listings: TcgplayerListing[],
  listedCardIds: string[],
): TcgplayerListing[] {
  const listed = new Set(listedCardIds);
  return listings.map((listing) => {
    const unlistedCardIds = listing.unlisted_card_ids.filter((cardId) => !listed.has(cardId));
    return unlistedCardIds.length === listing.unlisted_card_ids.length
      ? listing
      : { ...listing, unlisted_card_ids: unlistedCardIds, unlisted_quantity: unlistedCardIds.length };
  });
}

export function tcgplayerPricesSent(
  plan: TcgplayerSyncPlan,
  mode: TcgplayerSyncMode,
): TcgplayerPricesSentGroup[] {
  return plan.rows.flatMap((listing) => {
    if (listing.price == null) return [];
    const cardIds =
      mode === "listAndPrice"
        ? [...listing.listed_card_ids, ...listing.unlisted_card_ids]
        : listing.listed_card_ids;
    return cardIds.length > 0 ? [{ card_ids: cardIds, price: listing.price }] : [];
  });
}

export function buildTcgplayerHandListingItems(
  plan: TcgplayerSyncPlan,
  mode: TcgplayerSyncMode,
): TcgplayerHandListingItem[] {
  const addsCopies = mode === "listAndPrice";
  return plan.rows.flatMap((listing) =>
    listing.sku_id == null || listing.price == null
      ? []
      : [
          {
            skuId: listing.sku_id,
            productId: listing.product_id,
            productName: listing.product_name,
            setName: listing.set_name,
            number: listing.number,
            condition: listing.condition,
            price: listing.price,
            marketPrice: listing.market_price,
            quantityToAdd: addsCopies ? listing.unlisted_quantity : 0,
            cardIdsToMarkListed: addsCopies ? listing.unlisted_card_ids : [],
            status: "todo" as const,
          },
        ],
  );
}

export function buildTcgplayerImportCsv(plan: TcgplayerSyncPlan, mode: TcgplayerSyncMode): string {
  const lines = plan.rows.map((listing) =>
    [
      listing.sku_id ?? "",
      csvEscape(listing.product_line),
      csvEscape(listing.set_name),
      csvEscape(listing.product_name),
      csvEscape(listing.number),
      csvEscape(listing.rarity),
      csvEscape(listing.condition),
      String(mode === "listAndPrice" ? listing.unlisted_quantity : 0),
      listing.price == null ? "" : listing.price.toFixed(2),
    ].join(","),
  );
  return [TCGPLAYER_IMPORT_HEADERS.join(","), ...lines].join("\n") + "\n";
}
