import {
  HAND_SCAN_FINGERPRINT_SIZE,
  HAND_SCAN_TRACKING_IMAGE_SIZE,
} from "@/lib/constants/scanner";
import {
  HAND_SCAN_BINS_STORAGE_KEY,
  HAND_SCAN_STORAGE_KEY,
} from "@/lib/constants/storage-keys";
import {
  contourToPoints,
  type CardContour,
  type RgbaImage,
} from "@magic-vault/shared";
import { createStoredFlag } from "@/lib/stored-flag";

export const useHandScan = createStoredFlag(HAND_SCAN_STORAGE_KEY, {
  isEnabledByDefault: true,
});

export const useHandScanBins = createStoredFlag(HAND_SCAN_BINS_STORAGE_KEY);

let fingerprintCanvas: HTMLCanvasElement | null = null;
let trackingCanvas: HTMLCanvasElement | null = null;

export function handScanTrackingPixels(frame: HTMLCanvasElement): RgbaImage | null {
  trackingCanvas ??= document.createElement("canvas");
  if (trackingCanvas.width !== HAND_SCAN_TRACKING_IMAGE_SIZE) {
    trackingCanvas.width = HAND_SCAN_TRACKING_IMAGE_SIZE;
    trackingCanvas.height = HAND_SCAN_TRACKING_IMAGE_SIZE;
  }
  const ctx = trackingCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(frame, 0, 0, HAND_SCAN_TRACKING_IMAGE_SIZE, HAND_SCAN_TRACKING_IMAGE_SIZE);
  return ctx.getImageData(0, 0, HAND_SCAN_TRACKING_IMAGE_SIZE, HAND_SCAN_TRACKING_IMAGE_SIZE);
}

export function contourFingerprint(
  canvas: HTMLCanvasElement,
  contour: CardContour,
): Float32Array | null {
  const points = contourToPoints(contour);
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const left = Math.max(0, Math.min(...xs));
  const top = Math.max(0, Math.min(...ys));
  const width = Math.min(canvas.width, Math.max(...xs)) - left;
  const height = Math.min(canvas.height, Math.max(...ys)) - top;
  if (width < 1 || height < 1) return null;

  fingerprintCanvas ??= document.createElement("canvas");
  fingerprintCanvas.width = HAND_SCAN_FINGERPRINT_SIZE;
  fingerprintCanvas.height = HAND_SCAN_FINGERPRINT_SIZE;
  const ctx = fingerprintCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(
    canvas,
    left,
    top,
    width,
    height,
    0,
    0,
    HAND_SCAN_FINGERPRINT_SIZE,
    HAND_SCAN_FINGERPRINT_SIZE,
  );
  const { data } = ctx.getImageData(
    0,
    0,
    HAND_SCAN_FINGERPRINT_SIZE,
    HAND_SCAN_FINGERPRINT_SIZE,
  );
  const fingerprint = new Float32Array(data.length / 4);
  for (let i = 0; i < fingerprint.length; i++) {
    fingerprint[i] =
      (data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114) /
      255;
  }
  return fingerprint;
}

export function fingerprintDistance(a: Float32Array, b: Float32Array): number {
  let total = 0;
  for (let i = 0; i < a.length; i++) total += Math.abs(a[i] - b[i]);
  return total / a.length;
}
