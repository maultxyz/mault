import { SORTER_LED_DEFAULT_BRIGHTNESS } from "@magic-vault/shared";
import { useEffect, useRef } from "react";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useSorterLedsEnabled } from "@/features/sorter/api/use-sorter-leds-enabled";

export function useSorterLedSync(isScanning: boolean) {
  const { device, canControlLeds, applyLeds } = useSorter();
  const isEnabled = useSorterLedsEnabled();
  const isOn = isEnabled && isScanning;
  const brightness = device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS;
  const appliedIsOnRef = useRef(false);

  useEffect(() => {
    if (!canControlLeds) {
      appliedIsOnRef.current = false;
      return;
    }
    if (!isOn && !appliedIsOnRef.current) return;
    let isCurrent = true;
    void applyLeds({ isOn, brightness }, () => isCurrent).then((applied) => {
      if (applied && isCurrent) appliedIsOnRef.current = isOn;
    });
    return () => {
      isCurrent = false;
    };
  }, [canControlLeds, isOn, brightness, applyLeds]);

  const turnOffOnUnmount = useRef(() => {});
  turnOffOnUnmount.current = () => {
    if (appliedIsOnRef.current) void applyLeds({ isOn: false, brightness });
  };
  useEffect(() => () => turnOffOnUnmount.current(), []);
}
