import type { CameraAccessState } from "@/lib/interfaces/mobile-setup";
import { useEffect, useState } from "react";

function cameraAccessFromPermissionState(state: PermissionState): CameraAccessState {
  if (state === "granted") return "granted";
  if (state === "denied") return "denied";
  return "unknown";
}

export function useCameraAccess() {
  const [cameraAccess, setCameraAccess] = useState<CameraAccessState>("unknown");
  const [isRequestingCameraAccess, setIsRequestingCameraAccess] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    navigator.permissions
      ?.query({ name: "camera" as PermissionName })
      .then((status) => {
        if (!isCancelled) setCameraAccess(cameraAccessFromPermissionState(status.state));
      })
      .catch(() => {});
    return () => {
      isCancelled = true;
    };
  }, []);

  const requestCameraAccess = async () => {
    setIsRequestingCameraAccess(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      for (const track of stream.getTracks()) track.stop();
      setCameraAccess("granted");
    } catch (error) {
      setCameraAccess(error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "unknown");
    } finally {
      setIsRequestingCameraAccess(false);
    }
  };

  return { cameraAccess, isRequestingCameraAccess, requestCameraAccess };
}
