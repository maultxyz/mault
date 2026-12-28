import { useEffect, useState } from "react";
import { piHostCameraReconnectDelayMs } from "@magic-vault/shared";
import { linkedPiCameraSocketUrl } from "@/features/calibration/api/linked-pi-camera";

export function useLinkedPiCameraFrames(hostGuid: string | null, cameraId: string | null, isActive: boolean): string | null {
  const [imageUri, setImageUri] = useState<string | null>(null);

  useEffect(() => {
    if (!hostGuid || !isActive) return;
    let isCancelled = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let failedConnects = 0;
    const connect = async () => {
      const url = await linkedPiCameraSocketUrl(hostGuid, cameraId).catch(() => null);
      if (isCancelled || !url) return;
      const next = new WebSocket(url);
      socket = next;
      let hasOpened = false;
      next.onopen = () => {
        hasOpened = true;
        failedConnects = 0;
      };
      next.onmessage = (event) => {
        if (!isCancelled && typeof event.data === "string") setImageUri(`data:image/jpeg;base64,${event.data}`);
      };
      next.onclose = (event) => {
        if (isCancelled || socket !== next) return;
        if (!hasOpened) failedConnects += 1;
        const delay = piHostCameraReconnectDelayMs(event.code ?? 0, failedConnects);
        if (delay !== null) reconnectTimer = setTimeout(() => void connect(), delay);
      };
    };
    void connect();
    return () => {
      isCancelled = true;
      clearTimeout(reconnectTimer);
      socket?.close();
      setImageUri(null);
    };
  }, [hostGuid, cameraId, isActive]);

  return imageUri;
}
