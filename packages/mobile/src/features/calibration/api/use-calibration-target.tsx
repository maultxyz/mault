import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Device } from "@magic-vault/shared";
import { devicesQueryOptions } from "@/features/devices/api/devices";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useActiveOrgId } from "@/hooks/use-org";
import type { CalibrationTarget, CalibrationTargetProviderProps } from "@/lib/interfaces/calibration";

const CalibrationTargetContext = createContext<CalibrationTarget | null>(null);

export function CalibrationTargetProvider({ children }: CalibrationTargetProviderProps) {
  const { device: connectedDevice, isConnected, updateDevice: updateConnectedDevice } = useSorter();
  const queryClient = useQueryClient();
  const { queryKey } = devicesQueryOptions(useActiveOrgId());
  const devices = useQuery(devicesQueryOptions(useActiveOrgId())).data;
  const [offlineDeviceGuid, setOfflineDeviceGuid] = useState<string | null>(null);
  const offlineDevice = isConnected
    ? null
    : (devices?.find((device) => device.guid === offlineDeviceGuid) ?? null);

  useEffect(() => {
    if (isConnected) setOfflineDeviceGuid(null);
  }, [isConnected]);

  const updateDevice = useCallback(
    (next: Device) => {
      queryClient.setQueryData<Device[]>(queryKey, (current) =>
        current?.map((device) => (device.guid === next.guid ? next : device)),
      );
      updateConnectedDevice(next);
    },
    [queryClient, queryKey, updateConnectedDevice],
  );
  const stopOffline = useCallback(() => setOfflineDeviceGuid(null), []);

  const target = useMemo<CalibrationTarget>(
    () => ({
      device: connectedDevice ?? offlineDevice,
      isOffline: !!offlineDevice,
      startOffline: setOfflineDeviceGuid,
      stopOffline,
      updateDevice,
    }),
    [connectedDevice, offlineDevice, stopOffline, updateDevice],
  );
  return <CalibrationTargetContext value={target}>{children}</CalibrationTargetContext>;
}

export function useCalibrationTarget(): CalibrationTarget {
  const target = useContext(CalibrationTargetContext);
  if (!target) throw new Error("useCalibrationTarget must be used within a CalibrationTargetProvider");
  return target;
}
