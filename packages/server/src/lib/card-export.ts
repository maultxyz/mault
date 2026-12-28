import {
  allExportAdapters,
  buildExportCsv,
  customExportAdapter,
  exportFilename,
  groupExportCards,
  exportEntryKey,
  supportsGame,
  unmatchedExportCards,
  type CardExportFile,
  type ExportAdapter,
  type ExportContext,
} from "@magic-vault/shared";
import type { Context } from "hono";
import { db } from "../db";
import { cardKingdomPrices } from "../db/schema";
import type { CardExportInput, CardExportResult } from "./interfaces/card-export";
import { resolveTcgplayerSkus } from "./tcgplayer-skus";

async function hasProductsToMatch(adapter: ExportAdapter): Promise<boolean> {
  if (adapter.productMatch?.source !== "cardkingdom") return true;
  const rows = await db.select({ productId: cardKingdomPrices.productId }).from(cardKingdomPrices).limit(1);
  return rows.length > 0;
}

export async function buildCardExport({
  format,
  customTemplate,
  combineDuplicates,
  includesUnmatchedCards,
  cards,
  gameKeys,
  game,
  exportName,
  pricing,
  listingPricesByEntryKey,
  writesCardmarketConditions,
}: CardExportInput): Promise<CardExportResult> {
  const adapter = customTemplate
    ? customExportAdapter(customTemplate)
    : allExportAdapters.find((candidate) => candidate.key === format);
  if (!adapter) return { success: false, message: "Unknown export format." };
  if (!gameKeys.every((key) => supportsGame(adapter, key ?? undefined))) {
    return { success: false, message: "This export format doesn't support these cards." };
  }
  const ctx: ExportContext = {
    isMtg: game?.key === "mtg",
    fieldDefinitions: game?.fieldDefinitions ?? [],
    gameKey: game?.key,
    gameName: game?.name,
    pricing,
    listingPricesByEntryKey,
    writesCardmarketConditions,
  };
  if (adapter.usesTcgplayerSkus) {
    const entries = groupExportCards(cards, adapter.groupBy, combineDuplicates);
    const skuMatches = await resolveTcgplayerSkus(game?.key, entries);
    ctx.tcgplayerSkusByEntryKey = Object.fromEntries(
      entries.flatMap((entry, index) => {
        const skuMatch = skuMatches[index];
        return skuMatch ? [[exportEntryKey(entry), skuMatch]] : [];
      }),
    );
  }
  const slug = exportName.replace(/\s+/g, "-").toLowerCase();
  return {
    success: true,
    csv: buildExportCsv(adapter, cards, ctx, combineDuplicates),
    filename: exportFilename(adapter, slug),
    ...(includesUnmatchedCards
      ? {
          unmatchedCards: (await hasProductsToMatch(adapter))
            ? unmatchedExportCards(adapter, cards, ctx)
            : [],
        }
      : {}),
  };
}

export function cardExportResponse(
  c: Context,
  { csv, filename, unmatchedCards }: Extract<CardExportResult, { success: true }>,
): Response {
  if (unmatchedCards) {
    const data: CardExportFile = { csv, unmatchedCards };
    return c.json({ success: true, data });
  }
  return c.body(csv, 200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="${filename.replace(/[^\w.-]/g, "_")}"`,
  });
}
