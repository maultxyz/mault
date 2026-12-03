import { useDevice } from "@/features/calibration/api/use-device";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useSorterLeds } from "@/features/scanner/api/use-sorter-leds";
import { SORTER_LED_DEFAULT_BRIGHTNESS } from "@magic-vault/shared";
import { useEffect, useRef } from "react";

export function SorterLedSync() {
  const isSorterLedsEnabled = useFeatureFlag("sorterLeds");
  const device = useDevice();
  const { isTimerActive, isEmergencyStopped } = useScannedCards();
  const { canControlLeds, applyLeds } = useSorterLeds();
  const brightness = device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS;
  const isScanning = isSorterLedsEnabled && isTimerActive && !isEmergencyStopped;
  const appliedIsOnRef = useRef(false);

  useEffect(() => {
    if (!canControlLeds) {
      appliedIsOnRef.current = false;
      return;
    }
    if (!isScanning && !appliedIsOnRef.current) return;
    let isCurrent = true;
    void applyLeds({ isOn: isScanning, brightness }, () => isCurrent).then((applied) => {
      if (applied && isCurrent) appliedIsOnRef.current = isScanning;
    });
    return () => {
      isCurrent = false;
    };
  }, [canControlLeds, isScanning, brightness, applyLeds]);

  return null;
}
