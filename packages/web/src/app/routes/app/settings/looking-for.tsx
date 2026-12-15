import { useBilling } from "@/features/billing/api/use-billing";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { LookingForSettings } from "@/features/looking-for-list/components/looking-for-settings";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { Navigate } from "react-router-dom";

export default function SettingsLookingForPage() {
  const { billing } = useBilling();
  const isEnabled = useFeatureFlag("lookingForList");

  if (billing && !isEnabled) return <Navigate to={SETTINGS_PATHS.general} replace />;

  return <LookingForSettings />;
}
