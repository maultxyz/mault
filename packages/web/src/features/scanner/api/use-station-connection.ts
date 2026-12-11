import { piScanHoldsPort } from "@/features/scanner/api/pi-scan-session";
import { useStation, useStations } from "@/features/scanner/api/use-stations";
import { useHostStationSession } from "@/features/scanner/api/use-host-station-session";
import { useEffect } from "react";

export function useStationConnection(isConnected: boolean) {
  const { station } = useStation();
  const { setStationConnected } = useStations();
  const hostState = useHostStationSession(station.id);
  const connected =
    isConnected ||
    (hostState !== null && piScanHoldsPort(hostState));

  useEffect(() => {
    setStationConnected(station.id, connected);
  }, [station.id, connected, setStationConnected]);
}
