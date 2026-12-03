import { Skeleton } from "@/components/ui/skeleton";
import { useBilling } from "@/features/billing/api/use-billing";
import { MobileSetupGuide } from "@/features/onboarding/components/mobile-setup-guide";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_HOME_PATH } from "@/lib/constants/nav";
import { Navigate } from "react-router-dom";

export default function MobileSetupPage() {
  const isMobile = useIsMobile();
  const { billing, isLoading } = useBilling();
  if (isMobile && isLoading) return <Skeleton className="m-4 h-72 rounded-card" />;
  if (!isMobile || billing?.featureFlags?.mobileSetupGuide !== true) {
    return <Navigate to={MOBILE_HOME_PATH} replace />;
  }
  return <MobileSetupGuide />;
}
