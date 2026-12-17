import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createCardSettleTracker,
  createSharpnessBaseline,
  DEFAULT_MIN_SHARPNESS,
  identifyScanImage,
  isPlausibleCardOutline,
  requestIdentifyWithRetries,
  SHARPNESS_BASELINE_MIN_SAMPLES,
  type CardSearchResult,
  type OcrDiagnostics,
  type ScanOrientation,
} from "@magic-vault/shared";

function matches(
  distances: [string, number][],
  uncertain = false,
): CardSearchResult {
  return {
    success: true,
    message: "",
    nearestDistance: distances[0]?.[1] ?? 0.9,
    data: distances.map(([cardId, distance]) => ({
      cardId,
      distance,
      confidence: 0.9,
    })),
    ...(uncertain ? { diagnostics: { reason: "ambiguous" } } : {}),
  } as CardSearchResult;
}

function candidate(orientation: ScanOrientation, result: CardSearchResult) {
  return { orientation, result, embedding: [1] };
}

const sureMatch = matches([
  ["card", 0.2],
  ["other", 0.5],
]);
const unsureMatch = matches(
  [
    ["card", 0.3],
    ["other", 0.31],
  ],
  true,
);

test("the sharpness baseline accepts everything until it has enough samples", () => {
  const baseline = createSharpnessBaseline();
  for (let sample = 1; sample < SHARPNESS_BASELINE_MIN_SAMPLES; sample++) {
    baseline.record(0.2);
    assert.equal(baseline.isSharpEnough(0.01), true);
  }
  baseline.record(0.2);
  assert.equal(baseline.isSharpEnough(0.01), false);
  assert.equal(baseline.isSharpEnough(0.19), true);
  assert.equal(baseline.isSharpEnough(null), true);
});

test("the sharpness baseline never asks for less than the detector minimum and resets", () => {
  const baseline = createSharpnessBaseline();
  for (let sample = 0; sample < SHARPNESS_BASELINE_MIN_SAMPLES; sample++)
    baseline.record(DEFAULT_MIN_SHARPNESS);
  assert.equal(baseline.minimumSharpness(), DEFAULT_MIN_SHARPNESS);
  baseline.reset();
  assert.equal(baseline.minimumSharpness(), null);
});

test("a still but blurry card does not settle until a sharp frame arrives", () => {
  const baseline = createSharpnessBaseline();
  for (let sample = 0; sample < SHARPNESS_BASELINE_MIN_SAMPLES; sample++)
    baseline.record(0.2);
  const tracker = createCardSettleTracker(2, 0.02, baseline);
  const contour = {
    topLeft: { x: 100, y: 100 },
    topRight: { x: 400, y: 100 },
    bottomRight: { x: 400, y: 520 },
    bottomLeft: { x: 100, y: 520 },
  };
  const blurry = { cardPresent: true, contour, frameLongSidePx: 1000, sharpness: 0.05 };
  assert.equal(tracker.observe(blurry, 1000), false);
  assert.equal(tracker.observe(blurry, 1000), false);
  assert.equal(tracker.observe(blurry, 1000), false);
  assert.equal(tracker.observe({ ...blurry, sharpness: 0.2 }, 1000), true);
});

test("card shaped outlines are plausible and skewed or squashed ones are not", () => {
  assert.equal(
    isPlausibleCardOutline([
      { x: 100, y: 100 },
      { x: 400, y: 100 },
      { x: 400, y: 520 },
      { x: 100, y: 520 },
    ]),
    true,
  );
  assert.equal(
    isPlausibleCardOutline([
      { x: 100, y: 100 },
      { x: 400, y: 100 },
      { x: 400, y: 160 },
      { x: 100, y: 160 },
    ]),
    false,
  );
  assert.equal(
    isPlausibleCardOutline([
      { x: 100, y: 100 },
      { x: 400, y: 100 },
      { x: 700, y: 520 },
      { x: 400, y: 520 },
    ]),
    false,
  );
  assert.equal(
    isPlausibleCardOutline([
      { x: 100, y: 100 },
      { x: 400, y: 100 },
      { x: 300, y: 520 },
      { x: 200, y: 520 },
    ]),
    false,
  );
});

test("identify requests use a short first timeout and longer ones on retries", async () => {
  const timeouts: (number | undefined)[] = [];
  const result = await requestIdentifyWithRetries(
    async ({ attempt, timeoutMs }) => {
      timeouts.push(timeoutMs);
      if (attempt < 2) throw new Error("timed out");
      return "matched";
    },
    { timeoutsMs: [3_000, 8_000], retryDelaysMs: { x: 0, y: 0 }, wait: async () => {} },
  );
  assert.equal(result, "matched");
  assert.deepEqual(timeouts, [3_000, 8_000, 8_000]);
});

test("a sure image match routes before an every-scan text read", async () => {
  const events: string[] = [];
  const outcome = await identifyScanImage({
    checkBothOrientations: false,
    ocrMode: "every-scan",
    routesEarlyBeforeEveryScanText: true,
    search: async (orientation, reportImageResult) => {
      const found = candidate(orientation, sureMatch);
      reportImageResult(sureMatch, found);
      return found;
    },
    onImageMatchBeforeText: (early) => {
      events.push(`routed ${early.result.data?.[0]?.cardId}`);
    },
    readText: async (image) => {
      events.push("text read");
      return { ...image, result: sureMatch, ocr: null };
    },
  });
  assert.deepEqual(events, ["routed card", "text read"]);
  assert.equal(outcome.pick.result.data?.[0]?.cardId, "card");
});

test("an unsure image match waits for the every-scan text read", async () => {
  const events: string[] = [];
  await identifyScanImage({
    checkBothOrientations: false,
    ocrMode: "every-scan",
    routesEarlyBeforeEveryScanText: true,
    search: async (orientation, reportImageResult) => {
      const found = candidate(orientation, unsureMatch);
      reportImageResult(unsureMatch, found);
      return found;
    },
    onImageMatchBeforeText: () => {
      events.push("routed");
    },
    readText: async (image) => {
      events.push("text read");
      return { ...image, result: unsureMatch, ocr: null };
    },
  });
  assert.deepEqual(events, ["text read"]);
});

test("every-scan never routes early unless asked to", async () => {
  let routedEarly = false;
  await identifyScanImage({
    checkBothOrientations: false,
    ocrMode: "every-scan",
    search: async (orientation, reportImageResult) => {
      const found = candidate(orientation, sureMatch);
      reportImageResult(sureMatch, found);
      return found;
    },
    onImageMatchBeforeText: () => {
      routedEarly = true;
    },
    readText: async (image) => ({ ...image, result: sureMatch, ocr: null }),
  });
  assert.equal(routedEarly, false);
});

test("an unsure image match is low confidence when text reading is off", async () => {
  const outcome = await identifyScanImage({
    checkBothOrientations: false,
    ocrMode: "off",
    search: async (orientation) => candidate(orientation, unsureMatch),
  });
  assert.equal(outcome.matchedBy, "embedding");
  assert.equal(outcome.lowConfidenceMatch, true);
});

test("an unsure image match is low confidence when the text read finds nothing", async () => {
  const outcome = await identifyScanImage({
    checkBothOrientations: false,
    ocrMode: "when-unsure",
    search: async (orientation) => candidate(orientation, unsureMatch),
    readText: async () => null,
  });
  assert.equal(outcome.lowConfidenceMatch, true);
});

test("an unsure image match the text read agrees with is not low confidence", async () => {
  const outcome = await identifyScanImage({
    checkBothOrientations: false,
    ocrMode: "when-unsure",
    search: async (orientation) => candidate(orientation, unsureMatch),
    readText: async (image) => ({
      ...image,
      result: matches([["card", 0.3]]),
      ocr: { printingConfirmed: true } as OcrDiagnostics,
    }),
  });
  assert.equal(outcome.pick.result.data?.[0]?.cardId, "card");
  assert.equal(outcome.lowConfidenceMatch, false);
});
