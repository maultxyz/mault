import {
  PI_LINK_CALIBRATION_DEVICE_EDIT_FIELDS,
  PI_LINK_CALIBRATION_DEVICE_ROUTES,
} from "./constants/pi-hosts";
import type { PiLinkCalibrationRoute } from "./interfaces/pi-hosts";

export function piLinkCalibrationDeviceRoute(
  method: string,
  path: string,
  boundDeviceGuid: string,
): PiLinkCalibrationRoute | null {
  if (path.split("/")[1] !== boundDeviceGuid) return null;
  return (
    PI_LINK_CALIBRATION_DEVICE_ROUTES.find(
      (candidate) => candidate.method === method && candidate.pattern.test(path),
    ) ?? null
  );
}

export function piLinkCalibrationDeviceEdit(raw: unknown): Record<string, unknown> {
  if (typeof raw !== "object" || raw === null) return {};
  const body = raw as Record<string, unknown>;
  const picked: Record<string, unknown> = {};
  for (const field of PI_LINK_CALIBRATION_DEVICE_EDIT_FIELDS)
    if (field in body && !(field === "setupCompleted" && body[field] === false)) picked[field] = body[field];
  return picked;
}
