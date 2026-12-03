import { useSerial } from "@/features/scanner/api/use-serial";
import {
  applySorterLedState,
  parseSerialReply,
  playSorterLedFlash,
  supportsSorterLedEffects,
  supportsSorterLeds,
  type SorterIdleCommandLink,
  type SorterLedFlash,
  type SorterLedState,
} from "@magic-vault/shared";
import { useCallback, useMemo } from "react";

export function useSorterLeds() {
  const { isConnected, firmwareVersion, runWhenIdle, sendRequest } = useSerial();
  const link = useMemo<SorterIdleCommandLink>(
    () => ({
      runWhenIdle,
      sendParsed: async (command) => parseSerialReply((await sendRequest(command)).line),
    }),
    [runWhenIdle, sendRequest],
  );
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
