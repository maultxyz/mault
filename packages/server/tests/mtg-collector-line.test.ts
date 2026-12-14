import assert from "node:assert/strict";
import { test } from "node:test";
import {
  identifyScanImage,
  type CardSearchResult,
  type OcrDiagnostics,
  type ScanOrientation,
  PRINTED_LANGUAGE_CODES_BY_GAME_KEY,
} from "@magic-vault/shared";
import {
  collectorLineNumberCandidates,
  extractOcrTokens,
  readsCollectorLineSetCode,
} from "../src/routes/card/shared";

const MTG_LANGUAGE_CODES = PRINTED_LANGUAGE_CODES_BY_GAME_KEY.mtg;
const OLD_FRAME_COPYRIGHT = "& 1993- 2001 Wizards of the Coast Inc. 1";
const M15_FRAME_LINE = "159/274 C\nM21 • FR";

test("an old-frame copyright line reads no collector number or set code", () => {
  assert.deepEqual(collectorLineNumberCandidates(OLD_FRAME_COPYRIGHT), []);
  const tokens = extractOcrTokens(
    `${OLD_FRAME_COPYRIGHT}\r\nIllus. One Con`,
  );
  for (const setCode of ["apc", "inv", "the", "one", "con"]) {
    assert.equal(readsCollectorLineSetCode(setCode, tokens, MTG_LANGUAGE_CODES), false, setCode);
  }
});

test("a modern collector line reads its number and set code", () => {
  assert.deepEqual(collectorLineNumberCandidates(M15_FRAME_LINE), ["159"]);
  assert.deepEqual(collectorLineNumberCandidates("154/249"), ["154"]);
  const tokens = extractOcrTokens(M15_FRAME_LINE);
  assert.equal(readsCollectorLineSetCode("M21", tokens, MTG_LANGUAGE_CODES), true);
  assert.equal(readsCollectorLineSetCode("M12", tokens, MTG_LANGUAGE_CODES), false);
});

function search(
  matches: { cardId: string; distance: number; confidence: number }[],
): CardSearchResult {
  return {
    success: true,
    message: "",
    nearestDistance: matches[0]?.distance ?? null,
    data: matches,
  } as CardSearchResult;
}

const confidentM12 = search([
  { cardId: "m12-154", distance: 0.2, confidence: 0.9555 },
  { cardId: "m21-159", distance: 0.22, confidence: 0.0034 },
]);

function identifyWithText(ocr: OcrDiagnostics) {
  return identifyScanImage({
    checkBothOrientations: false,
    ocrMode: "every-scan",
    search: async (orientation: ScanOrientation) => ({
      orientation,
      result: confidentM12,
      embedding: [1],
    }),
    readText: async (image) => ({
      ...image,
      result: search([{ cardId: "m21-159", distance: 0.22, confidence: 1 }]),
      ocr,
    }),
  });
}

test("an unconfirmed OCR printing never replaces a confident image printing, and the scan is flagged", async () => {
  const outcome = await identifyWithText({
    printingConfirmed: false,
  } as OcrDiagnostics);
  assert.equal(outcome.pick.result.data?.[0].cardId, "m12-154");
  assert.equal(outcome.matchedBy, "embedding");
  assert.equal(outcome.lowConfidenceMatch, true);
});

test("a confirmed collector line still wins over a confident image printing, flagged for review", async () => {
  const outcome = await identifyWithText({
    printingConfirmed: true,
  } as OcrDiagnostics);
  assert.equal(outcome.pick.result.data?.[0].cardId, "m21-159");
  assert.equal(outcome.matchedBy, "ocr");
  assert.equal(outcome.lowConfidenceMatch, true);
});

test("a text pick that looks unlike the scan is used but flagged for review", async () => {
  const unsureImage = search([
    { cardId: "m12-154", distance: 0.2, confidence: 0.5 },
    { cardId: "m21-159", distance: 0.22, confidence: 0.4 },
  ]);
  const identifyUnsure = (textDistance: number) =>
    identifyScanImage({
      checkBothOrientations: false,
      ocrMode: "every-scan",
      search: async (orientation: ScanOrientation) => ({
        orientation,
        result: unsureImage,
        embedding: [1],
      }),
      readText: async (image) => ({
        ...image,
        result: search([{ cardId: "m21-200", distance: textDistance, confidence: 1 }]),
        ocr: { printingConfirmed: true } as OcrDiagnostics,
      }),
    });
  const far = await identifyUnsure(0.45);
  assert.equal(far.pick.result.data?.[0].cardId, "m21-200");
  assert.equal(far.lowConfidenceMatch, true);
  const near = await identifyUnsure(0.25);
  assert.equal(near.lowConfidenceMatch, false);
});
