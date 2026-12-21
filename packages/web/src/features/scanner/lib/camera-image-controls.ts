import {
  loadDeviceSetting,
  saveDeviceSetting,
} from "@/features/scanner/lib/camera-device-settings";
import { piCameraUrl } from "@/features/scanner/lib/pi-camera";
import { getAuthHeaders } from "@/lib/api/client";
import {
  CAMERA_EXPOSURE_SLIDER_MIN_VALUE,
  CAMERA_EXPOSURE_SLIDER_STEPS,
  CAMERA_IMAGE_CONTROL_STORAGE_KEYS,
  CAMERA_IMAGE_CONTROL_TRACK_FIELDS,
} from "@/lib/constants/scanner";
import type {
  CameraImageControlChange,
  CameraImageControlKey,
  CameraImageControlRanges,
  CameraImageControlValues,
  CameraRange,
  CameraTrackCapabilities,
  CameraTrackSettings,
} from "@/lib/interfaces/scanner";

function exposureSliderBounds(range: CameraRange) {
  const min = Math.max(range.min, CAMERA_EXPOSURE_SLIDER_MIN_VALUE);
  return { min, max: Math.max(range.max, min) };
}

export function exposureSliderPosition(value: number, range: CameraRange): number {
  const { min, max } = exposureSliderBounds(range);
  if (max === min) return 0;
  const clampedValue = Math.min(max, Math.max(min, value));
  return (
    (Math.log(clampedValue / min) / Math.log(max / min)) *
    CAMERA_EXPOSURE_SLIDER_STEPS
  );
}

export function exposureAtSliderPosition(position: number, range: CameraRange): number {
  const { min, max } = exposureSliderBounds(range);
  return min * Math.pow(max / min, position / CAMERA_EXPOSURE_SLIDER_STEPS);
}

export function trackImageControlRange(
  track: MediaStreamTrack,
  key: CameraImageControlKey,
): CameraRange | null {
  const capabilities = track.getCapabilities?.() as
    | CameraTrackCapabilities
    | undefined;
  const fields = CAMERA_IMAGE_CONTROL_TRACK_FIELDS[key];
  const range = capabilities?.[fields.value];
  return range &&
    range.max > range.min &&
    capabilities?.[fields.mode]?.includes("manual")
    ? range
    : null;
}

export function trackImageControlRanges(
  track: MediaStreamTrack,
): CameraImageControlRanges {
  return {
    exposure: trackImageControlRange(track, "exposure"),
    whiteBalance: trackImageControlRange(track, "whiteBalance"),
  };
}

export function loadSavedImageControls(
  deviceId: string | null,
  ranges: CameraImageControlRanges,
): CameraImageControlValues {
  const savedValue = (key: CameraImageControlKey) =>
    ranges[key]
      ? loadDeviceSetting(CAMERA_IMAGE_CONTROL_STORAGE_KEYS[key], deviceId)
      : null;
  return {
    exposure: savedValue("exposure"),
    whiteBalance: savedValue("whiteBalance"),
  };
}

export function saveImageControl(
  deviceId: string | null,
  key: CameraImageControlKey,
  value: number | null,
) {
  saveDeviceSetting(CAMERA_IMAGE_CONTROL_STORAGE_KEYS[key], deviceId, value);
}

export async function applyTrackImageControl(
  track: MediaStreamTrack,
  key: CameraImageControlKey,
  change: CameraImageControlChange,
): Promise<number | null> {
  const fields = CAMERA_IMAGE_CONTROL_TRACK_FIELDS[key];
  if (change === "auto") {
    await track.applyConstraints({
      advanced: [{ [fields.mode]: "continuous" } as MediaTrackConstraintSet],
    });
    return null;
  }
  const range = trackImageControlRange(track, key);
  if (!range) throw new Error("Camera has no manual control");
  const currentValue = (track.getSettings() as CameraTrackSettings)[
    fields.value
  ];
  const value =
    change === "lock"
      ? Math.min(
          range.max,
          Math.max(range.min, currentValue ?? (range.min + range.max) / 2),
        )
      : change;
  await track.applyConstraints({
    advanced: [
      {
        [fields.mode]: "manual",
        [fields.value]: value,
      } as MediaTrackConstraintSet,
    ],
  });
  const appliedValue = (track.getSettings() as CameraTrackSettings)[
    fields.value
  ];
  return typeof appliedValue === "number" && Number.isFinite(appliedValue)
    ? appliedValue
    : value;
}

export async function applyPiImageControl(
  key: CameraImageControlKey,
  change: CameraImageControlChange,
  cameraId?: string | null,
): Promise<number | null> {
  const response = await fetch(piCameraUrl("image-control", cameraId), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(await getAuthHeaders()),
    },
    body: JSON.stringify(
      typeof change === "number"
        ? { control: key, mode: "manual", value: change }
        : { control: key, mode: change },
    ),
  });
  if (!response.ok) {
    throw new Error(
      (await response.text()) || `image control helper ${response.status}`,
    );
  }
  const body = (await response.json()) as { value?: number | null };
  return typeof body.value === "number" ? body.value : null;
}

export function clampToCameraRange(value: number, range: CameraRange): number {
  return Math.min(range.max, Math.max(range.min, value));
}
