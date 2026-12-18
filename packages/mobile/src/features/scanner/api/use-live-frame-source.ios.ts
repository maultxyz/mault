import { useCallback, useEffect, useMemo, useRef, type RefObject } from "react";
import { Images, type Image, type PixelFormat } from "react-native-nitro-image";
import { type CameraRef, type Frame, useFrameOutput } from "react-native-vision-camera";
import { createSynchronizable, scheduleOnRN } from "react-native-worklets";
import { LIVE_FRAME_TARGET_RESOLUTION, LIVE_FRAME_TIMEOUT_MS } from "@/lib/constants/scanner";
import type { LiveFrameSource, LiveFrameTargetResolution, PendingLiveFrame } from "@/lib/interfaces/scanner";

function tightlyPackedPixels(buffer: ArrayBuffer, width: number, height: number, bytesPerRow: number): ArrayBuffer {
  const tightBytesPerRow = width * 4;
  if (bytesPerRow === tightBytesPerRow) return buffer;
  const source = new Uint8Array(buffer);
  const packed = new Uint8Array(tightBytesPerRow * height);
  for (let row = 0; row < height; row++) {
    packed.set(source.subarray(row * bytesPerRow, row * bytesPerRow + tightBytesPerRow), row * tightBytesPerRow);
  }
  return packed.buffer;
}

export function useLiveFrameSource(
  _cameraRef: RefObject<CameraRef | null>,
  targetResolution: LiveFrameTargetResolution = LIVE_FRAME_TARGET_RESOLUTION,
): LiveFrameSource {
  const liveFrameRequested = useMemo(() => createSynchronizable(false, { fixedType: true }), []);
  const pendingLiveFramesRef = useRef(new Set<PendingLiveFrame>());

  const settlePendingLiveFrames = useCallback(() => {
    const pending = [...pendingLiveFramesRef.current];
    pendingLiveFramesRef.current.clear();
    for (const request of pending) clearTimeout(request.timeout);
    return pending;
  }, []);

  const deliverLiveFrame = useCallback(
    (buffer: ArrayBuffer, width: number, height: number, bytesPerRow: number, pixelFormat: PixelFormat) => {
      const pending = settlePendingLiveFrames();
      const packed = tightlyPackedPixels(buffer, width, height, bytesPerRow);
      pending.forEach((request, index) => {
        Images.loadFromRawPixelDataAsync({
          buffer: index === 0 ? packed : packed.slice(0),
          width,
          height,
          pixelFormat,
        }).then(request.resolve, request.reject);
      });
    },
    [settlePendingLiveFrames],
  );

  const failLiveFrame = useCallback(
    (reason: string) => {
      for (const request of settlePendingLiveFrames()) request.reject(new Error(reason));
    },
    [settlePendingLiveFrames],
  );

  const onFrame = useCallback(
    (frame: Frame) => {
      "worklet";
      if (liveFrameRequested.getDirty()) {
        liveFrameRequested.setDirty(false);
        const pixelFormat =
          frame.pixelFormat === "rgb-bgra-8-bit" ? "BGRA" : frame.pixelFormat === "rgb-rgba-8-bit" ? "RGBA" : null;
        if (pixelFormat && frame.hasPixelBuffer) {
          scheduleOnRN(
            deliverLiveFrame,
            frame.getPixelBuffer().slice(0),
            frame.width,
            frame.height,
            frame.bytesPerRow,
            pixelFormat,
          );
        } else {
          scheduleOnRN(failLiveFrame, `Unsupported live frame format ${frame.pixelFormat}`);
        }
      }
      frame.dispose();
    },
    [liveFrameRequested, deliverLiveFrame, failLiveFrame],
  );

  const liveFrameOutput = useFrameOutput({
    targetResolution,
    pixelFormat: "rgb",
    enablePhysicalBufferRotation: true,
    onFrame,
  });

  useEffect(() => () => failLiveFrame("Live frame source closed"), [failLiveFrame]);

  const grabLiveFrame = useCallback(
    () =>
      new Promise<Image>((resolve, reject) => {
        const request: PendingLiveFrame = {
          resolve,
          reject,
          timeout: setTimeout(() => {
            pendingLiveFramesRef.current.delete(request);
            if (pendingLiveFramesRef.current.size === 0) liveFrameRequested.setDirty(false);
            reject(new Error("Timed out waiting for a live frame"));
          }, LIVE_FRAME_TIMEOUT_MS),
        };
        pendingLiveFramesRef.current.add(request);
        liveFrameRequested.setDirty(true);
      }),
    [liveFrameRequested],
  );

  return { liveFrameOutput, grabLiveFrame };
}
