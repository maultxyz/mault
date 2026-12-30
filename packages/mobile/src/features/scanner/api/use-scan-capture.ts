import { useQuery } from "@tanstack/react-query";
import { type RefObject, useCallback } from "react";
import { type CameraRef, usePhotoOutput } from "react-native-vision-camera";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useLiveFrameSource } from "@/features/scanner/api/use-live-frame-source";
import { captureFrame, liveImageToCapturedFrame } from "@/features/scanner/lib/frame";
import { useActiveOrgId } from "@/hooks/use-org";
import {
  CAPTURE_TARGET_RESOLUTION,
  LIVE_FRAME_TARGET_RESOLUTION,
  SCAN_FRAME_TARGET_RESOLUTION,
} from "@/lib/constants/scanner";
import type { ScanCaptureSource } from "@/lib/interfaces/scanner";

export function useScanCapture(cameraRef: RefObject<CameraRef | null>): ScanCaptureSource {
  const photoOutput = usePhotoOutput({
    targetResolution: CAPTURE_TARGET_RESOLUTION,
    qualityPrioritization: "speed",
  });
  const { data: billing } = useQuery(billingQueryOptions(useActiveOrgId()));
  const capturesVideoFrames = billing?.featureFlags?.phoneVideoFrameCapture === true;
  const { liveFrameOutput, grabLiveFrame } = useLiveFrameSource(
    cameraRef,
    capturesVideoFrames ? SCAN_FRAME_TARGET_RESOLUTION : LIVE_FRAME_TARGET_RESOLUTION,
  );
  const capture = useCallback(
    async () =>
      capturesVideoFrames
        ? liveImageToCapturedFrame(await grabLiveFrame(), null)
        : captureFrame(photoOutput),
    [capturesVideoFrames, grabLiveFrame, photoOutput],
  );
  return { photoOutput, liveFrameOutput, grabLiveFrame, capture, capturesVideoFrames };
}
