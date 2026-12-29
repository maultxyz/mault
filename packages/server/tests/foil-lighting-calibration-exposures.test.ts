import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FOIL_COLOR_SHIFT_LED_PAIR_COUNT,
  comparableFoilLightingSamples,
  evaluateFoilColorShiftSettings,
  isMeasuredWithFramesPerLed,
  narrowedFoilLightingCameraExposures,
  optimizeFoilColorShiftSettings,
  type FoilLightingCalibrationSample,
} from "@magic-vault/shared";

const sample = (
  isFoil: boolean,
  shiftByExposure: Record<number, number>,
): FoilLightingCalibrationSample => ({
  isFoil,
  profilesByCameraExposure: Object.entries(shiftByExposure).map(([exposure, shift]) => ({
    cameraExposure: Number(exposure),
    profile: { colorShiftByLedPair: Array(FOIL_COLOR_SHIFT_LED_PAIR_COUNT).fill(shift) },
  })),
});
const cards = (count: number, isFoil: boolean, shifts: Record<number, number>) =>
  Array.from({ length: count }, () => sample(isFoil, shifts));
const FOIL = { 100: 0.1, 200: 0.05, 400: 0.03, 800: 0.025 };
const NON_FOIL = { 100: 0.02, 200: 0.02, 400: 0.02, 800: 0.02 };

test("every exposure is measured until there are enough cards of each kind", () => {
  assert.equal(narrowedFoilLightingCameraExposures([]), null);
  assert.equal(
    narrowedFoilLightingCameraExposures([...cards(20, true, FOIL), ...cards(4, false, NON_FOIL)]),
    null,
  );
});

test("then only the two that tell the stacks apart best, the recommended one included", () => {
  const samples = [...cards(5, true, FOIL), ...cards(5, false, NON_FOIL)];
  assert.deepEqual(narrowedFoilLightingCameraExposures(samples), [100, 200]);
  assert.equal(optimizeFoilColorShiftSettings(samples)?.settings.cameraExposure, 100);
  const later = [...samples, sample(true, { 100: 0.1, 200: 0.05 })];
  assert.deepEqual(narrowedFoilLightingCameraExposures(later), [100, 200]);
});

test("reused cards are only those measured at an exposure this calibration has too", () => {
  const own = cards(1, true, { 200: 0.05, 400: 0.03 });
  const usable = sample(false, { 200: 0.02 });
  const other = sample(false, { 100: 0.02 });
  assert.deepEqual(comparableFoilLightingSamples(own, [usable, other]), [usable]);
  assert.deepEqual(comparableFoilLightingSamples(own, [other]), []);
});

test("without own cards the exposure with the most complete pair of stacks wins", () => {
  const manyFoils = cards(9, true, { 100: 0.1 });
  const pair = [...cards(3, true, { 200: 0.05 }), ...cards(3, false, { 200: 0.02 })];
  assert.deepEqual(comparableFoilLightingSamples([], [...manyFoils, ...pair]), pair);
  assert.deepEqual(comparableFoilLightingSamples([], []), []);
});

test("averaged readings are never judged by single-photo settings", () => {
  const single = [...cards(5, true, FOIL), ...cards(5, false, NON_FOIL)];
  const averaged = single.map((card) => ({
    ...card,
    profilesByCameraExposure: card.profilesByCameraExposure.map((entry) => ({ ...entry, framesPerLed: 4 })),
  }));
  const settings = optimizeFoilColorShiftSettings(averaged)!.settings;
  assert.equal(settings.framesPerLed, 4);
  assert.equal(optimizeFoilColorShiftSettings(single)!.settings.framesPerLed, undefined);
  assert.equal(evaluateFoilColorShiftSettings(single, settings, 100), null);
  assert.ok(evaluateFoilColorShiftSettings(averaged, settings, 100));
  assert.equal(isMeasuredWithFramesPerLed(averaged[0], 4), true);
  assert.equal(isMeasuredWithFramesPerLed(single[0], 4), false);
});
