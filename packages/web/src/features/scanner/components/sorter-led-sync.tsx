import { useDevice } from "@/features/calibration/api/use-device";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useSorterLeds } from "@/features/scanner/api/use-sorter-leds";
import {
  SORTER_LED_DEFAULT_BRIGHTNESS,
  SORTER_LED_RETRY_AFTER_FAILURE_MS,
} from "@magic-vault/shared";
import { useEffect, useRef, useState } from "react";

export function SorterLedSync() {
  const isSorterLedsEnabled = useFeatureFlag("sorterLeds");
  const device = useDevice();
  const { isTimerActive, isEmergencyStopped } = useScannedCards();
  const { canControlLeds, applyLeds } = useSorterLeds();
  const brightness = device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS;
  const isScanning = isSorterLedsEnabled && isTimerActive && !isEmergencyStopped;
  const appliedIsOnRef = useRef(false);
  const [failedApplyCount, setFailedApplyCount] = useState(0);

  useEffect(() => {
    if (!canControlLeds) {
      appliedIsOnRef.current = false;
      return;
    }
    if (!isScanning && !appliedIsOnRef.current) return;
    let isCurrent = true;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    void applyLeds({ isOn: isScanning, brightness }, () => isCurrent).then((applied) => {
      if (!isCurrent) return;
      if (applied) {
        appliedIsOnRef.current = isScanning;
        return;
      }
      retryTimer = setTimeout(
        () => setFailedApplyCount((count) => count + 1),
        SORTER_LED_RETRY_AFTER_FAILURE_MS,
      );
    });
    return () => {
      isCurrent = false;
      clearTimeout(retryTimer);
    };
  }, [canControlLeds, isScanning, brightness, applyLeds, failedApplyCount]);

  return null;
}
