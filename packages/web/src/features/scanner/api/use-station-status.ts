import { useSorterSelection } from "@/features/scanner/api/use-sorter-selection";
import { useStations } from "@/features/scanner/api/use-stations";
import type { StationState, StationStatus } from "@/lib/interfaces/stations";

export function useStationStatus(station: StationState) {
  const { stationAttention } = useStations();
  const { runningKeys } = useSorterSelection();
  const attention = stationAttention.get(station.id);
  const status: StationStatus = attention
    ? "attention"
    : runningKeys.has(station.deviceGuid ?? station.id)
      ? "sorting"
      : "paused";
  return { status, attention };
}
