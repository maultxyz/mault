import { STALE_DEVICE_ACKNOWLEDGED_STORAGE_KEY_PREFIX } from "@/lib/constants/scanner";

export function readStaleDeviceAcknowledgedAt(deviceGuid: string): number | null {
  try {
    const stored = localStorage.getItem(
      STALE_DEVICE_ACKNOWLEDGED_STORAGE_KEY_PREFIX + deviceGuid,
    );
    const acknowledgedAt = stored ? Number(stored) : NaN;
    return Number.isFinite(acknowledgedAt) ? acknowledgedAt : null;
  } catch {
    return null;
  }
}

export function storeStaleDeviceAcknowledgedAt(deviceGuid: string) {
  try {
    localStorage.setItem(
      STALE_DEVICE_ACKNOWLEDGED_STORAGE_KEY_PREFIX + deviceGuid,
      String(Date.now()),
    );
  } catch {
    return;
  }
}
