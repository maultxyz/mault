import { useSyncExternalStore } from "react";
import { useCollections } from "@/features/collections/api/use-collections";
import { piScanHoldsPort } from "@/features/scanner/api/pi-scan-session";
import { usePiScanMode } from "@/features/scanner/api/use-pi-scan-mode";
import { useSerial } from "@/features/scanner/api/use-serial";
import {
  getPiScanState,
  subscribePiScan,
} from "@/features/scanner/lib/pi-scan-store";

export function useIsSorterConnected(): boolean {
  const { isConnected } = useSerial();
  const piHost = usePiScanMode().hostMode;
  const { activeCollection } = useCollections();
  const host = useSyncExternalStore(subscribePiScan, getPiScanState);
  const hostHoldsSorter =
    piHost &&
    host.collectionGuid === activeCollection?.guid &&
    piScanHoldsPort(host);
  return isConnected || hostHoldsSorter;
}
