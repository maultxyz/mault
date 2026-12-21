import { useSerial } from "@/features/scanner/api/use-serial";
import { useSorterIdleCommandLink } from "@/features/scanner/api/use-sorter-idle-command-link";
import {
  applySorterLedState,
  playSorterLedFlash,
  supportsSorterLedEffects,
  supportsSorterLeds,
  type SorterLedFlash,
  type SorterLedState,
} from "@magic-vault/shared";
import { useCallback } from "react";

export function useSorterLeds() {
  const { isConnected, firmwareVersion } = useSerial();
  const link = useSorterIdleCommandLink();
  const canControlLeds = isConnected && supportsSorterLeds(firmwareVersion);

  const applyLeds = useCallback(
    (state: SorterLedState, isStillWanted: () => boolean = () => true) =>
      canControlLeds
        ? applySorterLedState(link, firmwareVersion, state, isStillWanted)
        : Promise.resolve(false),
    [canControlLeds, link, firmwareVersion],
  );

  const canPlayEffects = isConnected && supportsSorterLedEffects(firmwareVersion);

  const playFlash = useCallback(
    (flash: SorterLedFlash) =>
      canPlayEffects
        ? playSorterLedFlash(link, firmwareVersion, flash)
        : Promise.resolve(false),
    [canPlayEffects, link, firmwareVersion],
  );

  return { isConnected, canControlLeds, canPlayEffects, applyLeds, playFlash };
}
