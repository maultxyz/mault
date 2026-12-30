import { drawCardScanFrame } from "@/features/scanner/lib/card-scan-frame";
import { detectCardCorners } from "@/features/scanner/lib/cornelius";
import { handScanTrackingPixels } from "@/features/scanner/lib/hand-scan";
import { getOnnxRuntimeFailure } from "@/features/scanner/lib/onnx-runtime";
import { createOutlineAnimator } from "@/features/scanner/lib/outline-animator";
import { releaseCanvases } from "@/features/scanner/lib/scan-canvas";
import { SCANNER_LIVE_DETECTION_INTERVAL_MS } from "@/lib/constants/scanner";
import type { AutoCardCapture, AutoCardCaptureInput } from "@/lib/interfaces/scanner";
import {
  cardFingerprint,
  createHandScanCardTracker,
  createSharpnessBaseline,
  HAND_SCAN_OBSERVATION_INTERVAL_MS,
} from "@magic-vault/shared";
import { useEffect, useRef, useState } from "react";

export function useAutoCardCapture({
  stream,
  isEnabled,
  canCapture,
  getVideo,
  getOutlineCanvas,
  onCapture,
}: AutoCardCaptureInput): AutoCardCapture {
  const latestRef = useRef({ canCapture, getVideo, getOutlineCanvas, onCapture });
  latestRef.current = { canCapture, getVideo, getOutlineCanvas, onCapture };
  const [isDetectionUnavailable, setIsDetectionUnavailable] = useState(false);

  useEffect(() => {
    if (!stream || !isEnabled) return;
    const cardTracker = createHandScanCardTracker({ sharpnessBaseline: createSharpnessBaseline() });
    const outline = createOutlineAnimator(() => latestRef.current.getOutlineCanvas());
    let isStopped = false;
    let isDetecting = false;
    let lastDetectionStartedAt = 0;
    let reusableFrame: HTMLCanvasElement | null = null;

    const observe = async (video: HTMLVideoElement) => {
      const frame = (reusableFrame ??= document.createElement("canvas"));
      if (!drawCardScanFrame(video, frame)) return;
      const detection = await detectCardCorners(frame);
      if (isStopped) return;
      const outlineCanvas = latestRef.current.getOutlineCanvas();
      if (outlineCanvas && (outlineCanvas.width !== frame.width || outlineCanvas.height !== frame.height)) {
        outlineCanvas.width = frame.width;
        outlineCanvas.height = frame.height;
      }
      const contour = detection.cardPresent ? detection.contour : null;
      outline.setTarget(contour);
      const pixels = handScanTrackingPixels(frame);
      if (!pixels) return;
      const capture = cardTracker.update({
        contour,
        frameWidth: frame.width,
        frameHeight: frame.height,
        sharpness: detection.sharpness,
        fingerprintAt: (cardContour) => cardFingerprint(pixels, cardContour, frame.width, frame.height),
        canCapture: latestRef.current.canCapture,
      });
      if (!capture) return;
      reusableFrame = null;
      latestRef.current.onCapture({
        settled: { frame, detection },
        expectsDifferentCard: capture.expectsDifferentCard,
      });
    };

    const intervalId = setInterval(() => {
      if (getOnnxRuntimeFailure()) {
        setIsDetectionUnavailable(true);
        outline.setTarget(null);
        clearInterval(intervalId);
        return;
      }
      if (isDetecting || document.visibilityState !== "visible") return;
      const isDueNormally = Date.now() - lastDetectionStartedAt >= SCANNER_LIVE_DETECTION_INTERVAL_MS;
      if (!isDueNormally && !cardTracker.needsFastObservation()) return;
      const video = latestRef.current.getVideo();
      if (!video) return;
      isDetecting = true;
      lastDetectionStartedAt = Date.now();
      observe(video)
        .catch((error: unknown) => {
          if (!getOnnxRuntimeFailure()) console.error("[scanner] live detection failed:", error);
        })
        .finally(() => {
          isDetecting = false;
          if (isStopped) releaseCanvases([reusableFrame]);
        });
    }, HAND_SCAN_OBSERVATION_INTERVAL_MS);

    return () => {
      isStopped = true;
      clearInterval(intervalId);
      outline.cancel();
      if (!isDetecting) releaseCanvases([reusableFrame]);
    };
  }, [stream, isEnabled]);

  return { isDetectionUnavailable };
}
