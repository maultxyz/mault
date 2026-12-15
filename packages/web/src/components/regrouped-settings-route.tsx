import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { REGROUPED_SETTINGS_REDIRECTS } from "@/lib/constants/settings";
import type { RegroupedSettingsRouteProps } from "@/lib/interfaces/settings";
import { Navigate, useLocation } from "react-router-dom";

export function RegroupedSettingsRoute({ legacyPath, children }: RegroupedSettingsRouteProps) {
  const isRegrouped = useFeatureFlag("settingsRegroup");
  const location = useLocation();

  if (isRegrouped) {
    return (
      <Navigate
        to={{ pathname: REGROUPED_SETTINGS_REDIRECTS[legacyPath], search: location.search }}
        replace
      />
    );
  }
  return children;
}
