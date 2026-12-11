import { devicesQueryOptions } from "@/features/calibration/api/devices";
import { useOrg } from "@/features/companies/api/use-organization";
import { useRaspberryPiHub } from "@/features/raspberry-pis/api/use-raspberry-pi-hub";
import { useSorterSelection } from "@/features/scanner/api/use-sorter-selection";
import { useStations } from "@/features/scanner/api/use-stations";
import { findStationDeviceName } from "@/features/scanner/lib/station-name";
import type { SorterOverview } from "@/lib/interfaces/stations";
import { raspberryPiHubStatus } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useSorterOverview(searchQuery: string): SorterOverview {
  const { t } = useTranslation("scanner");
  const { activeOrg } = useOrg();
  const { data: devices = [], isLoading } = useQuery(
    devicesQueryOptions(activeOrg?.id),
  );
  const { stations, connectedStationIds, stationIdsNeedingAttention } =
    useStations();
  const { runningKeys } = useSorterSelection();
  const linkedPiHub = useRaspberryPiHub();
  const linkedPis = linkedPiHub.entries;
  const linkedPiStatuses = linkedPis.map((entry) => raspberryPiHubStatus(entry.host, entry.machine));
  const linkedPiDeviceGuids = new Set(linkedPis.map((entry) => entry.host.sorterDeviceGuid));

  const connectedSorters = stations
    .filter((station) => connectedStationIds.has(station.id))
    .map((station, index) => ({
      station,
      index,
      name:
        findStationDeviceName(station, devices) ??
        t("stations.label", { number: index + 1 }),
      selectionKey: station.deviceGuid ?? station.id,
    }));
  const connectedDeviceGuids = new Set(
    connectedSorters.map((sorter) => sorter.station.deviceGuid),
  );
  const offlineDevices = devices.filter(
    (device) =>
      !connectedDeviceGuids.has(device.guid) &&
      !linkedPiDeviceGuids.has(device.guid),
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchesSearch = (name: string) =>
    !normalizedQuery || name.toLowerCase().includes(normalizedQuery);

  return {
    isLoading: isLoading || linkedPiHub.isLoading,
    connectedSorters,
    offlineDevices,
    matchingConnectedSorters: connectedSorters.filter((sorter) =>
      matchesSearch(sorter.name),
    ),
    matchingOfflineDevices: offlineDevices.filter((device) =>
      matchesSearch(device.name),
    ),
    matchingLinkedPis: linkedPis.filter((entry) => matchesSearch(entry.host.name)),
    sortingCount:
      connectedSorters.filter((sorter) => runningKeys.has(sorter.selectionKey)).length +
      linkedPiStatuses.filter((status) => status === "sorting").length,
    attentionCount:
      stationIdsNeedingAttention.length +
      linkedPiStatuses.filter((status) => status === "attention").length,
    connectedLinkedPiCount: linkedPis.filter((entry) => entry.host.connected).length,
    offlineLinkedPiCount: linkedPis.filter((entry) => !entry.host.connected).length,
    totalCount: connectedSorters.length + offlineDevices.length + linkedPis.length,
  };
}
