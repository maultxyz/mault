import { devicesQueryOptions } from "@/features/calibration/api/devices";
import { useOrg } from "@/features/companies/api/use-organization";
import { useStations } from "@/features/scanner/api/use-stations";
import { readBleDeviceMap } from "@/features/scanner/lib/ble-device-map";
import { isFlashInProgress } from "@/features/scanner/lib/esp32-flash-state";
import {
  AUTO_CONNECT_ATTEMPT_WINDOW_MS,
  AUTO_CONNECT_MAX_ATTEMPTS_PER_PORT,
  AUTO_CONNECT_PAGE_LOAD_DELAY_MS,
  AUTO_CONNECT_PLUG_DELAY_MS,
  AUTO_CONNECT_SETTLE_MS,
  AUTO_CONNECT_TOAST_ID,
} from "@/lib/constants/scanner";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { delay } from "@/lib/delay";
import { toast } from "@/lib/toast";
import { usePiHostState } from "@/hooks/use-pi-host";

export function useSerialAutoConnect() {
  const { t } = useTranslation("scanner");
  const { piSorter } = usePiHostState();
  const { activeOrg } = useOrg();
  const { data: devices = [] } = useQuery(devicesQueryOptions(activeOrg?.id));
  const {
    connectPortToStandby,
    connectBluetoothDeviceToStandby,
    isDeviceConnected,
  } = useStations();
  const autoConnectAttemptsByPortRef = useRef(
    new WeakMap<SerialPort, number[]>(),
  );
  const connectingMessageRef = useRef("");
  connectingMessageRef.current = t("stations.autoConnect.connecting");
  const connectRef = useRef({
    port: connectPortToStandby,
    bluetooth: connectBluetoothDeviceToStandby,
    isDeviceConnected,
  });
  connectRef.current = {
    port: connectPortToStandby,
    bluetooth: connectBluetoothDeviceToStandby,
    isDeviceConnected,
  };
  const autoConnectGuids = devices
    .filter((device) => device.autoConnect)
    .map((device) => device.guid)
    .sort()
    .join(",");

  useEffect(() => {
    if (piSorter || !autoConnectGuids) return;
    const autoGuids = new Set(autoConnectGuids.split(","));
    const controller = new AbortController();
    const pendingBluetooth = new Set<string>();
    let queue: Promise<void> = Promise.resolve();
    let attemptsInProgress = 0;

    const finishAttempt = () => {
      attemptsInProgress -= 1;
      if (attemptsInProgress === 0) toast.dismiss(AUTO_CONNECT_TOAST_ID);
    };

    const enqueue = (waitMs: number, run: () => Promise<void>) => {
      attemptsInProgress += 1;
      toast.loading(connectingMessageRef.current, { id: AUTO_CONNECT_TOAST_ID });
      queue = queue
        .then(async () => {
          if (waitMs > 0) await delay(waitMs);
          if (controller.signal.aborted || isFlashInProgress()) {
            finishAttempt();
            return;
          }
          try {
            await run();
          } finally {
            finishAttempt();
          }
          await delay(AUTO_CONNECT_SETTLE_MS);
        })
        .catch((err) => console.error("[auto-connect] failed:", err));
    };

    const claimPortAttempt = (port: SerialPort) => {
      const now = Date.now();
      const recentAttempts = (
        autoConnectAttemptsByPortRef.current.get(port) ?? []
      ).filter(
        (attemptedAt) => now - attemptedAt < AUTO_CONNECT_ATTEMPT_WINDOW_MS,
      );
      if (recentAttempts.length >= AUTO_CONNECT_MAX_ATTEMPTS_PER_PORT) {
        console.warn("[auto-connect] skipped a sorter that keeps reconnecting");
        return false;
      }
      autoConnectAttemptsByPortRef.current.set(port, [...recentAttempts, now]);
      return true;
    };

    let serialPortsQueued: Promise<void> = Promise.resolve();
    const serial = navigator.serial;
    if (serial) {
      const tryPort = (port: SerialPort, waitMs: number) => {
        if (port.readable || !claimPortAttempt(port)) return;
        enqueue(waitMs, async () => {
          if (port.readable) return;
          await connectRef.current.port(port);
        });
      };
      serialPortsQueued = serial
        .getPorts()
        .then((ports) =>
          ports.forEach((port) =>
            tryPort(port, AUTO_CONNECT_PAGE_LOAD_DELAY_MS),
          ),
        )
        .catch(() => {});
      serial.addEventListener(
        "connect",
        (event) =>
          tryPort(event.target as SerialPort, AUTO_CONNECT_PLUG_DELAY_MS),
        { signal: controller.signal },
      );
    }

    const bluetooth = navigator.bluetooth;
    if (bluetooth && typeof bluetooth.getDevices === "function") {
      const bleMap = readBleDeviceMap();
      const handleAdvertisement = (event: BluetoothAdvertisingEvent) => {
        const device = event.device;
        if (device.gatt?.connected || pendingBluetooth.has(device.id)) return;
        if (connectRef.current.isDeviceConnected(bleMap[device.id])) return;
        pendingBluetooth.add(device.id);
        enqueue(0, async () => {
          try {
            if (
              !device.gatt?.connected &&
              !connectRef.current.isDeviceConnected(bleMap[device.id])
            ) {
              await connectRef.current.bluetooth(device);
            }
          } finally {
            pendingBluetooth.delete(device.id);
          }
        });
      };
      void serialPortsQueued
        .then(() => bluetooth.getDevices())
        .then((granted) => {
          for (const device of granted) {
            if (!autoGuids.has(bleMap[device.id])) continue;
            if (typeof device.watchAdvertisements !== "function") continue;
            device.addEventListener(
              "advertisementreceived",
              handleAdvertisement,
              {
                signal: controller.signal,
              },
            );
            void device
              .watchAdvertisements({ signal: controller.signal })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }

    return () => {
      controller.abort();
      toast.dismiss(AUTO_CONNECT_TOAST_ID);
    };
  }, [autoConnectGuids, piSorter]);
}
