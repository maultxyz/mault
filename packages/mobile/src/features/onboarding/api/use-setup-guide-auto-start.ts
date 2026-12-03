import { shouldAutoStartMobileSetup } from "@magic-vault/shared";
import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { useSetupGuideEnabled } from "@/features/onboarding/api/use-setup-guide-enabled";
import { hasCompletedSetupGuide } from "@/features/onboarding/lib/setup-guide-storage";
import { SETUP_GUIDE_PATH } from "@/lib/constants/onboarding";

export function useSetupGuideAutoStart(organizationCardCount: number | null, isScreenFocused: boolean): void {
  const isEnabled = useSetupGuideEnabled();
  const hasOpenedSetupGuide = useRef(false);

  useEffect(() => {
    if (hasOpenedSetupGuide.current || !isScreenFocused) return;
    if (!shouldAutoStartMobileSetup({ isEnabled, hasCompletedSetup: hasCompletedSetupGuide(), organizationCardCount })) {
      return;
    }
    hasOpenedSetupGuide.current = true;
    router.push(SETUP_GUIDE_PATH);
  }, [isEnabled, isScreenFocused, organizationCardCount]);
}
