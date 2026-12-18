import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FOIL_GLINT_ANALYSIS_HEIGHT,
  FOIL_GLINT_ANALYSIS_WIDTH,
  FOIL_GLINT_CALIBRATION_MIN_SHARE_THRESHOLD,
  FOIL_GLINT_DEFAULT_DETECTION_SETTINGS,
  FOIL_GLINT_SINGLE_LED_KEYS,
  detectFoilFromGlints,
  evaluateFoilGlintSettings,
  foilGlintCardProfile,
  foilGlintDetectionCameraExposure,
  foilGlintDetectionSettingsSchema,
  foilGlintGlintShare,
  foilGlintSharedCameraExposures,
  newFoilGlintCalibrationCardSchema,
  optimizeFoilGlintSettings,
  type FoilGlintCalibrationSample,
  type RgbaImage,
} from "@magic-vault/shared";

type Rgb = [number, number, number];

function cardImage(background: Rgb, patch?: { size: number; color: Rgb }): RgbaImage {
  const width = FOIL_GLINT_ANALYSIS_WIDTH;
  const height = FOIL_GLINT_ANALYSIS_HEIGHT;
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
const WHITE: Rgb = [255, 255, 255];

function profileWithGlints(glintSizeByLedNumber: Record<number, number>) {
  const frames = FOIL_GLINT_SINGLE_LED_KEYS.map((_, ledIndex) => {
    const size = glintSizeByLedNumber[ledIndex + 1];
    return size ? cardImage([130, 120, 110], { size, color: WHITE }) : PLAIN_LIT;
  });
  const profile = foilGlintCardProfile(frames, UNLIT);
  assert.ok(profile);
  return profile;
}

const EXPOSURE = 156.25;

function sampleAt(
  isFoil: boolean,
  glintSizeByLedNumber: Record<number, number>,
): FoilGlintCalibrationSample {
  return {
    isFoil,
    profilesByCameraExposure: [
      { cameraExposure: EXPOSURE, profile: profileWithGlints(glintSizeByLedNumber) },
    ],
  };
}

test("the card profile counts the same glints as the detection", () => {
  const frames = FOIL_GLINT_SINGLE_LED_KEYS.map((_, ledIndex) =>
    ledIndex === 4 ? cardImage([130, 120, 110], { size: 20, color: WHITE }) : PLAIN_LIT,
  );
  const profile = foilGlintCardProfile(frames, UNLIT);
  assert.ok(profile);
  const settings = FOIL_GLINT_DEFAULT_DETECTION_SETTINGS;
  const detection = detectFoilFromGlints(
    settings.litLedKeys.map((key) => frames[FOIL_GLINT_SINGLE_LED_KEYS.indexOf(key)]),
    UNLIT,
    settings,
  );
  assert.equal(
    foilGlintGlintShare(profile, settings),
    detection?.glintMeasurement?.glintShare,
  );
});

test("glints over a pale unlit area count only above its unlit level", () => {
  const paleUnlit = cardImage([12, 12, 12], { size: 20, color: [190, 190, 190] });
  const frames = FOIL_GLINT_SINGLE_LED_KEYS.map(() =>
    cardImage([130, 120, 110], { size: 20, color: WHITE }),
  );
  const profile = foilGlintCardProfile(frames, paleUnlit);
  assert.ok(profile);
  const share = (glintMaxUnlitLevel: number) =>
    foilGlintGlintShare(profile, {
      ...FOIL_GLINT_DEFAULT_DETECTION_SETTINGS,
      glintMaxUnlitLevel,
    });
  assert.equal(share(180), 0);
  assert.ok((share(200) ?? 0) > 0);
});

test("settings off the calibration grid cannot be evaluated from a profile", () => {
  const profile = profileWithGlints({});
  assert.equal(
    foilGlintGlintShare(profile, {
      ...FOIL_GLINT_DEFAULT_DETECTION_SETTINGS,
      glintMaxUnlitLevel: 161,
    }),
    null,
  );
});

test("the optimizer picks the LEDs that separate foil from glossy non-foil cards", () => {
  const samples: FoilGlintCalibrationSample[] = [
    ...[10, 12, 14, 16].map((size) => sampleAt(true, { 2: size, 3: size })),
    ...[0, 2, 4, 6].map((size) =>
      sampleAt(false, size ? { 7: 30, 8: 30, 2: size } : { 7: 30 }),
    ),
  ];
  const result = optimizeFoilGlintSettings(samples);
  assert.ok(result);
  assert.equal(result.evaluation.missedFoilCount, 0);
  assert.equal(result.evaluation.falseFoilCount, 0);
  assert.ok(!result.settings.litLedKeys.includes("led7"));
  assert.ok(!result.settings.litLedKeys.includes("led8"));
  assert.ok(
    result.settings.litLedKeys.includes("led2") ||
      result.settings.litLedKeys.includes("led3"),
  );
  assert.ok(
    result.evaluation.lowestFoilGlintShare > result.settings.glintShareThreshold,
  );
  assert.ok(
    result.evaluation.highestNonFoilGlintShare < result.settings.glintShareThreshold,
  );
  assert.equal(result.settings.cameraExposure, EXPOSURE);
  assert.ok(foilGlintDetectionSettingsSchema.safeParse(result.settings).success);
});

test("the optimizer picks the camera exposure where the stacks separate", () => {
  const sampleOverExposures = (
    isFoil: boolean,
    glintsByExposure: Record<number, Record<number, number>>,
  ): FoilGlintCalibrationSample => ({
    isFoil,
    profilesByCameraExposure: Object.entries(glintsByExposure).map(
      ([cameraExposure, glints]) => ({
        cameraExposure: Number(cameraExposure),
        profile: profileWithGlints(glints),
      }),
    ),
  });
  const samples = [
    ...[10, 12, 14].map((size) =>
      sampleOverExposures(true, { 156.25: {}, 625: { 1: size, 5: size } }),
    ),
    ...[0, 1, 2].map(() =>
      sampleOverExposures(false, { 156.25: {}, 625: {} }),
    ),
  ];
  const result = optimizeFoilGlintSettings(samples);
  assert.ok(result);
  assert.equal(result.settings.cameraExposure, 625);
  assert.equal(result.evaluation.missedFoilCount, 0);
  assert.deepEqual(
    evaluateFoilGlintSettings(samples, result.settings, 156.25)?.missedFoilCount,
    3,
  );
  assert.equal(
    evaluateFoilGlintSettings(samples, result.settings, 312.5),
    null,
  );
});

test("the detection exposure is the saved one, else the scan exposure capped", () => {
  const settings = FOIL_GLINT_DEFAULT_DETECTION_SETTINGS;
  assert.equal(foilGlintDetectionCameraExposure(null, 400), 156.25);
  assert.equal(foilGlintDetectionCameraExposure(settings, 100), 100);
  assert.equal(
    foilGlintDetectionCameraExposure({ ...settings, cameraExposure: 625 }, 100),
    625,
  );
});

test("the optimizer never recommends a threshold a few noisy pixels can reach", () => {
  const samples = [
    ...[1, 12, 14, 16].map((size) => sampleAt(true, { 1: size, 5: size })),
    ...[0, 0, 0].map(() => sampleAt(false, {})),
  ];
  const result = optimizeFoilGlintSettings(samples);
  assert.ok(result);
  assert.ok(
    result.settings.glintShareThreshold >= FOIL_GLINT_CALIBRATION_MIN_SHARE_THRESHOLD,
  );
  assert.equal(result.evaluation.missedFoilCount, 1);
  assert.equal(result.evaluation.falseFoilCount, 0);
});

test("the optimizer leaves room above non-foil cards when the foils are far brighter", () => {
  const samples = [
    ...[8, 30, 32, 34, 36, 38, 40, 42, 44, 46].map((size) => sampleAt(true, { 1: size, 5: size })),
    ...[5, 5, 6, 6, 6, 6, 7, 7, 7, 7].map((size) => sampleAt(false, { 1: size, 5: size })),
  ];
  const result = optimizeFoilGlintSettings(samples);
  assert.ok(result);
  assert.ok(
    result.settings.glintShareThreshold >
      2 * result.evaluation.highestNonFoilGlintShare,
  );
  assert.equal(result.evaluation.missedFoilCount, 1);
});

test("only exposures every card was measured at are shared", () => {
  const card = sampleAt(true, { 1: 12 });
  const cardAt = (...cameraExposures: number[]) => ({
    ...card,
    profilesByCameraExposure: cameraExposures.map((cameraExposure) => ({
      cameraExposure,
      profile: card.profilesByCameraExposure[0].profile,
    })),
  });
  assert.deepEqual(
    foilGlintSharedCameraExposures([cardAt(1250, 625, 312.5), cardAt(625, 1250)]),
    [625, 1250],
  );
  assert.deepEqual(foilGlintSharedCameraExposures([cardAt(625), cardAt(1250)]), []);
});

test("a kept calibration card must carry a full profile and a JPEG photo", () => {
  const card = {
    cardNumber: 1,
    thumbnailUrl: "data:image/jpeg;base64,AAAA",
    ...sampleAt(true, { 1: 12 }),
  };
  assert.equal(newFoilGlintCalibrationCardSchema.safeParse(card).success, true);
  assert.equal(
    newFoilGlintCalibrationCardSchema.safeParse({ ...card, thumbnailUrl: null }).success,
    true,
  );
  for (const invalid of [
    { ...card, thumbnailUrl: "https://example.com/card.jpg" },
    { ...card, profilesByCameraExposure: [] },
    {
      ...card,
      profilesByCameraExposure: [
        { cameraExposure: EXPOSURE, profile: { facePixelCount: 10, glintCountsByLed: [[[1]]] } },
      ],
    },
  ])
    assert.equal(newFoilGlintCalibrationCardSchema.safeParse(invalid).success, false);
});

test("the optimizer needs enough cards of each kind", () => {
  const samples: FoilGlintCalibrationSample[] = [
    sampleAt(true, { 1: 12 }),
    sampleAt(false, {}),
  ];
  assert.equal(optimizeFoilGlintSettings(samples), null);
});

test("evaluation counts missed foil and false foil cards", () => {
  const samples: FoilGlintCalibrationSample[] = [
    sampleAt(true, { 1: 20 }),
    sampleAt(true, {}),
    sampleAt(false, { 5: 20 }),
  ];
  assert.deepEqual(
    evaluateFoilGlintSettings(
      samples,
      FOIL_GLINT_DEFAULT_DETECTION_SETTINGS,
      EXPOSURE,
    ),
    {
      foilCardCount: 2,
      nonFoilCardCount: 1,
      missedFoilCount: 1,
      falseFoilCount: 1,
      lowestFoilGlintShare: 0,
      highestNonFoilGlintShare:
        foilGlintGlintShare(
          samples[2].profilesByCameraExposure[0].profile,
          FOIL_GLINT_DEFAULT_DETECTION_SETTINGS,
        ),
    },
  );
});

test("stored settings need at least two distinct LEDs", () => {
  const settings = FOIL_GLINT_DEFAULT_DETECTION_SETTINGS;
  assert.equal(
    foilGlintDetectionSettingsSchema.safeParse({ ...settings, litLedKeys: ["led1"] })
      .success,
    false,
  );
  assert.equal(
    foilGlintDetectionSettingsSchema.safeParse({
      ...settings,
      litLedKeys: ["led1", "led1"],
    }).success,
    false,
  );
  assert.equal(foilGlintDetectionSettingsSchema.safeParse(settings).success, true);
});
