import type { PlayingCard } from "../interfaces/card.interface";
import { conditionLabel, csvEscape, exportEntryKey, finishLabel, listingPriceOr } from "./base";
import {
  TCGPLAYER_NON_FOIL_PRINTING_WORD_PATTERN,
  TCGPLAYER_PRODUCT_LINES,
} from "../constants/card-export.constant";
import { DEFAULT_CARD_CONDITION } from "../constants/card-condition.constant";
import { cardPriceFor } from "../price-source";
import { TCGPLAYER_IMPORT_HEADERS } from "../constants/tcgplayer-listings.constant";
import type {
  ExportAdapter,
  ExportContext,
  GroupedEntry,
  TcgplayerSkuMatch,
} from "../interfaces/card-export.interface";

export function tcgplayerId(card: PlayingCard): string {
  if (card.tcgplayerId) return card.tcgplayerId;
  const raw = card.raw as
    | {
        tcgplayer_id?: string | number | null;
        printing?: { tcgplayer_product_id?: string | null };
      }
    | undefined;
  const legacyId =
    raw?.tcgplayer_id ?? raw?.printing?.tcgplayer_product_id ?? null;
  return legacyId != null ? String(legacyId) : "";
}

export function skuMatchFor(entry: GroupedEntry, ctx: ExportContext): TcgplayerSkuMatch | undefined {
  return ctx.tcgplayerSkusByEntryKey?.[exportEntryKey(entry)];
}

export function tcgplayerIdForEntry(entry: GroupedEntry, ctx: ExportContext): string {
  return skuMatchFor(entry, ctx)?.skuId ?? "";
}

export function productLine(ctx: ExportContext): string {
  if (!ctx.gameKey) return "";
  return TCGPLAYER_PRODUCT_LINES[ctx.gameKey] ?? ctx.gameName ?? "";
}

function tcgplayerPrintingName(variant: string): string {
  return variant.replace(TCGPLAYER_NON_FOIL_PRINTING_WORD_PATTERN, "").trim();
}

export function tcgplayerCondition(entry: GroupedEntry, ctx: ExportContext): string {
  const skuMatch = skuMatchFor(entry, ctx);
  const label = conditionLabel(entry.condition);
  if (skuMatch?.skuId && skuMatch.variant) {
    const printingName = tcgplayerPrintingName(skuMatch.variant);
    return printingName ? `${label} ${printingName}` : label;
  }
  return entry.isFoil
    ? `${label} ${finishLabel(true, ctx.isMtg ? null : entry.foilType)}`
    : label;
}

export function marketPrice({ card, isFoil, foilType, stamp }: GroupedEntry): string {
  const price = cardPriceFor(card, { isFoil, foilType, stamp }, "tcgplayer");
  return price != null ? price.toFixed(2) : "";
}

export function tcgplayerPrinting(entry: GroupedEntry, ctx: ExportContext): string {
  return skuMatchFor(entry, ctx)?.variant ?? finishLabel(entry.isFoil, ctx.isMtg ? null : entry.foilType);
}

export function tcgplayerMarketPrice(entry: GroupedEntry, ctx: ExportContext): string {
  const skuPrice = skuMatchFor(entry, ctx)?.marketPrice;
  if (skuPrice != null) return skuPrice.toFixed(2);
  return entry.condition === DEFAULT_CARD_CONDITION ? marketPrice(entry) : "";
}

export const tcgplayerAdapter: ExportAdapter = {
  key: "tcgplayer",
  label: "TCGPlayer",
  filenameSlug: "tcgplayer",
  groupBy: "card-foil",
  games: "all",
  marketplace: "tcgplayer",
  usesTcgplayerSkus: true,
  productMatch: { source: "tcgplayer", productId: tcgplayerIdForEntry },
  listingPriceCurrency: "USD",
  rowKey: (entry, ctx) => tcgplayerIdForEntry(entry, ctx) || exportEntryKey(entry),
  headers: () => [...TCGPLAYER_IMPORT_HEADERS],
  row: (entry, ctx) => {
    const product = skuMatchFor(entry, ctx)?.product;
    return [
      tcgplayerIdForEntry(entry, ctx),
      csvEscape(productLine(ctx)),
      csvEscape(product?.setName ?? entry.card.setName),
      csvEscape(product?.name ?? entry.card.name),
      csvEscape(product ? (product.number ?? "") : (entry.card.collectorNumber ?? "")),
      csvEscape(product?.rarity ?? entry.card.rarity ?? ""),
      csvEscape(tcgplayerCondition(entry, ctx)),
      ctx.addsNoCopies ? "0" : String(entry.quantity),
      listingPriceOr(entry, ctx, tcgplayerMarketPrice(entry, ctx)),
    ];
  },
};
