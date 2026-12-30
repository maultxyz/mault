import { assertHardwareAllowedWhileImpersonating } from "@/lib/auth/impersonation";
import {
  CAMERA_IDEAL_HEIGHT,
  CAMERA_IDEAL_WIDTH,
} from "@/lib/constants/scanner";
import type { PhoneLocalCameraStatus } from "@/lib/interfaces/scanner";
import { useCallback, useEffect, useRef, useState } from "react";
import { listCameras, readChosenCameraId, saveChosenCameraId } from "@/features/scanner/lib/camera-choice";
import {
  getUserMediaWhenCameraIsReleased,
  stopMediaStream,
} from "@/features/scanner/lib/camera-stream";

function openCamera(deviceId: string | null): Promise<MediaStream> {
  assertHardwareAllowedWhileImpersonating();
  return getUserMediaWhenCameraIsReleased({
    video: {
      ...(deviceId
        ? { deviceId: { exact: deviceId } }
        : { facingMode: "environment" }),
      width: { ideal: CAMERA_IDEAL_WIDTH },
      height: { ideal: CAMERA_IDEAL_HEIGHT },
    },
  });
}

export function usePhoneLocalCamera() {
  const [status, setStatus] = useState<PhoneLocalCameraStatus>("requesting-camera");
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const cancelledRef = useRef(false);
  const requestIdRef = useRef(0);

  const requestCamera = useCallback(async (deviceId: string | null) => {
    const requestId = ++requestIdRef.current;
    stopMediaStream(localStreamRef.current);
    localStreamRef.current = null;
    setLocalStream(null);
    setErrorMessage("");
    setStatus("requesting-camera");
    try {
      let stream: MediaStream;
      try {
        stream = await openCamera(deviceId);
      } catch (err) {
        if (!deviceId) throw err;
        saveChosenCameraId(null);
        stream = await openCamera(null);
      }
      if (cancelledRef.current || requestId !== requestIdRef.current) {
        stopMediaStream(stream);
        return;
      }
      localStreamRef.current = stream;
      setLocalStream(stream);
      setActiveDeviceId(
        stream.getVideoTracks()[0]?.getSettings().deviceId ?? deviceId,
      );
      setStatus("ready");
      const inputs = await listCameras();
      if (!cancelledRef.current && requestId === requestIdRef.current) {
        setCameras(inputs);
      }
    } catch (err) {
      if (cancelledRef.current || requestId !== requestIdRef.current) return;
      setErrorMessage(err instanceof Error ? err.message : String(err));
      setStatus("camera-error");
    }
  }, []);

  const switchCamera = useCallback(
    (deviceId: string) => {
      saveChosenCameraId(deviceId);
      void requestCamera(deviceId);
    },
    [requestCamera],
  );

  const disconnect = useCallback(() => {
    requestIdRef.current++;
    stopMediaStream(localStreamRef.current);
    localStreamRef.current = null;
    setLocalStream(null);
    setStatus("disconnected");
  }, []);

  const reconnect = useCallback(() => {
    void requestCamera(readChosenCameraId());
  }, [requestCamera]);

  useEffect(() => {
    cancelledRef.current = false;
    void requestCamera(readChosenCameraId());

    return () => {
      cancelledRef.current = true;
      stopMediaStream(localStreamRef.current);
      localStreamRef.current = null;
    };
  }, [requestCamera]);

  return {
    status,
    localStream,
    errorMessage,
    cameras,
    activeDeviceId,
    switchCamera,
    disconnect,
    reconnect,
  };
}
