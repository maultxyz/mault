import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { useAutoCardCapture } from "@/features/scanner/api/use-auto-card-capture";
import { useCameraOptions } from "@/features/scanner/api/use-camera-options";
import { useCameraTorch } from "@/features/scanner/api/use-camera-torch";
import { CameraOverlayControls } from "@/features/scanner/components/camera-overlay-controls";
import { saveChosenCameraId } from "@/features/scanner/lib/camera-choice";
import { releaseCanvases } from "@/features/scanner/lib/scan-canvas";
import { stopMediaStream } from "@/features/scanner/lib/camera-stream";
import { acquireStorageScanStream } from "@/features/storage/api/use-scan-cards";
import { usePiHost } from "@/hooks/use-pi-host";
import type { CardScanCameraProps } from "@/lib/interfaces/storage";
import { cn } from "@/lib/utils";
import { IconCamera, IconLoader2 } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

export function CardScanCamera({
  canScan,
  isScanning,
  scanLabel,
  cameraFailedMessage,
  videoClassName,
  onScan,
  automatic,
}: CardScanCameraProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [cameraChangeCount, setCameraChangeCount] = useState(0);
  const piHost = usePiHost();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const outlineCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const torch = useCameraTorch(videoRef, !!stream);
  const { cameras, activeCameraId } = useCameraOptions(piHost ? null : stream);
  const { isDetectionUnavailable } = useAutoCardCapture({
    stream,
    isEnabled: canScan,
    canCapture: automatic.canCapture,
    getVideo: () => videoRef.current,
    getOutlineCanvas: () => outlineCanvasRef.current,
    onCapture: (card) => automatic.onCapture(card),
  });
  const detectsCards = !isDetectionUnavailable;
  const showsScanButton = !detectsCards || automatic.offersScanAgain;

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    let acquired: MediaStream | null = null;
    acquireStorageScanStream(controller.signal)
      .then((next) => {
        if (cancelled) {
          stopMediaStream(next);
          return;
        }
        acquired = next;
        setStream(next);
      })
      .catch(() => {
        if (!cancelled) setCameraFailed(true);
      });
    return () => {
      controller.abort();
      cancelled = true;
      stopMediaStream(acquired);
      releaseCanvases([canvasRef.current]);
      canvasRef.current = null;
    };
  }, [cameraChangeCount]);

  const selectCamera = (cameraId: string) => {
    saveChosenCameraId(cameraId);
    setStream(null);
    setCameraChangeCount((count) => count + 1);
  };

  const attachVideo = (video: HTMLVideoElement | null) => {
    videoRef.current = video;
    if (video && stream && video.srcObject !== stream) {
      video.srcObject = stream;
      void video.play().catch(() => {});
    }
  };

  const scan = () => {
    const video = videoRef.current;
    if (!video) return;
    canvasRef.current ??= document.createElement("canvas");
    onScan(video, canvasRef.current);
  };

  return (
    <>
      {cameraFailed ? (
        <Callout variant="error">{cameraFailedMessage}</Callout>
      ) : (
        <div className={cn("relative w-full overflow-hidden rounded-lg bg-black", videoClassName)}>
          <video ref={attachVideo} autoPlay muted playsInline className="size-full object-cover" />
          {detectsCards && (
            <canvas
              ref={outlineCanvasRef}
              aria-hidden
              className="pointer-events-none absolute inset-0 size-full object-cover"
            />
          )}
          {stream && (
            <CameraOverlayControls
              torch={torch}
              cameras={cameras}
              activeCameraId={activeCameraId}
              onSelectCamera={selectCamera}
            />
          )}
          {!stream && (
            <IconLoader2 className="absolute top-1/2 left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 animate-spin text-white motion-reduce:animate-none" />
          )}
        </div>
      )}
      {showsScanButton && (
        <Button type="button" className="w-full" disabled={!stream || !canScan || isScanning} onClick={scan}>
          {isScanning ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconCamera />}
          {detectsCards ? automatic.scanAgainLabel : scanLabel}
        </Button>
      )}
    </>
  );
}
