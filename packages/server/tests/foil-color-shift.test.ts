import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FOIL_COLOR_SHIFT_LED_PAIR_COUNT,
  FOIL_LIGHTING_ANALYSIS_HEIGHT,
  FOIL_LIGHTING_ANALYSIS_WIDTH,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
  detectFoilFromColorShift,
  evaluateFoilColorShiftSettings,
  foilColorShiftOf,
  foilLightingDetectionCameraExposure,
  foilLightingDetectionSettingsSchema,
  foilLightingSharedCameraExposures,
  ledPairIndex,
  averagedFoilAnalysisPixels,
  measureColorShiftByFramePair,
  measureFoilColorShiftPixels,
  newFoilLightingCalibrationCardSchema,
  optimizeFoilColorShiftSettings,
  resolveScanFoilType,
  type FoilLightingCalibrationSample,
  type FoilLightingDetectionSettings,
  type FoilLightingSingleLedKey,
  type PlayingCard,
  type RgbaImage,
} from "@magic-vault/shared";

type Rgb = [number, number, number];

function cardImage(background: Rgb, patch?: { size: number; color: Rgb }): RgbaImage {
  const width = FOIL_LIGHTING_ANALYSIS_WIDTH;
  const height = FOIL_LIGHTING_ANALYSIS_HEIGHT;
  const data = new Uint8ClampedArray(width * height * 4);
  const patchLeft = Math.floor(width / 2);
  const patchTop = Math.floor(height / 2);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isInPatch =
        patch !== undefined &&
        x >= patchLeft &&
        x < patchLeft + patch.size &&
        y >= patchTop &&
        y < patchTop + patch.size;
      const [red, green, blue] = isInPatch ? patch.color : background;
      data.set([red, green, blue, 255], (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

const UNLIT = cardImage([12, 12, 12]);
const PLAIN_LIT = cardImage([130, 120, 110]);
const SHIMMER_COLORS: Rgb[] = [
  [200, 60, 60],
  [60, 200, 60],
  [60, 60, 200],
];
const EXPOSURE = 156.25;
const SETTINGS: FoilLightingDetectionSettings = {
  litLedKeys: ["led1", "led5", "led6"],
  colorShiftThreshold: 0.02,
};

test("led pair indexes run through every pair once in order", () => {
  const ledCount = FOIL_LIGHTING_SINGLE_LED_KEYS.length;
  const indexes: number[] = [];
  for (let lower = 0; lower < ledCount; lower++) {
    for (let higher = lower + 1; higher < ledCount; higher++) {
      indexes.push(ledPairIndex(lower, higher, ledCount));
    }
  }
  assert.deepEqual(indexes, Array.from({ length: FOIL_COLOR_SHIFT_LED_PAIR_COUNT }, (_, index) => index));
});

test("a card whose colour stays the same under every LED is not foil", () => {
  const detection = detectFoilFromColorShift(
    [PLAIN_LIT, PLAIN_LIT, PLAIN_LIT],
    UNLIT,
    SETTINGS,
  );
  assert.equal(detection?.method, "colorShift");
  assert.equal(detection?.isFoilDetected, false);
  assert.equal(detection?.colorShiftMeasurement?.meanColorShift, 0);
});

test("colour that changes from LED to LED marks the card foil", () => {
  const detection = detectFoilFromColorShift(
    SHIMMER_COLORS.map((color) => cardImage([130, 120, 110], { size: 120, color })),
    UNLIT,
    SETTINGS,
  );
  assert.equal(detection?.isFoilDetected, true);
  assert.ok((detection?.foilScore ?? 0) > 1);
});

test("fully blown-out pixels carry no weight in the colour shift", () => {
  const blownOut = cardImage([130, 120, 110], { size: 120, color: [255, 255, 255] });
  const detection = detectFoilFromColorShift(
    [blownOut, PLAIN_LIT, blownOut],
    UNLIT,
    SETTINGS,
  );
  assert.equal(detection?.colorShiftMeasurement?.meanColorShift, 0);
  assert.equal(detection?.isFoilDetected, false);
});

test("colour shift fades smoothly as pixels near clipping, with no brightness cutoff", () => {
  const shimmerAt = (level: number) =>
    detectFoilFromColorShift(
      [
        cardImage([130, 120, 110], { size: 120, color: [level, 60, 60] }),
        cardImage([130, 120, 110], { size: 120, color: [60, level, 60] }),
        cardImage([130, 120, 110], { size: 120, color: [60, 60, level] }),
      ],
      UNLIT,
      SETTINGS,
    )?.colorShiftMeasurement?.meanColorShift ?? 0;
  const belowOldCutoff = shimmerAt(249);
  const aboveOldCutoff = shimmerAt(250);
  assert.ok(belowOldCutoff > 0);
  assert.ok(aboveOldCutoff > 0);
  assert.ok(aboveOldCutoff / belowOldCutoff > 0.7);
  assert.ok(shimmerAt(200) > aboveOldCutoff);
});

test("the check needs two lit frames", () => {
  assert.equal(detectFoilFromColorShift([PLAIN_LIT], UNLIT, SETTINGS), null);
});

test("a calibration profile gives the same score as measuring the chosen LEDs directly", () => {
  const frames = FOIL_LIGHTING_SINGLE_LED_KEYS.map((_, index) =>
    cardImage([130, 120, 110], { size: 80, color: SHIMMER_COLORS[index % 3] }),
  );
  const profile = { colorShiftByLedPair: measureColorShiftByFramePair(frames, UNLIT) ?? [] };
  const chosen = [0, 1, 4];
  const direct = detectFoilFromColorShift(
    chosen.map((index) => frames[index]),
    UNLIT,
    SETTINGS,
  );
  const fromProfile = foilColorShiftOf(
    profile,
    chosen.map((index) => FOIL_LIGHTING_SINGLE_LED_KEYS[index]),
  );
  assert.ok(Math.abs((fromProfile ?? 0) - (direct?.colorShiftMeasurement?.meanColorShift ?? -1)) < 1e-9);
});

function pairShifts(shiftOf: (lower: FoilLightingSingleLedKey, higher: FoilLightingSingleLedKey) => number): number[] {
  const shifts: number[] = [];
  FOIL_LIGHTING_SINGLE_LED_KEYS.forEach((lower, lowerIndex) => {
    FOIL_LIGHTING_SINGLE_LED_KEYS.slice(lowerIndex + 1).forEach((higher) => {
      shifts.push(shiftOf(lower, higher));
    });
  });
  return shifts;
}

function sample(
  isFoil: boolean,
  shiftsByExposure: Record<number, number | number[]>,
): FoilLightingCalibrationSample {
  return {
    isFoil,
    profilesByCameraExposure: Object.entries(shiftsByExposure).map(([cameraExposure, shifts]) => ({
      cameraExposure: Number(cameraExposure),
      profile: {
        colorShiftByLedPair: Array.isArray(shifts)
          ? shifts
          : Array(FOIL_COLOR_SHIFT_LED_PAIR_COUNT).fill(shifts),
      },
    })),
  };
}

test("calibration picks a colour shift threshold between plain and foil cards", () => {
  const samples = [
    ...[0.05, 0.06, 0.07, 0.08].map((shift) => sample(true, { [EXPOSURE]: shift })),
    ...[0.005, 0.006, 0.007, 0.008].map((shift) => sample(false, { [EXPOSURE]: shift })),
  ];
  const result = optimizeFoilColorShiftSettings(samples);
  assert.ok(result);
  assert.ok(result.settings.colorShiftThreshold > 0.008);
  assert.ok(result.settings.colorShiftThreshold < 0.05);
  assert.equal(result.evaluation.missedFoilCount, 0);
  assert.equal(result.evaluation.falseFoilCount, 0);
  assert.equal(result.settings.cameraExposure, EXPOSURE);
  assert.ok(foilLightingDetectionSettingsSchema.safeParse(result.settings).success);
});

test("calibration leaves out the LEDs that make plain cards change colour", () => {
  const touchesBackLeds = (lower: string, higher: string) =>
    lower === "led7" || lower === "led8" || higher === "led7" || higher === "led8";
  const samples = [
    ...[0.05, 0.06, 0.07].map((shift) =>
      sample(true, { [EXPOSURE]: pairShifts((lower, higher) => (touchesBackLeds(lower, higher) ? 0.06 : shift)) }),
    ),
    ...[0.005, 0.006, 0.007].map((shift) =>
      sample(false, { [EXPOSURE]: pairShifts((lower, higher) => (touchesBackLeds(lower, higher) ? 0.2 : shift)) }),
    ),
  ];
  const result = optimizeFoilColorShiftSettings(samples);
  assert.ok(result);
  assert.ok(!result.settings.litLedKeys.includes("led7"));
  assert.ok(!result.settings.litLedKeys.includes("led8"));
  assert.equal(result.evaluation.falseFoilCount, 0);
});

test("calibration picks the camera exposure where the stacks separate", () => {
  const samples = [
    ...[0.05, 0.06, 0.07].map((shift) => sample(true, { 156.25: 0.006, 625: shift })),
    ...[0.005, 0.006, 0.007].map((shift) => sample(false, { 156.25: shift, 625: shift })),
  ];
  const result = optimizeFoilColorShiftSettings(samples);
  assert.ok(result);
  assert.equal(result.settings.cameraExposure, 625);
  assert.equal(result.evaluation.missedFoilCount, 0);
  assert.equal(evaluateFoilColorShiftSettings(samples, result.settings, 156.25)?.missedFoilCount, 3);
  assert.equal(evaluateFoilColorShiftSettings(samples, result.settings, 312.5), null);
});

test("calibration needs enough cards of each kind", () => {
  assert.equal(
    optimizeFoilColorShiftSettings([sample(true, { [EXPOSURE]: 0.05 }), sample(false, { [EXPOSURE]: 0.005 })]),
    null,
  );
});

test("evaluation counts missed foil and false foil cards", () => {
  const samples = [
    sample(true, { [EXPOSURE]: 0.05 }),
    sample(true, { [EXPOSURE]: 0.01 }),
    sample(false, { [EXPOSURE]: 0.03 }),
  ];
  assert.deepEqual(evaluateFoilColorShiftSettings(samples, SETTINGS, EXPOSURE), {
    foilCardCount: 2,
    nonFoilCardCount: 1,
    missedFoilCount: 1,
    falseFoilCount: 1,
    lowestFoilColorShift: 0.01,
    highestNonFoilColorShift: 0.03,
  });
});

test("only exposures every card was measured at are shared", () => {
  assert.deepEqual(
    foilLightingSharedCameraExposures([
      sample(true, { 1250: 0.05, 625: 0.05, 312.5: 0.05 }),
      sample(true, { 625: 0.05, 1250: 0.05 }),
    ]),
    [625, 1250],
  );
  assert.deepEqual(
    foilLightingSharedCameraExposures([sample(true, { 625: 0.05 }), sample(true, { 1250: 0.05 })]),
    [],
  );
});

test("the detection exposure is the saved one, else the scan exposure capped", () => {
  assert.equal(foilLightingDetectionCameraExposure(null, 400), 156.25);
  assert.equal(foilLightingDetectionCameraExposure(SETTINGS, 100), 100);
  assert.equal(foilLightingDetectionCameraExposure({ ...SETTINGS, cameraExposure: 625 }, 100), 625);
});

test("stored settings need a colour shift threshold and at least two distinct LEDs", () => {
  assert.equal(foilLightingDetectionSettingsSchema.safeParse(SETTINGS).success, true);
  for (const invalid of [
    { ...SETTINGS, litLedKeys: ["led1"] },
    { ...SETTINGS, litLedKeys: ["led1", "led1"] },
    { litLedKeys: SETTINGS.litLedKeys },
  ])
    assert.equal(foilLightingDetectionSettingsSchema.safeParse(invalid).success, false);
});

test("a kept calibration card must carry colour shifts for every LED pair and a JPEG photo", () => {
  const card = {
    cardNumber: 1,
    thumbnailUrl: "data:image/jpeg;base64,AAAA",
    ...sample(true, { [EXPOSURE]: 0.05 }),
  };
  assert.equal(newFoilLightingCalibrationCardSchema.safeParse(card).success, true);
  assert.equal(newFoilLightingCalibrationCardSchema.safeParse({ ...card, thumbnailUrl: null }).success, true);
  assert.equal(newFoilLightingCalibrationCardSchema.safeParse({ ...card, colorShiftMapUrl: card.thumbnailUrl }).success, true);
  for (const invalid of [
    { ...card, colorShiftMapUrl: "https://example.com/map.jpg" },
    { ...card, thumbnailUrl: "https://example.com/card.jpg" },
    { ...card, profilesByCameraExposure: [] },
    { ...card, ...sample(true, { [EXPOSURE]: [0.05] }) },
    {
      ...card,
      profilesByCameraExposure: [
        { cameraExposure: EXPOSURE, profile: { facePixelCount: 10 } },
      ],
    },
  ])
    assert.equal(newFoilLightingCalibrationCardSchema.safeParse(invalid).success, false);
});

test("only a colour shift result marks the saved card foil", () => {
  const card = { name: "Test" } as PlayingCard;
  const foilTypeFor = (method: "colorShift" | "nudge") =>
    resolveScanFoilType({
      card,
      sessionFoilType: null,
      foilDetection: { method, isFoilDetected: true },
      fallbackFoilTypes: [],
      gameKey: "pokemon",
      isLightingFoilDetectionEnabled: true,
      isFoilStarDetectionEnabled: false,
    });
  assert.notEqual(foilTypeFor("colorShift"), null);
  assert.equal(foilTypeFor("nudge"), null);
});

test("evening out the tint ignores a color change shared by the whole card, but keeps a local one", () => {
  const pixels = (image: RgbaImage) => averagedFoilAnalysisPixels([image]);
  const shiftOf = (frames: RgbaImage[], method: "standard" | "evenTint") =>
    measureFoilColorShiftPixels(frames.map(pixels), pixels(UNLIT), method)!.pairShifts[0];
  const tinted = [cardImage([130, 120, 110]), cardImage([110, 120, 130])];
  assert.ok(shiftOf(tinted, "standard") > 0.05);
  assert.ok(shiftOf(tinted, "evenTint") < 0.001);
  const local = [
    cardImage([130, 120, 110], { size: 80, color: [200, 60, 60] }),
    cardImage([130, 120, 110], { size: 80, color: [60, 200, 60] }),
  ];
  assert.ok(shiftOf(local, "evenTint") > shiftOf(local, "standard") * 0.5);
});

test("fading dark areas makes a color change in dark artwork count for less", () => {
  const pixels = (image: RgbaImage) => averagedFoilAnalysisPixels([image]);
  const frames = [
    cardImage([130, 120, 110], { size: 100, color: [24, 14, 14] }),
    cardImage([130, 120, 110], { size: 100, color: [14, 14, 24] }),
  ].map(pixels);
  const shiftOf = (method: "standard" | "darkFade") =>
    measureFoilColorShiftPixels(frames, pixels(UNLIT), method)!.pairShifts[0];
  assert.ok(shiftOf("darkFade") < shiftOf("standard") / 2);
});
