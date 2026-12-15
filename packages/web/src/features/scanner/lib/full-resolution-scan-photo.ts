import { rotateCanvas180 } from "@/features/scanner/lib/milo-client";
import { dewarpCard } from "@/features/scanner/lib/perspective-warp";
import { releaseCanvases } from "@/features/scanner/lib/scan-canvas";
import {
  FULL_RESOLUTION_SCAN_PHOTO_JPEG_QUALITY,
  fullResolutionScanPhotoSize,
  type CardContour,
  type ScanOrientation,
} from "@magic-vault/shared";

export function fullResolutionScanPhotoDataUrl(
  frame: HTMLCanvasElement,
  contour: CardContour,
  orientation: ScanOrientation,
): string {
  const { width, height } = fullResolutionScanPhotoSize(contour);
  const upright = dewarpCard(frame, contour, width, height);
  const oriented = orientation === "rotated" ? rotateCanvas180(upright) : upright;
  const dataUrl = oriented.toDataURL("image/jpeg", FULL_RESOLUTION_SCAN_PHOTO_JPEG_QUALITY);
  releaseCanvases([upright, oriented]);
  return dataUrl;
}
