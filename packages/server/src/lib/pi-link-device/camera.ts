import sharp from "sharp";
import {
  PI_LINK_CAMERA_CALIBRATION_FRAME_INTERVAL_MS,
  PI_LINK_CAMERA_CALIBRATION_FRAME_MAX_BYTES,
  PI_LINK_CAMERA_CALIBRATION_FRAME_QUALITIES,
  PI_LINK_CAMERA_CALIBRATION_FRAME_WIDTH,
  PI_LINK_CAMERA_FRAME_INTERVAL_MS,
  PI_LINK_CAMERA_FRAME_QUALITY,
  PI_LINK_CAMERA_FRAME_WIDTH,
  PI_LINK_CAMERA_SCANNING_FRAME_INTERVAL_MS,
} from "../constants/pi-hosts";
import { PI_CAMERA_HELPER_URL } from "../constants/pi-camera";
import { PI_SCAN_STATUS_TIMEOUT_MS } from "../constants/pi-scan";
import type { PiLinkCameraFeedSettings } from "../interfaces/pi-hosts";

async function encodeWithinBudget(jpeg: Buffer): Promise<Buffer> {
  let encoded = jpeg;
  for (const quality of PI_LINK_CAMERA_CALIBRATION_FRAME_QUALITIES) {
    encoded = await sharp(jpeg)
      .resize({ width: PI_LINK_CAMERA_CALIBRATION_FRAME_WIDTH, withoutEnlargement: true })
      .jpeg({ quality })
      .toBuffer();
    if (encoded.length <= PI_LINK_CAMERA_CALIBRATION_FRAME_MAX_BYTES) return encoded;
  }
  return sharp(jpeg)
    .resize({ width: PI_LINK_CAMERA_FRAME_WIDTH * 2, withoutEnlargement: true })
    .jpeg({ quality: PI_LINK_CAMERA_FRAME_QUALITY })
    .toBuffer();
}

export const piLinkCameraRuntime = {
  async readFrame(cameraId: string | undefined, fresh = false): Promise<Buffer | null> {
    const url = new URL(`${PI_CAMERA_HELPER_URL}/frame`);
    if (cameraId) url.searchParams.set("cameraId", cameraId);
    if (fresh) url.searchParams.set("fresh", "1");
    const response = await fetch(url, { signal: AbortSignal.timeout(PI_SCAN_STATUS_TIMEOUT_MS) });
    return response.ok ? Buffer.from(await response.arrayBuffer()) : null;
  },
  shrinkFrame: (jpeg: Buffer) =>
    sharp(jpeg)
      .resize({ width: PI_LINK_CAMERA_FRAME_WIDTH, withoutEnlargement: true })
      .jpeg({ quality: PI_LINK_CAMERA_FRAME_QUALITY })
      .toBuffer(),
  calibrationFrame: encodeWithinBudget,
  wait: (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
};

const PREVIEW_SETTINGS: PiLinkCameraFeedSettings = { quality: "preview" };

export function createPiLinkCameraFeed(
  sendFrame: (image: string) => void,
  currentCameraId: () => string | undefined,
  uplink: { isBackedUp: () => boolean; isScanning: () => boolean },
) {
  let generation = 0;
  let watching = false;
  let settings = PREVIEW_SETTINGS;

  function frameInterval(): number {
    if (uplink.isScanning()) return PI_LINK_CAMERA_SCANNING_FRAME_INTERVAL_MS;
    return settings.quality === "calibration"
      ? PI_LINK_CAMERA_CALIBRATION_FRAME_INTERVAL_MS
      : PI_LINK_CAMERA_FRAME_INTERVAL_MS;
  }

  async function encode(frame: Buffer): Promise<Buffer> {
    return settings.quality === "calibration" && !uplink.isScanning()
      ? piLinkCameraRuntime.calibrationFrame(frame)
      : piLinkCameraRuntime.shrinkFrame(frame);
  }

  async function run(runGeneration: number) {
    while (watching && runGeneration === generation) {
      try {
        const cameraId = settings.cameraId ?? currentCameraId();
        const frame = uplink.isBackedUp() ? null : await piLinkCameraRuntime.readFrame(cameraId);
        if (frame && watching && runGeneration === generation)
          sendFrame((await encode(frame)).toString("base64"));
      } catch (error) {
        console.warn("[pi-link] camera frame failed:", error instanceof Error ? error.message : error);
      }
      await piLinkCameraRuntime.wait(frameInterval());
    }
  }

  return {
    setWatching(next: boolean, nextSettings: PiLinkCameraFeedSettings = PREVIEW_SETTINGS) {
      settings = nextSettings;
      if (next === watching) return;
      watching = next;
      generation += 1;
      if (watching) void run(generation);
    },
    stop() {
      watching = false;
      generation += 1;
    },
  };
}
