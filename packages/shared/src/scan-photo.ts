import { FULL_RESOLUTION_SCAN_PHOTO_MAX_EDGE } from "./constants/scan-photo.constant";
import type { ScanOrientation } from "./interfaces/scan-identify.interface";
import type { CardContour, Point } from "./interfaces/scanner.interface";
import type { RgbaImage } from "./interfaces/vision-model.interface";
import { dewarpRgba, rotateRgba180 } from "./vision";

function edgeLength(from: Point, to: Point): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

export function fullResolutionScanPhotoSize(contour: CardContour): { width: number; height: number } {
  const width = (edgeLength(contour.topLeft, contour.topRight) + edgeLength(contour.bottomLeft, contour.bottomRight)) / 2;
  const height = (edgeLength(contour.topLeft, contour.bottomLeft) + edgeLength(contour.topRight, contour.bottomRight)) / 2;
  const scale = Math.min(1, FULL_RESOLUTION_SCAN_PHOTO_MAX_EDGE / Math.max(width, height, 1));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function fullResolutionScanPhoto(
  source: RgbaImage,
  contour: CardContour,
  orientation: ScanOrientation,
): RgbaImage {
  const { width, height } = fullResolutionScanPhotoSize(contour);
  const photo = dewarpRgba(source, contour, width, height);
  return orientation === "rotated" ? rotateRgba180(photo) : photo;
}

export function savesFullResolutionScanPhotos(
  isFlagOn: boolean,
  hasBusinessTools: boolean,
  isSettingOn: boolean | undefined,
): boolean {
  return isFlagOn && hasBusinessTools && isSettingOn === true;
}
