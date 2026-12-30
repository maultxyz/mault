import { PHONE_CAMERA_DEVICE_STORAGE_KEY } from "@/lib/constants/scanner";

export function readChosenCameraId(): string | null {
  try {
    return localStorage.getItem(PHONE_CAMERA_DEVICE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveChosenCameraId(cameraId: string | null) {
  try {
    if (cameraId) localStorage.setItem(PHONE_CAMERA_DEVICE_STORAGE_KEY, cameraId);
    else localStorage.removeItem(PHONE_CAMERA_DEVICE_STORAGE_KEY);
  } catch {}
}

export async function listCameras(): Promise<MediaDeviceInfo[]> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((device) => device.kind === "videoinput" && device.deviceId);
  } catch {
    return [];
  }
}

export async function openChosenCamera(
  open: (cameraId: string | undefined) => Promise<MediaStream>,
): Promise<MediaStream> {
  const chosenCameraId = readChosenCameraId();
  if (!chosenCameraId) return open(undefined);
  try {
    return await open(chosenCameraId);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    saveChosenCameraId(null);
    return open(undefined);
  }
}
