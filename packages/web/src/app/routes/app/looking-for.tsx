import { useBilling } from "@/features/billing/api/use-billing";
import { useLookingForPageEnabled } from "@/features/looking-for-list/api/use-looking-for-page-enabled";
import { LookingForPageContent } from "@/features/looking-for-list/components/looking-for-page-content";
import { HOME_PATH } from "@/lib/constants/nav";
import { Navigate } from "react-router-dom";

export default function LookingForPage() {
  const { billing } = useBilling();
  const isEnabled = useLookingForPageEnabled();

  if (billing && !isEnabled) return <Navigate to={HOME_PATH} replace />;

  return <LookingForPageContent />;
}
