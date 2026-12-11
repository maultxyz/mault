import {
  getLinkedPiLocalSession,
  subscribeLinkedPiLocalSession,
} from "@/lib/linked-pi-local-session";
import type { PiLinkLocalCalibrationContext } from "@magic-vault/shared";
import { useSyncExternalStore } from "react";

export function useLinkedPiLocalSession(): PiLinkLocalCalibrationContext | null {
  return useSyncExternalStore(
    subscribeLinkedPiLocalSession,
    getLinkedPiLocalSession,
    () => null,
  );
}

export function useIsLinkedPiLocalSession(): boolean {
  return useLinkedPiLocalSession() !== null;
}
