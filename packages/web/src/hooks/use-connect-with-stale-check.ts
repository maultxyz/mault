import { useDevice } from "@/features/calibration/api/use-device";
import { useSerial } from "@/features/scanner/api/use-serial";
import { STALE_DEVICE_THRESHOLD_DAYS } from "@/lib/constants/scanner";
import {
  readStaleDeviceAcknowledgedAt,
  storeStaleDeviceAcknowledgedAt,
} from "@/features/scanner/lib/stale-device-acknowledgement";
import { useCallback, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { PendingConnectKind } from "@/lib/interfaces/calibration";

export function useConnectWithStaleCheck() {
  const { connect, connectBluetooth, connectCloud, runTest } = useSerial();
  const device = useDevice();
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState<PendingConnectKind | null>(null);

  const isStale = useMemo(() => {
    if (!device?.updatedAt) return false;
    const updatedAt = new Date(device.updatedAt).getTime();
    if (Number.isNaN(updatedAt)) return false;
    const lastCheckedAt = Math.max(
      updatedAt,
      readStaleDeviceAcknowledgedAt(device.guid) ?? 0,
    );
    const thresholdMs = STALE_DEVICE_THRESHOLD_DAYS * 24 * 60 * 60 * 1000;
    return Date.now() - lastCheckedAt > thresholdMs;
  }, [device?.updatedAt, device?.guid]);

  const guardedConnect = useCallback(
    (
      kind: PendingConnectKind,
      deviceGuid?: string,
      bluetoothDevice?: BluetoothDevice,
    ) => {
      const connectFn = (options?: { skipAutoTest?: boolean }) =>
        kind === "cloud" && deviceGuid
          ? connectCloud(deviceGuid, options)
          : kind === "usb"
            ? connect({ ...options, recentDeviceGuid: deviceGuid })
            : connectBluetooth({ ...options, bluetoothDevice });
      if (isStale) {
        setPending(kind);
        void connectFn({ skipAutoTest: true });
        return;
      }
      void connectFn();
    },
    [isStale, connect, connectBluetooth, connectCloud],
  );

  const handleRunTest = useCallback(() => {
    setPending(null);
    if (device?.guid) storeStaleDeviceAcknowledgedAt(device.guid);
    void runTest();
  }, [runTest, device?.guid]);

  const handleCalibrateFirst = useCallback(() => {
    setPending(null);
    if (!location.pathname.startsWith("/app/calibrate")) {
      navigate("/app/calibrate");
    }
  }, [navigate, location.pathname]);

  return {
    connect: (recentDeviceGuid?: string) =>
      guardedConnect("usb", recentDeviceGuid),
    connectBluetooth: (bluetoothDevice?: BluetoothDevice) =>
      guardedConnect("bluetooth", undefined, bluetoothDevice),
    connectCloud: (deviceGuid: string) => guardedConnect("cloud", deviceGuid),
    staleDialogOpen: pending !== null,
    onDismissStaleDialog: () => setPending(null),
    onRunTest: handleRunTest,
    onCalibrateFirst: handleCalibrateFirst,
  };
}
