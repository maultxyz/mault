import type { OrgSettings } from "@magic-vault/shared";

export function exclusiveFoilCheckSettings(
  requested: Required<Pick<OrgSettings, "foilDetectionEnabled" | "foilLightingCheckEnabled">>,
  wasFoilLightingCheckEnabled: boolean,
): Required<Pick<OrgSettings, "foilDetectionEnabled" | "foilLightingCheckEnabled">> {
  if (!requested.foilDetectionEnabled || !requested.foilLightingCheckEnabled) return requested;
  return wasFoilLightingCheckEnabled
    ? { foilDetectionEnabled: true, foilLightingCheckEnabled: false }
    : { foilDetectionEnabled: false, foilLightingCheckEnabled: true };
}
