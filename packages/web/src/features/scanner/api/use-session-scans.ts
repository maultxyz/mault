import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import type { SessionScanEntry } from "@/lib/interfaces/scanner";
import { useSyncExternalStore } from "react";

export function useSessionScans(): SessionScanEntry[] {
  const { sessionScans } = useScannedCards();
  return useSyncExternalStore(sessionScans.subscribe, sessionScans.getSnapshot);
}
