import { useBilling } from "@/features/billing/api/use-billing";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePiHost } from "@/hooks/use-pi-host";
import type { ScanningSettingsVisibility } from "@/lib/interfaces/settings";

export function useScanningSettingsVisibility(): ScanningSettingsVisibility {
  const isMobile = useIsMobile();
  const piHost = usePiHost();
  const { billing } = useBilling();
  const isCorrectionConfirmationEnabled = useFeatureFlag("cardCorrectionConfirmation");
  const isFoilLightingCheckEnabled = useFeatureFlag("foilLightingCheck");
  const isSorterLedsEnabled = useFeatureFlag("sorterLeds");
  const isSorterLedControlsEnabled = useFeatureFlag("sorterLedControls");
  const isFullResolutionScanPhotosEnabled = useFeatureFlag("fullResolutionScanPhotos");
  const isScanSecondAttemptEnabled = useFeatureFlag("scanSecondAttempt");
  const runsMachineChecks = !isMobile || piHost;

  return {
    showsTiming: runsMachineChecks,
    showsFoilMachineChecks: runsMachineChecks,
    showsFoilLightingCheck: isFoilLightingCheckEnabled && runsMachineChecks,
    showsSorterLeds: isSorterLedsEnabled && isSorterLedControlsEnabled,
    showsFullResolutionPhotos:
      isFullResolutionScanPhotosEnabled && billing?.fullResolutionScanPhotos === true,
    showsCorrectionConfirmation: isCorrectionConfirmationEnabled,
    showsControlCards: !isMobile,
    showsSecondAttempt: isScanSecondAttemptEnabled,
  };
}
