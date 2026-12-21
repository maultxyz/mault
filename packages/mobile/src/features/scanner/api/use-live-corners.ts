import { useEffect, useRef, useState } from "react";
import type { Image } from "react-native-nitro-image";
import { maxCornerShift } from "@magic-vault/shared";
import { detectCornersWithPixels } from "@/features/scanner/lib/inference";
import {
  LIVE_DETECTION_INTERVAL_MS,
  LIVE_DETECTION_MIN_GAP_MS,
  LIVE_OUTLINE_DEADBAND_RATIO,
  LIVE_OUTLINE_MISSES_BEFORE_HIDE,
} from "@/lib/constants/scanner";
import type { LiveCorners, LiveDetectionCadence, LiveDetectionListener, LiveFrameInspector } from "@/lib/interfaces/scanner";

export function useLiveCorners(
  grabLiveFrame: () => Promise<Image>,
  active: boolean,
  paused: boolean,
  onDetection?: LiveDetectionListener,
  onLiveFrame?: LiveFrameInspector,
): LiveCorners | null {
  const [corners, setCorners] = useState<LiveCorners | null>(null);
  const busyRef = useRef(false);
  const shownRef = useRef<LiveCorners | null>(null);
  const missCountRef = useRef(0);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const onDetectionRef = useRef(onDetection);
  onDetectionRef.current = onDetection;
  const onLiveFrameRef = useRef(onLiveFrame);
  onLiveFrameRef.current = onLiveFrame;

  useEffect(() => {
    if (!active) {
      shownRef.current = null;
      missCountRef.current = 0;
      setCorners(null);
      return;
    }
    const show = (detected: LiveCorners | null) => {
      const shown = shownRef.current;
      if (!detected) {
        missCountRef.current += 1;
        if (!shown || missCountRef.current < LIVE_OUTLINE_MISSES_BEFORE_HIDE) return;
        shownRef.current = null;
        setCorners(null);
        return;
      }
      missCountRef.current = 0;
      const deadband = Math.min(detected.frameWidth, detected.frameHeight) * LIVE_OUTLINE_DEADBAND_RATIO;
      if (
        shown &&
        shown.frameWidth === detected.frameWidth &&
        shown.frameHeight === detected.frameHeight &&
        maxCornerShift(shown.contour, detected.contour) < deadband
      ) {
        return;
      }
      shownRef.current = detected;
      setCorners(detected);
    };
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cadence: LiveDetectionCadence = "normal";
    const scheduleNextDetection = (delayMs: number) => {
      if (!cancelled) timer = setTimeout(detectOnce, delayMs);
    };
    const detectOnce = () => {
      if (busyRef.current) {
        scheduleNextDetection(LIVE_DETECTION_MIN_GAP_MS);
        return;
      }
      if (pausedRef.current) {
        scheduleNextDetection(LIVE_DETECTION_INTERVAL_MS);
        return;
      }
      busyRef.current = true;
      const startedAt = Date.now();
      void grabLiveFrame()
        .then(async (image) => {
          let isRetained = false;
          try {
            if (pausedRef.current) return;
            const { detection, pixels } = await detectCornersWithPixels(image, image.width, image.height);
            if (cancelled || pausedRef.current) return;
            const next =
              detection.cardPresent && detection.contour
                ? { contour: detection.contour, frameWidth: image.width, frameHeight: image.height }
                : null;
            show(next);
            const liveFrame = {
              image,
              detection,
              pixels,
              retain: () => {
                isRetained = true;
              },
            };
            cadence = onDetectionRef.current?.(next, liveFrame) ?? "normal";
            if (isRetained) return;
            try {
              await onLiveFrameRef.current?.(image, next !== null);
            } catch {}
          } finally {
            if (!isRetained) image.dispose();
          }
        })
        .catch(() => {
          if (cancelled) return;
          show(null);
          cadence = onDetectionRef.current?.(null, null) ?? "normal";
        })
        .finally(() => {
          busyRef.current = false;
          const intervalMs = cadence === "fast" ? LIVE_DETECTION_MIN_GAP_MS : LIVE_DETECTION_INTERVAL_MS;
          scheduleNextDetection(Math.max(LIVE_DETECTION_MIN_GAP_MS, intervalMs - (Date.now() - startedAt)));
        });
    };
    scheduleNextDetection(LIVE_DETECTION_INTERVAL_MS);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [grabLiveFrame, active]);

  return corners;
}
