import type { FOIL_CHECK_SETTING_KEYS } from "../constants/foil-check-settings";

export type FoilCheckSettings = Record<
  (typeof FOIL_CHECK_SETTING_KEYS)[number],
  boolean
>;
