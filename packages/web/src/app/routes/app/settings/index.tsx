import { OrganizationSettingsHub } from "@/components/organization-settings-hub";
import { SettingsMobileMenu } from "@/components/settings-mobile-menu";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { BILLING_RETURN_PARAM } from "@/lib/constants/settings";
import { Navigate, useLocation } from "react-router-dom";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";

export default function SettingsIndexPage() {
  const location = useLocation();
  const isMobile = useIsMobile();
  const fromCheckout =
    IS_HOSTED_INSTANCE &&
    new URLSearchParams(location.search).has(BILLING_RETURN_PARAM);

  if (!fromCheckout) return isMobile ? <SettingsMobileMenu /> : <OrganizationSettingsHub />;

  return <Navigate to={{ pathname: "billing", search: location.search }} replace />;
}
