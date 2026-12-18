import { FOIL_CHECK_SETTING_KEYS } from "./constants/foil-check-settings";
import type { FoilCheckSettings } from "./interfaces/foil-check-settings";

export function exclusiveFoilCheckSettings(
  requested: FoilCheckSettings,
  saved: FoilCheckSettings,
): FoilCheckSettings {
  const requestedKeys = FOIL_CHECK_SETTING_KEYS.filter((key) => requested[key]);
  const keptKey = requestedKeys.find((key) => !saved[key]) ?? requestedKeys[0];
  return {
    foilDetectionEnabled: keptKey === "foilDetectionEnabled",
    foilLightingCheckEnabled: keptKey === "foilLightingCheckEnabled",
    foilGlintCheckEnabled: keptKey === "foilGlintCheckEnabled",
  };
}
