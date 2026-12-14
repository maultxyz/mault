import assert from "node:assert/strict";
import { test } from "node:test";
import { exclusiveFoilCheckSettings } from "../src/lib/foil-check-settings";

test("either foil check can be on alone, or neither", () => {
  for (const requested of [
    { foilDetectionEnabled: true, foilLightingCheckEnabled: false },
    { foilDetectionEnabled: false, foilLightingCheckEnabled: true },
    { foilDetectionEnabled: false, foilLightingCheckEnabled: false },
  ]) {
    assert.deepEqual(exclusiveFoilCheckSettings(requested, false), requested);
    assert.deepEqual(exclusiveFoilCheckSettings(requested, true), requested);
  }
});

test("turning the lighting check on turns nudging off", () => {
  assert.deepEqual(
    exclusiveFoilCheckSettings({ foilDetectionEnabled: true, foilLightingCheckEnabled: true }, false),
    { foilDetectionEnabled: false, foilLightingCheckEnabled: true },
  );
});

test("turning nudging on while the lighting check was on turns the lighting check off", () => {
  assert.deepEqual(
    exclusiveFoilCheckSettings({ foilDetectionEnabled: true, foilLightingCheckEnabled: true }, true),
    { foilDetectionEnabled: true, foilLightingCheckEnabled: false },
  );
});
