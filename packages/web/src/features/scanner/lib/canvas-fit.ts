import { LIVE_SCAN_FRAME_MAX_EDGE } from "@/lib/constants/scanner";

export function fitCanvasesToContainer(
  canvases: (HTMLCanvasElement | HTMLImageElement | null)[],
  videoWidth: number,
  videoHeight: number,
  rotated: boolean,
  fit: "cover" | "contain" = "cover",
) {
  const container = canvases[0]?.parentElement;
  if (!container || !videoWidth || !videoHeight) return;
  const cw = container.clientWidth;
  const ch = container.clientHeight;
  const scaleToFit = fit === "contain" ? Math.min : Math.max;
  const scale = rotated
    ? scaleToFit(cw / videoHeight, ch / videoWidth)
    : scaleToFit(cw / videoWidth, ch / videoHeight);
  const cssW = Math.round(videoWidth * scale);
  const cssH = Math.round(videoHeight * scale);
  for (const canvas of canvases) {
    if (!canvas) continue;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.style.left = `${(cw - cssW) / 2}px`;
    canvas.style.top = `${(ch - cssH) / 2}px`;
  }
}

export function observeContainerResize(
  canvas: HTMLCanvasElement | HTMLImageElement | null,
  onResize: () => void,
): () => void {
  const container = canvas?.parentElement;
  if (!container) return () => {};
  const observer = new ResizeObserver(onResize);
  observer.observe(container);
  return () => observer.disconnect();
}

export function liveScanFrameSize(videoWidth: number, videoHeight: number) {
  const scale = Math.min(1, LIVE_SCAN_FRAME_MAX_EDGE / Math.max(videoWidth, videoHeight));
  return {
    width: Math.round(videoWidth * scale),
    height: Math.round(videoHeight * scale),
  };
}

export function drawVideoFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  flipped: boolean,
) {
  const { width, height } = ctx.canvas;
  if (!flipped) {
    ctx.drawImage(video, 0, 0, width, height);
    return;
  }
  ctx.save();
  ctx.translate(width, height);
  ctx.rotate(Math.PI);
  ctx.drawImage(video, 0, 0, width, height);
  ctx.restore();
}

export function drawFullResolutionVideoFrame(
  target: HTMLCanvasElement,
  video: HTMLVideoElement,
  liveFrame: HTMLCanvasElement,
  flipped: boolean,
): HTMLCanvasElement | null {
  const { videoWidth, videoHeight } = video;
  if (video.readyState < video.HAVE_CURRENT_DATA || videoWidth <= liveFrame.width) return null;
  if (target.width !== videoWidth) target.width = videoWidth;
  if (target.height !== videoHeight) target.height = videoHeight;
  const ctx = target.getContext("2d");
  if (!ctx) return null;
  drawVideoFrame(ctx, video, flipped);
  return target;
}
