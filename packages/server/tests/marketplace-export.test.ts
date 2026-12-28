import assert from "node:assert/strict";
import { test } from "node:test";
import {
  allExportAdapters,
  customExportAdapter,
  exportEntryKey,
  exportMarketplaceChoices,
  groupExportCards,
  marketplaceByKey,
  marketplaceForExportFormat,
  storageLocationCsvExportRequestSchema,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";
import { toCsvExportTemplateValues } from "../src/lib/csv-export-templates";
import { exportedPricesByCard, marketplaceToMarkOnExport } from "../src/lib/marketplace-export";
import type { ScanExportCard } from "../src/lib/interfaces/export-listing-prices";

const card = { id: "totally-lost-gtc", name: "Totally Lost", set: "gtc", collectorNumber: "54" } as unknown as PlayingCardWithDistance;

function copy(scanId: string, isFoil: boolean): ScanExportCard {
  return { scanId, card, isFoil, condition: "NM", language: "en" } as ScanExportCard;
}

test("only the formats a marketplace takes name that marketplace", () => {
  const marketplaces = Object.fromEntries(
    allExportAdapters.flatMap(({ key }) => {
      const marketplace = marketplaceForExportFormat(key);
      return marketplace ? [[key, marketplace.key]] : [];
    }),
  );
  assert.deepEqual(marketplaces, {
    tcgplayer: "tcgplayer",
    "tcg-quick-ship": "tcgplayer",
    powertools: "cardmarket",
    "powertools-cardmarket": "cardmarket",
  });
  assert.equal(marketplaceForExportFormat("custom:6f0f3c1e-9a0e-4a55-a7a1-3a0c0f3f8f11"), null);
});

test("a marketplace format lists prices in that marketplace's currency", () => {
  for (const adapter of allExportAdapters) {
    if (!adapter.marketplace || !adapter.listingPriceCurrency) continue;
    assert.equal(marketplaceByKey(adapter.marketplace)?.listingCurrency, adapter.listingPriceCurrency, adapter.key);
  }
});

test("every format offers every released marketplace, its own first", () => {
  const flags = { exportListingChoice: true, manapoolSync: true };
  const adapterOf = (format: string) => allExportAdapters.find((adapter) => adapter.key === format) ?? {};
  const choices = (format: string, canList = true, featureFlags: Record<string, boolean> | undefined = flags) =>
    exportMarketplaceChoices(adapterOf(format), canList, featureFlags).map((marketplace) => marketplace.key);
  assert.deepEqual(choices("moxfield"), ["tcgplayer", "manapool", "cardmarket"]);
  assert.deepEqual(choices("powertools"), ["cardmarket", "tcgplayer", "manapool"]);
  assert.deepEqual(choices("csv", true, { exportListingChoice: true }), ["tcgplayer", "cardmarket"]);
  assert.deepEqual(choices("tcgplayer", false), []);
  assert.deepEqual(choices("tcgplayer", true, {}), []);
});

test("a custom export suggests the marketplace picked for it", () => {
  const template = { guid: "6f0f3c1e-9a0e-4a55-a7a1-3a0c0f3f8f11", name: "My Shop", gameKey: "mtg", columns: [] };
  const flags = { exportListingChoice: true, manapoolSync: true };
  const firstChoice = (marketplace: "manapool" | null) =>
    exportMarketplaceChoices(customExportAdapter({ ...template, marketplace }), true, flags)[0]?.key;
  assert.equal(customExportAdapter({ ...template, marketplace: "manapool" }).marketplace, "manapool");
  assert.equal(firstChoice("manapool"), "manapool");
  assert.equal(firstChoice(null), "tcgplayer");
});

test("saving a custom export without a marketplace field keeps the stored one", () => {
  const input = { name: "My Shop", gameGuid: "6f0f3c1e-9a0e-4a55-a7a1-3a0c0f3f8f11", columns: [] };
  assert.equal("marketplace" in toCsvExportTemplateValues(input, 1), false);
  assert.equal(toCsvExportTemplateValues({ ...input, marketplace: null }, 1).marketplace, null);
  assert.equal(toCsvExportTemplateValues({ ...input, marketplace: "cardmarket" }, 1).marketplace, "cardmarket");
});

test("requests from older apps carry no choice", () => {
  const request = storageLocationCsvExportRequestSchema.parse({ format: "tcgplayer", combineDuplicates: true });
  assert.equal(request.listedOn, undefined);
});

test("the chosen marketplace decides, and without a choice only TCGplayer in USD marks cards", () => {
  const marked = (...args: Parameters<typeof marketplaceToMarkOnExport>) => marketplaceToMarkOnExport(...args)?.key ?? null;
  assert.equal(marked("moxfield", "manapool", true, "USD"), "manapool");
  assert.equal(marked("tcgplayer", "cardmarket", true, "USD"), "cardmarket");
  assert.equal(marked("tcgplayer", "tcgplayer", true, "EUR"), "tcgplayer");
  assert.equal(marked("tcgplayer", null, true, "USD"), null);
  assert.equal(marked("tcgplayer", undefined, true, "USD"), "tcgplayer");
  assert.equal(marked("tcgplayer", undefined, true, "EUR"), null);
  assert.equal(marked("tcg-quick-ship", undefined, true, "USD"), null);
  assert.equal(marked("moxfield", "manapool", false, "USD"), null);
  assert.equal(marked("tcgplayer", null, false, "USD"), "tcgplayer");
});

test("each copy is recorded at the price its row in the file has", () => {
  const cards = [copy("a", false), copy("b", false), copy("c", true)];
  const [plainEntry, , foilEntry] = groupExportCards(cards, "card-foil", false);
  assert.deepEqual(exportedPricesByCard(cards, { [exportEntryKey(plainEntry)]: 2.5 }), [{ cardIds: ["a", "b"], price: 2.5 }]);
  assert.deepEqual(
    exportedPricesByCard(cards, { [exportEntryKey(plainEntry)]: 2.5, [exportEntryKey(foilEntry)]: 9 }),
    [
      { cardIds: ["a", "b"], price: 2.5 },
      { cardIds: ["c"], price: 9 },
    ],
  );
  assert.deepEqual(exportedPricesByCard(cards, undefined), []);
});
