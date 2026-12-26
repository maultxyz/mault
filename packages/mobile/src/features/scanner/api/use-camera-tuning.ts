import { type RefObject, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { type CameraDevice, type CameraRef, VisionCamera } from "react-native-vision-camera";
import { useCameraToolsEnabled } from "@/features/scanner/api/use-camera-tools-enabled";
import {
  readCameraTuning,
  saveCameraTuning,
  subscribeToCameraTuning,
} from "@/features/scanner/lib/camera-tuning-store";
import {
  CAMERA_FOCUS_POINT_CENTER,
  CAMERA_ZOOM_MAX,
  CAMERA_ZOOM_NEUTRAL,
  DEFAULT_CAMERA_TUNING,
} from "@/lib/constants/scanner";
import type { CameraTuning } from "@/lib/interfaces/scanner";

export function useCameraTuning(
  device: CameraDevice | undefined,
  cameraRef: RefObject<CameraRef | null>,
): CameraTuning {
  const isEnabled = useCameraToolsEnabled();
  const tuningByDeviceId = useSyncExternalStore(subscribeToCameraTuning, readCameraTuning);
  const deviceId = device?.id;
  const saved = (deviceId ? tuningByDeviceId[deviceId] : undefined) ?? DEFAULT_CAMERA_TUNING;
  const [cameraStartCount, setCameraStartCount] = useState(0);
  const [refocusCount, setRefocusCount] = useState(0);
  const [isFocusing, setIsFocusing] = useState(false);
  const [hasFocusFailed, setHasFocusFailed] = useState(false);
  const hasLockedFocusRef = useRef(false);

  const minimumZoom = device?.minZoom ?? CAMERA_ZOOM_NEUTRAL;
  const maximumZoom = Math.max(minimumZoom, Math.min(device?.maxZoom ?? CAMERA_ZOOM_NEUTRAL, CAMERA_ZOOM_MAX));
  const clampZoom = (zoom: number) => Math.min(maximumZoom, Math.max(minimumZoom, zoom));
  const canZoom = isEnabled && maximumZoom > minimumZoom;
  const supportsLensPosition = !!device?.supportsFocusLocking;
  const canLockFocus = isEnabled && (supportsLensPosition || !!device?.supportsFocusMetering);
  const isFocusLocked = canLockFocus && saved.isFocusLocked;
  const lensPosition = supportsLensPosition ? saved.lensPosition : null;

  useEffect(() => {
    const controller = cameraRef.current?.controller;
    if (!controller || !deviceId || cameraStartCount === 0) return;
    if (!isFocusLocked && !hasLockedFocusRef.current) return;
    let isCurrent = true;
    const applyFocus = async () => {
      if (!isFocusLocked) {
        hasLockedFocusRef.current = false;
        await controller.resetFocus();
        return;
      }
      hasLockedFocusRef.current = true;
      if (lensPosition !== null) {
        await controller.setFocusLocked(lensPosition);
        return;
      }
      await controller.focusTo(
        VisionCamera.createNormalizedMeteringPoint(CAMERA_FOCUS_POINT_CENTER, CAMERA_FOCUS_POINT_CENTER),
        { modes: ["AF"], responsiveness: "snappy", adaptiveness: "locked", autoResetAfter: null },
      );
      if (isCurrent && supportsLensPosition)
        saveCameraTuning(deviceId, { lensPosition: controller.lensPosition });
    };
    setHasFocusFailed(false);
    setIsFocusing(isFocusLocked && lensPosition === null);
    applyFocus()
      .catch((error: unknown) => {
        console.warn("Camera focus failed", error);
        if (isCurrent) setHasFocusFailed(true);
      })
      .finally(() => {
        if (isCurrent) setIsFocusing(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [cameraRef, cameraStartCount, deviceId, isFocusLocked, lensPosition, refocusCount, supportsLensPosition]);

  const onCameraStarted = useCallback(() => {
    hasLockedFocusRef.current = false;
    setCameraStartCount((count) => count + 1);
  }, []);

  return {
    isAvailable: canZoom || canLockFocus,
    appliedZoom: canZoom && saved.zoom !== null ? clampZoom(saved.zoom) : undefined,
    zoom: clampZoom(saved.zoom ?? CAMERA_ZOOM_NEUTRAL),
    minimumZoom,
    maximumZoom,
    canZoom,
    canLockFocus,
    isFocusLocked,
    isFocusing,
    hasFocusFailed,
    lensPosition,
    setZoom: (zoom) => {
      if (deviceId) saveCameraTuning(deviceId, { zoom: clampZoom(zoom) });
    },
    setFocusLocked: (isLocked) => {
      if (deviceId) saveCameraTuning(deviceId, { isFocusLocked: isLocked, lensPosition: null });
    },
    setLensPosition: (position) => {
      if (deviceId) saveCameraTuning(deviceId, { isFocusLocked: true, lensPosition: position });
    },
    focusAgain: () => {
      if (deviceId) saveCameraTuning(deviceId, { isFocusLocked: true, lensPosition: null });
      setRefocusCount((count) => count + 1);
    },
    onCameraStarted,
  };
}
