import { measurePiScan } from "./timing";
import sharp from "sharp";
import { PI_CAMERA_FRAME_TIMEOUT_MS, PI_CAMERA_FRAME_URL } from "../constants/pi-scan";
import type { GrabSettledCameraFrameOptions } from "../interfaces/pi-scan";

export async function grabCameraFrame(cameraId?: string): Promise<Buffer> {
  const params = new URLSearchParams({ fresh: "1" });
  if (cameraId) params.set("cameraId", cameraId);
  const response = await fetch(`${PI_CAMERA_FRAME_URL}?${params}`, { signal: AbortSignal.timeout(PI_CAMERA_FRAME_TIMEOUT_MS), cache: "no-store" });
  if (!response.ok) {
    throw new Error("The Pi camera is not running.");
  }
  const frame = Buffer.from(await response.arrayBuffer());
  if (frame.length < 4 || frame[0] !== 0xff || frame[1] !== 0xd8) {
    throw new Error("The Pi camera returned a frame that is not a JPEG.");
  }
  return frame;
}

export async function grabSettledCameraFrame({
  cameraId,
  minimumWaitMs = 0,
  grab,
  pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  now = Date.now,
}: GrabSettledCameraFrameOptions = {}): Promise<Buffer> {
  return measurePiScan("captureAndSettle", async () => {
    const capture = grab ?? (() => grabCameraFrame(cameraId));
    const earliestCaptureAt = now() + minimumWaitMs;
    let previous: Buffer | null = null;
    let stable = 0;
    let attemptsAfterMinimumWait = 0;
    while (attemptsAfterMinimumWait < 30) {
      const minimumWaitIsOver = now() >= earliestCaptureAt;
      if (minimumWaitIsOver) attemptsAfterMinimumWait++;
      const frame = await capture();
      const thumbnail = await sharp(frame).resize(80, 80, { fit: "fill" })
        .extract({ left: 8, top: 8, width: 64, height: 64 }).greyscale().raw().toBuffer();
      if (previous) {
        let difference = 0;
        for (let i = 0; i < thumbnail.length; i++) difference += Math.abs(thumbnail[i] - previous[i]);
        stable = difference / thumbnail.length <= 3 ? stable + 1 : 0;
        if (stable >= 3 && minimumWaitIsOver) return frame;
      }
      previous = thumbnail;
      await pause(100);
    }
    throw new Error("The camera image did not settle. Check card movement and camera exposure before resuming.");
  });
}
