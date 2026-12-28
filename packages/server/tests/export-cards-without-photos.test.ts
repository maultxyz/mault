import {
  allExportAdapters,
  buildExportCsv,
  exportedCardsOfPreview,
  matchesAnyExportRule,
  supportsGame,
  withScanRuleFields,
  type BinRuleGroup,
  type ExportContext,
  type FieldMeta,
  type PlayingCardWithDistance,
  type ScannedCard,
} from "@magic-vault/shared";
import assert from "node:assert/strict";
import { test } from "node:test";

function card(name: string, rarity = "rare"): PlayingCardWithDistance {
  return {
    id: name,
    name,
    set: "lea",
    setName: "Alpha",
    collectorNumber: "1",
    rarity,
    distance: 0,
    confidence: 1,
    raw: { rarity },
  } as unknown as PlayingCardWithDistance;
}

const context = { isMtg: true, fieldDefinitions: [], gameKey: "mtg", gameName: "Magic" } as unknown as ExportContext;

test("every CSV format exports a card added by hand like a scanned one", () => {
  const scanned: ScannedCard = {
    scanId: "scanned",
    scannedAt: 2,
    card: card("Scanned Card"),
    capturedImageUrl: "/photo.jpg",
  } as ScannedCard;
  const addedByHand: ScannedCard = { scanId: "manual", scannedAt: 1, card: card("Added Card"), language: "en" } as ScannedCard;
  for (const adapter of allExportAdapters.filter((candidate) => supportsGame(candidate, "mtg"))) {
    const rowsOf = (cards: ScannedCard[]) => buildExportCsv(adapter, cards, context, true).trim().split("\n").length;
    assert.equal(rowsOf([addedByHand]), rowsOf([scanned]), adapter.key);
    assert.equal(rowsOf([scanned, addedByHand]), rowsOf([scanned]) + 1, adapter.key);
  }
});

const fields = withScanRuleFields(
  [{ field: "rarity", path: "rarity", label: "Rarity", type: "string", operators: [] } as unknown as FieldMeta],
  ["Foil"],
  "mtg",
);
const rarityRule = (value: string): BinRuleGroup => ({
  id: value,
  combinator: "and",
  conditions: [{ id: "c", field: "rarity", operator: "equals", value }],
});

test("a card is exported when it matches any of the rules", () => {
  const rules = [rarityRule("rare"), rarityRule("mythic")];
  assert.equal(matchesAnyExportRule(card("A", "mythic"), rules, fields), true);
  assert.equal(matchesAnyExportRule(card("A", "common"), rules, fields), false);
});

test("the example lists the cards of every rule, newest first", () => {
  const entry = (scanId: string, scannedAt: number) => ({ scanId, scannedAt }) as ScannedCard;
  assert.deepEqual(
    exportedCardsOfPreview({ cardsByRule: [[entry("old", 1)], [entry("new", 2)]] }).map((item) => item.scanId),
    ["new", "old"],
  );
});
