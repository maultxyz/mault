import {
  CAMERA_NAME_USB_ID_SUFFIX,
  CAMERA_PILL_NAME_MAX_LENGTH,
} from "@/lib/constants/scanner";
import type { DocumentScannerOption } from "@/lib/interfaces/scanner";

export function connectedCameraName(
  cameras: MediaDeviceInfo[],
  documentScannerOptions: DocumentScannerOption[],
  selectedCameraId: string | null,
): string | null {
  if (!selectedCameraId) return null;
  const scanner = documentScannerOptions.find(
    (option) => option.cameraId === selectedCameraId,
  );
  const name =
    scanner?.scanner.name ??
    cameras.find((camera) => camera.deviceId === selectedCameraId)?.label;
  const trimmed = name?.replace(CAMERA_NAME_USB_ID_SUFFIX, "").trim();
  return trimmed ? trimmed : null;
}

export function shortCameraName(name: string): string {
  return name.length > CAMERA_PILL_NAME_MAX_LENGTH
    ? `${name.slice(0, CAMERA_PILL_NAME_MAX_LENGTH - 1).trimEnd()}…`
    : name;
}
