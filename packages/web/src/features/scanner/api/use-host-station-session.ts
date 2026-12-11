import { useStations } from "@/features/scanner/api/use-stations";
import {
  getPiScanState,
  subscribePiScan,
} from "@/features/scanner/lib/pi-scan-store";
import { usePiHost } from "@/hooks/use-pi-host";
import { useSyncExternalStore } from "react";

export function useHostStationSession(stationId: string) {
  const piHost = usePiHost();
  const { stations } = useStations();
  const state = useSyncExternalStore(subscribePiScan, getPiScanState);
  return piHost && stationId === stations[0]?.id ? state : null;
}
