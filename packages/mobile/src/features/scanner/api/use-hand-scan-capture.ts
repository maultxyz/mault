import { cardFingerprint, createHandScanCardTracker, createSharpnessBaseline } from "@magic-vault/shared";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";
import { createHandScanTracker } from "@/features/scanner/lib/hand-scan";
import { MOBILE_HAND_SCAN_MAX_QUEUED_CARDS } from "@/lib/constants/scanner";
import type {
  HandScanCaptureInput,
  HandScanCaptureState,
  LiveCorners,
  LiveDetectedFrame,
  LiveDetectionCadence,
  QueuedHandScanCard,
} from "@/lib/interfaces/scanner";

export function useHandScanCapture(input: HandScanCaptureInput): HandScanCaptureState {
  const { isActive } = input;
  const latestRef = useRef(input);
  latestRef.current = input;
  const queuedCardsRef = useRef<QueuedHandScanCard[]>([]);
  const [holdStillProgress, setHoldStillProgress] = useState(0);
  const [cardTracker] = useState(() =>
    createHandScanCardTracker({ sharpnessBaseline: createSharpnessBaseline() }),
  );
  const [poseTracker] = useState(createHandScanTracker);

  useEffect(
    () => () => {
      for (const { liveFrame } of queuedCardsRef.current) liveFrame.image.dispose();
      queuedCardsRef.current = [];
    },
    [],
  );
  useEffect(() => {
    if (!isActive) cardTracker.reset();
  }, [isActive, cardTracker]);

  const captureQueuedCard = useCallback(() => {
    const { isReady, targetKey, onCapture } = latestRef.current;
    if (!isReady()) return;
    const currentTargetKey = targetKey?.() ?? "";
    let queued = queuedCardsRef.current.shift();
    while (queued && queued.scanTargetKey !== currentTargetKey) {
      queued.liveFrame.image.dispose();
      queued = queuedCardsRef.current.shift();
    }
    if (!queued) return;
    onCapture({
      liveFrame: queued.liveFrame,
      expectsDifferentCard: queued.expectsDifferentCard,
      context: queued.context,
    });
  }, []);

  const trackCard = useCallback(
    (corners: LiveCorners | null, liveFrame: LiveDetectedFrame): LiveDetectionCadence => {
      captureQueuedCard();
      const { isReady, canQueue, capturesVideoFrames, targetKey, captureContext, onCapture } = latestRef.current;
      const context = captureContext?.() ?? "";
      const { width: frameWidth, height: frameHeight } = liveFrame.image;
      const canCapture =
        isReady() ||
        (capturesVideoFrames && canQueue() && queuedCardsRef.current.length < MOBILE_HAND_SCAN_MAX_QUEUED_CARDS);
      const capture = cardTracker.update({
        contour: corners?.contour ?? null,
        frameWidth,
        frameHeight,
        sharpness: liveFrame.detection.sharpness,
        fingerprintAt: (contour) => cardFingerprint(liveFrame.pixels, contour, frameWidth, frameHeight),
        canCapture,
      });
      setHoldStillProgress(capture ? 1 : canCapture ? cardTracker.holdStillProgress() : 0);
      if (capture) {
        void Haptics.selectionAsync().catch(() => {});
        if (capturesVideoFrames) {
          liveFrame.retain();
          queuedCardsRef.current.push({
            liveFrame,
            expectsDifferentCard: capture.expectsDifferentCard,
            scanTargetKey: targetKey?.() ?? "",
            context,
          });
          captureQueuedCard();
        } else {
          onCapture({ liveFrame: null, expectsDifferentCard: capture.expectsDifferentCard, context });
        }
      }
      return cardTracker.needsFastObservation() ? "fast" : "normal";
    },
    [captureQueuedCard, cardTracker],
  );

  const trackLiveCorners = useCallback(
    (corners: LiveCorners | null, liveFrame: LiveDetectedFrame | null): LiveDetectionCadence => {
      const { isActive: isTracking, tracksCards, isReady, capturesVideoFrames, captureContext, onCapture } =
        latestRef.current;
      if (!isTracking) return "normal";
      if (tracksCards) return liveFrame ? trackCard(corners, liveFrame) : "normal";
      const canCapture = isReady();
      const captures = poseTracker.update(corners, canCapture);
      setHoldStillProgress(captures ? 1 : canCapture ? poseTracker.holdStillProgress() : 0);
      if (captures) {
        const capturedFrame = capturesVideoFrames ? liveFrame : null;
        capturedFrame?.retain();
        onCapture({ liveFrame: capturedFrame, expectsDifferentCard: false, context: captureContext?.() ?? "" });
        return "normal";
      }
      return canCapture && poseTracker.isWaitingForStillCard() ? "fast" : "normal";
    },
    [poseTracker, trackCard],
  );

  return { trackLiveCorners, holdStillProgress };
}
