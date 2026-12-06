import { SettingsSections } from "@/components/settings-section";
import { BillingSettings } from "@/features/billing/components/billing-settings";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { Navigate } from "react-router-dom";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";

export default function SettingsBillingPage() {
  if (!IS_HOSTED_INSTANCE) {
    return <Navigate to={SETTINGS_PATHS.general} replace />;
  }

  return (
    <SettingsSections>
      <BillingSettings />
    </SettingsSections>
  );
}
