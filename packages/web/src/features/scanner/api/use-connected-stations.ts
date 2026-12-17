import { useStations } from "@/features/scanner/api/use-stations";

export function useConnectedStations() {
  const { stations, connectedStationIds } = useStations();
  return stations.filter((station) => connectedStationIds.has(station.id));
}
