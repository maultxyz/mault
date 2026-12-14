import {
  SORTER_LED_DEFAULT_BRIGHTNESS,
  SORTER_LED_RETRY_AFTER_FAILURE_MS,
} from "@magic-vault/shared";
import { useEffect, useRef, useState } from "react";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useSorterLedsEnabled } from "@/features/sorter/api/use-sorter-leds-enabled";

export function useSorterLedSync(isScanning: boolean) {
  const { device, canControlLeds, applyLeds } = useSorter();
  const isEnabled = useSorterLedsEnabled();
  const isOn = isEnabled && isScanning;
  const brightness = device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS;
  const appliedIsOnRef = useRef(false);
  const [failedApplyCount, setFailedApplyCount] = useState(0);

  useEffect(() => {
    if (!canControlLeds) {
      appliedIsOnRef.current = false;
      return;
    }
    if (!isOn && !appliedIsOnRef.current) return;
    let isCurrent = true;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    void applyLeds({ isOn, brightness }, () => isCurrent).then((applied) => {
      if (!isCurrent) return;
      if (applied) {
        appliedIsOnRef.current = isOn;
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
  }, [canControlLeds, isOn, brightness, applyLeds, failedApplyCount]);

  const turnOffOnUnmount = useRef(() => {});
  turnOffOnUnmount.current = () => {
    if (appliedIsOnRef.current) void applyLeds({ isOn: false, brightness });
  };
  useEffect(() => () => turnOffOnUnmount.current(), []);
}
