import {
  MARKETPLACE_PRICE_FILES,
  allExportAdapters,
  buildExportCsv,
  exportEntryKey,
  exportFilename,
  groupExportCards,
  supportsGame,
  unmatchedExportCards,
  type ExportContext,
  type MarketplaceKey,
  type MarketplacePriceFile,
  type MarketplaceSentPriceGroup,
  type OrgPricing,
  type ScannedCard,
  type UnmatchedExportCard,
} from "@magic-vault/shared";
import type { Transaction } from "../db";
import type { MarketplacePriceFileCopy } from "./interfaces/marketplace-price-updates";
import { listedCopyPriceChange, loadListedCopyPrices } from "./marketplace-price-updates";
import { resolveTcgplayerSkus } from "./tcgplayer-skus";

function groupedBy<Item, Key>(items: Item[], keyOf: (item: Item) => Key): Map<Key, Item[]> {
  const groups = new Map<Key, Item[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

export async function loadMarketplacePriceFileCopies(
  tx: Transaction,
  orgId: string,
  marketplace: MarketplaceKey,
): Promise<{ copies: MarketplacePriceFileCopy[]; pricing: OrgPricing }> {
  const listedCopies = await loadListedCopyPrices(tx, orgId, [marketplace]);
  return {
    pricing: listedCopies.pricing,
    copies: listedCopies.cards.map((card) => ({
      card,
      gameKey: listedCopies.rowsByGuid.get(card.scanId)?.game_key ?? null,
      gameName: listedCopies.rowsByGuid.get(card.scanId)?.game_name ?? null,
      price: listedCopies.listingPrices[0]?.get(card.scanId) ?? null,
      needsNewPrice: listedCopyPriceChange(listedCopies, card.scanId, 0) !== null,
    })),
  };
}

export async function buildMarketplacePriceFile(
  marketplace: MarketplaceKey,
  copies: MarketplacePriceFileCopy[],
  pricing: OrgPricing,
): Promise<MarketplacePriceFile> {
  const { format, addsNoCopies } = MARKETPLACE_PRICE_FILES[marketplace];
  const adapter = allExportAdapters.find((candidate) => candidate.key === format)!;
  const lines: string[] = [];
  const sentPrices: MarketplaceSentPriceGroup[] = [];
  const unmatchedCards: UnmatchedExportCard[] = [];
  for (const [gameKey, gameCopies] of groupedBy(copies, (copy) => copy.gameKey)) {
    const ctx: ExportContext = {
      isMtg: gameKey === "mtg",
      fieldDefinitions: [],
      gameKey: gameKey ?? undefined,
      gameName: gameCopies[0]!.gameName ?? undefined,
      pricing,
      addsNoCopies,
    };
    const entries = groupExportCards(
      gameCopies.map((copy) => copy.card),
      adapter.groupBy,
      false,
    );
    if (adapter.usesTcgplayerSkus) {
      const skuMatches = await resolveTcgplayerSkus(gameKey ?? undefined, entries);
      ctx.tcgplayerSkusByEntryKey = Object.fromEntries(
        entries.flatMap((entry, index) => {
          const skuMatch = skuMatches[index];
          return skuMatch ? [[exportEntryKey(entry), skuMatch]] : [];
        }),
      );
    }
    const isSupported = supportsGame(adapter, gameKey ?? undefined);
    const listings = groupedBy(
      gameCopies.map((copy, index) => ({ copy, entry: entries[index]! })),
      ({ entry }) =>
        isSupported && adapter.productMatch?.productId(entry, ctx)
          ? (adapter.rowKey?.(entry, ctx) ?? exportEntryKey(entry))
          : null,
    );
    const listedCopies: ScannedCard[] = [];
    const pricesByEntryKey: Record<string, number> = {};
    for (const [rowKey, listing] of listings) {
      const changed = listing.filter(({ copy }) => copy.needsNewPrice);
      if (changed.length === 0) continue;
      if (rowKey === null) {
        unmatchedCards.push(
          ...unmatchedExportCards(
            isSupported ? adapter : { productMatch: { source: "tcgplayer", productId: () => "" } },
            changed.map(({ copy }) => copy.card),
            ctx,
          ),
        );
        continue;
      }
      const price = Math.max(...listing.flatMap(({ copy }) => (copy.price == null ? [] : [copy.price])));
      for (const { entry } of listing) pricesByEntryKey[exportEntryKey(entry)] = price;
      listedCopies.push(...listing.map(({ copy }) => copy.card));
      sentPrices.push({ scanIds: listing.map(({ copy }) => copy.card.scanId), price });
    }
    if (listedCopies.length === 0) continue;
    const [header, ...rows] = buildExportCsv(
      adapter,
      listedCopies,
      { ...ctx, listingPricesByEntryKey: pricesByEntryKey },
      true,
    ).split("\n");
    if (lines.length === 0) lines.push(header!);
    lines.push(...rows);
  }
  return {
    marketplace,
    csv: lines.join("\n"),
    filename: exportFilename({ filenameSlug: marketplace }, "prices"),
    copyCount: sentPrices.reduce((total, group) => total + group.scanIds.length, 0),
    sentPrices,
    unmatchedCards,
  };
}
