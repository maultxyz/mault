import { drawVideoFrame, liveScanFrameSize } from "@/features/scanner/lib/canvas-fit";
import { drawPiRelayFrame } from "@/features/scanner/lib/pi-camera";

export function drawCardScanFrame(video: HTMLVideoElement, target: HTMLCanvasElement): boolean {
  if (drawPiRelayFrame(video.srcObject as MediaStream | null, target)) return true;
  if (video.readyState < video.HAVE_CURRENT_DATA || !video.videoWidth || !video.videoHeight) return false;
  const { width, height } = liveScanFrameSize(video.videoWidth, video.videoHeight);
  if (target.width !== width) target.width = width;
  if (target.height !== height) target.height = height;
  const context = target.getContext("2d");
  if (!context) return false;
  drawVideoFrame(context, video, false);
  return true;
}
