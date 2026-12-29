import assert from "node:assert/strict";
import { test } from "node:test";
import {
  scanPileCsvExportRequestSchema,
  scanPileExportCards,
  type PlayingCard,
  type ScanPileCard,
} from "@magic-vault/shared";
import { loadScanPileExportCards } from "../src/lib/scan-pile-export";

function pileCard(scanId: string, cardId: string, extra: Partial<ScanPileCard> = {}): ScanPileCard {
  return {
    scanId,
    lang: "en",
    gameKey: "mtg",
    scannedAt: 1,
    card: { id: cardId, name: cardId } as never,
    ...extra,
  };
}

test("a pile export request carries only what identifies each copy", () => {
  const cards = scanPileExportCards([
    pileCard("scan-1", "bolt", { isFoil: true, foilType: "Etched", condition: "LP", capturedImageUrl: "file://photo" }),
  ]);
  assert.equal(
    scanPileCsvExportRequestSchema.safeParse({ format: "moxfield", combineDuplicates: true, cards }).success,
    true,
  );
  assert.deepEqual(JSON.parse(JSON.stringify(cards)), [
    { gameKey: "mtg", lang: "en", cardId: "bolt", isFoil: true, foilType: "Etched", condition: "LP", scannedAt: 1 },
  ]);
});

test("pile cards are read from the catalog per language, in pile order, and missing ones are counted", async () => {
  const requests: [string, string[]][] = [];
  const { cards, missingCardCount } = await loadScanPileExportCards(
    scanPileExportCards([
      pileCard("a", "bolt"),
      pileCard("b", "ring", { lang: "ja" }),
      pileCard("c", "gone"),
      pileCard("d", "bolt", { isFoil: true }),
    ]),
    async (resolved, ids) => {
      requests.push([resolved.lang, ids]);
      return new Map(
        ids.filter((id) => id !== "gone").map((id) => [id, { id, name: `catalog ${id}` } as PlayingCard]),
      );
    },
  );
  assert.deepEqual(requests, [["en", ["bolt", "gone"]], ["ja", ["ring"]]]);
  assert.deepEqual(
    cards.map(({ card, isFoil }) => [card.name, card.lang, !!isFoil]),
    [["catalog bolt", "en", false], ["catalog ring", "ja", false], ["catalog bolt", "en", true]],
  );
  assert.equal(missingCardCount, 1);
});
