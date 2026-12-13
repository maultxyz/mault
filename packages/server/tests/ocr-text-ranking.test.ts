import assert from "node:assert/strict";
import { test } from "node:test";
import {
  needsTextSearch,
  printingMarksSettleCloseMatches,
  type CardSearchResult,
  type OcrReadout,
  type PrintingMarkMatch,
} from "@magic-vault/shared";
import { buildCardMatchSegment } from "../src/lib/card-match-search";
import { MILO_EMBEDDING_DIM } from "../src/lib/constants/card-search";
import { findCardMatchesByTextInSegments } from "../src/routes/card/shared";
import type { CardMatchSourceRow } from "../src/lib/interfaces/card-match-index";

function printing(
  cardId: string,
  setCode: string,
  collectorNumber: string,
  { rarePrinting = false, artOffset = 0, name = "Lightning Bolt" } = {},
): CardMatchSourceRow {
  const embedding = new Float32Array(MILO_EMBEDDING_DIM).fill(1);
  embedding[0] = 1 + artOffset;
  return {
    cardId,
    name,
    setCode,
    collectorNumber,
    rarePrinting,
    promoPrinting: rarePrinting,
    embedding,
    backEmbedding: null,
  };
}

function readText(rows: CardMatchSourceRow[], readout: OcrReadout) {
  return findCardMatchesByTextInSegments(
    [buildCardMatchSegment("mtg", "en", rows)],
    {
      gameKey: "mtg",
      lang: "en",
      matchAllLanguages: false,
      embeddings: { embedding: Array.from(new Float32Array(MILO_EMBEDDING_DIM).fill(1)) },
      readout,
      printingMarkGrids: null,
    },
  );
}

function collectorLine(number: string, setCode: string): OcrReadout {
  return {
    name: "Lightning Bolt",
    setLine: `${number}\n${setCode} • EN JOHN AVON`,
    number,
    language: `${setCode} • EN`,
  };
}

test("a List copy reads the same collector line as its original, so text alone confirms neither", async () => {
  const result = await readText(
    [
      printing("clb-187", "clb", "187"),
      printing("plst-clb-187", "plst", "CLB-187", { rarePrinting: true }),
    ],
    collectorLine("U 0187", "CLB"),
  );
  assert.deepEqual(result.data?.map((match) => match.cardId), ["clb-187", "plst-clb-187"]);
  assert.equal(result.ocr.printingConfirmed, false);
  assert.equal(result.printingMarks?.skipped, "noScanAreas");
});

test("a card with no List copy is still confirmed by its collector line", async () => {
  const result = await readText(
    [printing("clb-187", "clb", "187"), printing("m10-146", "m10", "146")],
    collectorLine("U 0187", "CLB"),
  );
  assert.equal(result.data?.[0].cardId, "clb-187");
  assert.equal(result.ocr.printingConfirmed, true);
});

test("a promo read by its lettered number wins over the regular printing the set code names", async () => {
  const result = await readText(
    [
      printing("mkm-123", "mkm", "123"),
      printing("pmkm-123p", "pmkm", "123p", { rarePrinting: true }),
    ],
    collectorLine("R 0123 P", "MKM"),
  );
  assert.equal(result.data?.[0].cardId, "pmkm-123p");
  assert.equal(result.ocr.printingConfirmed, true);
});

test("the printing the collector line names is found among more printings than the name shortlist", async () => {
  const reprints = Array.from({ length: 70 }, (_, index) =>
    printing(`r${index}-1`, `r${index}`, "1", { artOffset: index / 1000 }),
  );
  const result = await readText(
    [...reprints, printing("m10-146", "m10", "146", { artOffset: 3 })],
    collectorLine("C 0146", "M10"),
  );
  assert.equal(result.data?.[0].cardId, "m10-146");
  assert.equal(result.ocr.printingConfirmed, true);
});

function marks(overrides: Partial<PrintingMarkMatch>): PrintingMarkMatch {
  return {
    cardId: null,
    replacedCardId: "clb-187",
    evidence: 0,
    confirmed: false,
    candidates: [],
    ...overrides,
  };
}

function imageResult(
  cardIds: string[],
  printingMarks: PrintingMarkMatch,
  runnerUpDistance = 0.21,
): CardSearchResult {
  return {
    success: true,
    message: "",
    nearestDistance: 0.2,
    data: cardIds.map((cardId, index) => ({
      cardId,
      distance: index === 0 ? 0.2 : runnerUpDistance,
      confidence: 0.5,
    })),
    printingMarks,
  } as CardSearchResult;
}

test("a List icon confirmed by the set symbol area settles the scan without reading text", () => {
  const listCopy = imageResult(
    ["plst-clb-187", "clb-187"],
    marks({
      cardId: "plst-clb-187",
      evidence: 0.9,
      confirmed: true,
      candidates: [{ cardId: "plst-clb-187", evidence: 0.9, areas: {} }],
    }),
  );
  assert.equal(printingMarksSettleCloseMatches(listCopy), true);
  assert.equal(needsTextSearch(listCopy), false);
});

test("an original whose List copy the marks clearly reject skips the text read", () => {
  const original = imageResult(
    ["clb-187", "plst-clb-187"],
    marks({ candidates: [{ cardId: "plst-clb-187", evidence: -0.8, areas: {} }] }),
  );
  assert.equal(needsTextSearch(original), false);
});

test("marks that leave a close printing unsettled still read the text", () => {
  const weakRejection = imageResult(
    ["clb-187", "plst-clb-187"],
    marks({ candidates: [{ cardId: "plst-clb-187", evidence: -0.3, areas: {} }] }),
  );
  assert.equal(needsTextSearch(weakRejection), true);

  const otherCardClose = imageResult(
    ["clb-187", "plst-clb-187", "other-card"],
    marks({ candidates: [{ cardId: "plst-clb-187", evidence: -0.8, areas: {} }] }),
  );
  assert.equal(needsTextSearch(otherCardClose), true);

  const unconfirmedWinner = imageResult(
    ["plst-clb-187", "clb-187"],
    marks({
      cardId: "plst-clb-187",
      evidence: 0.4,
      candidates: [{ cardId: "plst-clb-187", evidence: 0.4, areas: {} }],
    }),
  );
  assert.equal(needsTextSearch(unconfirmedWinner), true);
});
