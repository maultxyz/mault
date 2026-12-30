import { listCameras } from "@/features/scanner/lib/camera-choice";
import type { CameraOptions } from "@/lib/interfaces/scanner";
import { useEffect, useState } from "react";

export function useCameraOptions(stream: MediaStream | null): CameraOptions {
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  useEffect(() => {
    if (!stream) return;
    let isCurrent = true;
    void listCameras().then((found) => {
      if (isCurrent) setCameras(found);
    });
    return () => {
      isCurrent = false;
    };
  }, [stream]);
  return { cameras, activeCameraId: stream?.getVideoTracks()[0]?.getSettings().deviceId ?? null };
}
