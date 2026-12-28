import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { releaseCanvases } from "@/features/scanner/lib/scan-canvas";
import { stopMediaStream } from "@/features/scanner/lib/camera-stream";
import { acquireStorageScanStream } from "@/features/storage/api/use-scan-cards";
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
}: CardScanCameraProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraFailed, setCameraFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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
  }, []);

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
          {!stream && (
            <IconLoader2 className="absolute top-1/2 left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 animate-spin text-white motion-reduce:animate-none" />
          )}
        </div>
      )}
      <Button type="button" className="w-full" disabled={!stream || !canScan || isScanning} onClick={scan}>
        {isScanning ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconCamera />}
        {scanLabel}
      </Button>
    </>
  );
}
