import { drawScanRegionMask } from "@/features/scanner/lib/card-detection";
import { getDefaultCardContour } from "@magic-vault/shared";
import {
  fitCanvasesToContainer,
  observeContainerResize,
} from "@/features/scanner/lib/canvas-fit";
import type { ScanRegion } from "@magic-vault/shared";
import { startVideoPreviewLoop } from "@/features/scanner/lib/video-preview-loop";
import type { VideoPreviewLoop } from "@/lib/interfaces/scanner";
import { useEffect, useRef } from "react";

function drawRegion(
  canvas: HTMLCanvasElement | null,
  region: ScanRegion,
): void {
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx || !canvas.width || !canvas.height) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawScanRegionMask(
    ctx,
    getDefaultCardContour(canvas.width, canvas.height, region),
  );
}

export function useVideoCanvasPreview(
  stream: MediaStream | null,
  scanRegion: ScanRegion,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const scanRegionRef = useRef(scanRegion);
  scanRegionRef.current = scanRegion;

  useEffect(() => {
    if (!stream) return;

    let cancelled = false;
    let stopObservingResize: () => void = () => {};
    const video = videoRef.current;
    if (!video) return;

    video.srcObject = stream;

    let previewLoop: VideoPreviewLoop | null = null;
    const drawPreviewFrame = () => {
      displayCanvasRef.current?.getContext("2d")?.drawImage(video, 0, 0);
      return true;
    };

    (async () => {
      try {
        await video.play();
        if (cancelled) return;

        const { videoWidth, videoHeight } = video;
        for (const ref of [displayCanvasRef, overlayCanvasRef]) {
          if (ref.current) {
            ref.current.width = videoWidth;
            ref.current.height = videoHeight;
          }
        }

        const fit = () =>
          fitCanvasesToContainer(
            [displayCanvasRef.current, overlayCanvasRef.current],
            videoWidth,
            videoHeight,
            false,
          );
        fit();
        stopObservingResize = observeContainerResize(
          displayCanvasRef.current,
          fit,
        );

        drawRegion(overlayCanvasRef.current, scanRegionRef.current);
        previewLoop = startVideoPreviewLoop({
          video,
          drawFrame: drawPreviewFrame,
          isForeground: () => true,
        });
      } catch {}
    })();

    return () => {
      cancelled = true;
      stopObservingResize();
      previewLoop?.stop();
      video.srcObject = null;
    };
  }, [stream]);

  const { coverage, offsetX, offsetY } = scanRegion;
  useEffect(() => {
    drawRegion(overlayCanvasRef.current, { coverage, offsetX, offsetY });
  }, [coverage, offsetX, offsetY]);

  return { videoRef, displayCanvasRef, overlayCanvasRef };
}
