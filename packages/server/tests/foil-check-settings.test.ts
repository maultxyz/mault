import assert from "node:assert/strict";
import { test } from "node:test";
import { exclusiveFoilCheckSettings } from "../src/lib/foil-check-settings";
import { FOIL_CHECK_SETTING_KEYS } from "../src/lib/constants/foil-check-settings";

const NONE = {
  foilDetectionEnabled: false,
  foilLightingCheckEnabled: false,
  foilGlintCheckEnabled: false,
};

test("any foil check can be on alone, or none", () => {
  for (const requested of [NONE, ...FOIL_CHECK_SETTING_KEYS.map((key) => ({ ...NONE, [key]: true }))]) {
    for (const saved of [NONE, ...FOIL_CHECK_SETTING_KEYS.map((key) => ({ ...NONE, [key]: true }))]) {
      assert.deepEqual(exclusiveFoilCheckSettings(requested, saved), requested);
    }
  }
});

test("turning one check on turns off the one that was on", () => {
  for (const savedKey of FOIL_CHECK_SETTING_KEYS) {
    for (const addedKey of FOIL_CHECK_SETTING_KEYS.filter((key) => key !== savedKey)) {
      assert.deepEqual(
        exclusiveFoilCheckSettings(
          { ...NONE, [savedKey]: true, [addedKey]: true },
          { ...NONE, [savedKey]: true },
        ),
        { ...NONE, [addedKey]: true },
      );
    }
  }
});

test("only one check stays on when several are turned on at once", () => {
  const kept = exclusiveFoilCheckSettings(
    { foilDetectionEnabled: true, foilLightingCheckEnabled: true, foilGlintCheckEnabled: true },
    NONE,
  );
  assert.equal(Object.values(kept).filter(Boolean).length, 1);
});
