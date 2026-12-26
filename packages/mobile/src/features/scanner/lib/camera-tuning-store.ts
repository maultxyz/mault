import { DEFAULT_CAMERA_TUNING } from "@/lib/constants/scanner";
import { CAMERA_TUNING_KEY } from "@/lib/constants/storage-keys";
import type { SavedCameraTuning, SavedCameraTuningByDeviceId } from "@/lib/interfaces/scanner";
import { readKvJson, writeKvJson } from "@/lib/storage/kv";

const listeners = new Set<() => void>();
let tuningByDeviceId: SavedCameraTuningByDeviceId | null = null;

export function readCameraTuning(): SavedCameraTuningByDeviceId {
  tuningByDeviceId ??= readKvJson<SavedCameraTuningByDeviceId>(CAMERA_TUNING_KEY, {});
  return tuningByDeviceId;
}

export function subscribeToCameraTuning(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function saveCameraTuning(deviceId: string, patch: Partial<SavedCameraTuning>): void {
  const saved = readCameraTuning();
  tuningByDeviceId = {
    ...saved,
    [deviceId]: { ...DEFAULT_CAMERA_TUNING, ...saved[deviceId], ...patch },
  };
  writeKvJson(CAMERA_TUNING_KEY, tuningByDeviceId);
  for (const listener of listeners) listener();
}
