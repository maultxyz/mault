import { rotateCanvas180 } from "@/features/scanner/lib/milo-client";
import { dewarpCard } from "@/features/scanner/lib/perspective-warp";
import { releaseCanvases } from "@/features/scanner/lib/scan-canvas";
import {
  FULL_RESOLUTION_SCAN_PHOTO_JPEG_QUALITY,
  fullResolutionScanPhotoSize,
  type CardContour,
  type Point,
  type ScanOrientation,
} from "@magic-vault/shared";

export function scaleCardContour(contour: CardContour, scaleX: number, scaleY: number): CardContour {
  const scale = ({ x, y }: Point): Point => ({ x: x * scaleX, y: y * scaleY });
  return {
    topLeft: scale(contour.topLeft),
    topRight: scale(contour.topRight),
    bottomRight: scale(contour.bottomRight),
    bottomLeft: scale(contour.bottomLeft),
  };
}

export function fullResolutionScanPhotoDataUrl(
  liveFrame: HTMLCanvasElement,
  fullResolutionFrame: HTMLCanvasElement | null,
  liveContour: CardContour,
  orientation: ScanOrientation,
): string {
  const frame = fullResolutionFrame ?? liveFrame;
  const contour = fullResolutionFrame
    ? scaleCardContour(
        liveContour,
        fullResolutionFrame.width / liveFrame.width,
        fullResolutionFrame.height / liveFrame.height,
      )
    : liveContour;
  const { width, height } = fullResolutionScanPhotoSize(contour);
  const upright = dewarpCard(frame, contour, width, height);
  const oriented = orientation === "rotated" ? rotateCanvas180(upright) : upright;
  const dataUrl = oriented.toDataURL("image/jpeg", FULL_RESOLUTION_SCAN_PHOTO_JPEG_QUALITY);
  releaseCanvases([upright, oriented]);
  return dataUrl;
}
