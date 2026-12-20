import { fitFrameToContainer } from "@/features/calibration/lib/scan-region-geometry";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  FrameSize,
  UseCameraFrameCanvasOptions,
} from "@/lib/interfaces/calibration";

export function useCameraFrameCanvas({
  stream,
  phonePhotoUrl,
  flipCamera,
}: UseCameraFrameCanvasOptions) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef(0);
  const flipCameraRef = useRef(flipCamera);
  flipCameraRef.current = flipCamera;
  const [videoSize, setVideoSize] = useState<FrameSize | null>(null);
  const [phonePhotoSize, setPhonePhotoSize] = useState<FrameSize | null>(null);

  const drawCurrentFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!video || !canvas || !context) return;
    if (!video.srcObject || video.readyState < video.HAVE_ENOUGH_DATA) return;
    const { videoWidth, videoHeight } = video;
    context.save();
    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate(flipCameraRef.current ? (3 * Math.PI) / 2 : Math.PI / 2);
    context.drawImage(
      video,
      -videoWidth / 2,
      -videoHeight / 2,
      videoWidth,
      videoHeight,
    );
    context.restore();
  }, []);

  useEffect(() => {
    if (!stream) return;
    let cancelled = false;
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;

    (async () => {
      try {
        await video.play();
        if (cancelled) return;

        const { videoWidth, videoHeight } = video;
        setVideoSize({ width: videoWidth, height: videoHeight });

        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = videoHeight;
          canvas.height = videoWidth;
        }

        const frame = frameRef.current;
        const container = frame?.parentElement;
        if (container && frame && canvas) {
          fitFrameToContainer(frame, container, canvas.width, canvas.height);
        }

        const loop = () => {
          drawCurrentFrame();
          rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);
      } catch {}
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      video.srcObject = null;
    };
  }, [stream, drawCurrentFrame]);

  useEffect(() => {
    const frame = frameRef.current;
    const container = frame?.parentElement;
    const canvas = canvasRef.current;
    if (!frame || !container || !canvas) return;
    const observer = new ResizeObserver(() => {
      if (canvas.width === 0 || container.clientWidth === 0) return;
      fitFrameToContainer(frame, container, canvas.width, canvas.height);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!phonePhotoUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.drawImage(img, 0, 0);
      setPhonePhotoSize({ width: img.naturalWidth, height: img.naturalHeight });

      const frame = frameRef.current;
      const container = frame?.parentElement;
      if (container && frame) {
        fitFrameToContainer(frame, container, canvas.width, canvas.height);
      }
    };
    img.src = phonePhotoUrl;

    return () => {
      cancelled = true;
    };
  }, [phonePhotoUrl]);

  return {
    videoRef,
    frameRef,
    canvasRef,
    videoSize,
    phonePhotoSize,
    drawCurrentFrame,
  };
}
