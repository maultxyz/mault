import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { isTourCompleted } from "@/features/onboarding/lib/tour-storage";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_SETUP_PATH } from "@/lib/constants/nav";
import { MOBILE_SETUP_COMPLETED_KEY } from "@/lib/constants/storage-keys";
import { shouldAutoStartMobileSetup } from "@magic-vault/shared";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

export function useMobileSetupAutoStart(organizationCardCount: number | null) {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const isEnabled = useFeatureFlag("mobileSetupGuide");
  const hasOpenedSetupGuide = useRef(false);

  useEffect(() => {
    if (hasOpenedSetupGuide.current || !isMobile) return;
    if (
      !shouldAutoStartMobileSetup({
        isEnabled,
        hasCompletedSetup: isTourCompleted(MOBILE_SETUP_COMPLETED_KEY),
        organizationCardCount,
      })
    ) {
      return;
    }
    hasOpenedSetupGuide.current = true;
    navigate(MOBILE_SETUP_PATH);
  }, [isEnabled, isMobile, navigate, organizationCardCount]);
}
