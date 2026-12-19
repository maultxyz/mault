import { useCallback, useEffect, useMemo, useRef, type RefObject } from "react";
import type { Image } from "react-native-nitro-image";
import { type CameraRef, type Frame, HybridFrameConverter, useFrameOutput } from "react-native-vision-camera";
import { createSynchronizable, scheduleOnRN } from "react-native-worklets";
import { LIVE_FRAME_TARGET_RESOLUTION, LIVE_FRAME_TIMEOUT_MS } from "@/lib/constants/scanner";
import type { LiveFrameSource, LiveFrameTargetResolution, PendingLiveFrame } from "@/lib/interfaces/scanner";

export function useLiveFrameSource(
  _cameraRef: RefObject<CameraRef | null>,
  targetResolution: LiveFrameTargetResolution = LIVE_FRAME_TARGET_RESOLUTION,
): LiveFrameSource {
  const liveFrameRequested = useMemo(() => createSynchronizable(false, { fixedType: true }), []);
  const pendingLiveFramesRef = useRef<PendingLiveFrame[]>([]);

  const takeNextPendingLiveFrame = useCallback(() => {
    const request = pendingLiveFramesRef.current.shift() ?? null;
    if (request) clearTimeout(request.timeout);
    if (pendingLiveFramesRef.current.length > 0) liveFrameRequested.setDirty(true);
    return request;
  }, [liveFrameRequested]);

  const deliverLiveFrame = useCallback(
    (image: Image) => {
      const request = takeNextPendingLiveFrame();
      if (request) request.resolve(image);
      else image.dispose();
    },
    [takeNextPendingLiveFrame],
  );

  const failLiveFrame = useCallback(
    (reason: string) => {
      takeNextPendingLiveFrame()?.reject(new Error(reason));
    },
    [takeNextPendingLiveFrame],
  );

  const onFrame = useCallback(
    (frame: Frame) => {
      "worklet";
      if (liveFrameRequested.getDirty()) {
        liveFrameRequested.setDirty(false);
        try {
          scheduleOnRN(deliverLiveFrame, HybridFrameConverter.convertFrameToImage(frame));
        } catch (error) {
          scheduleOnRN(failLiveFrame, `Live frame conversion failed: ${String(error)}`);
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

  useEffect(
    () => () => {
      const pending = pendingLiveFramesRef.current;
      pendingLiveFramesRef.current = [];
      for (const request of pending) {
        clearTimeout(request.timeout);
        request.reject(new Error("Live frame source closed"));
      }
    },
    [],
  );

  const grabLiveFrame = useCallback(
    () =>
      new Promise<Image>((resolve, reject) => {
        const request: PendingLiveFrame = {
          resolve,
          reject,
          timeout: setTimeout(() => {
            pendingLiveFramesRef.current = pendingLiveFramesRef.current.filter((pending) => pending !== request);
            if (pendingLiveFramesRef.current.length === 0) liveFrameRequested.setDirty(false);
            reject(new Error("Timed out waiting for a live frame"));
          }, LIVE_FRAME_TIMEOUT_MS),
        };
        pendingLiveFramesRef.current.push(request);
        liveFrameRequested.setDirty(true);
      }),
    [liveFrameRequested],
  );

  return { liveFrameOutput, grabLiveFrame };
}
