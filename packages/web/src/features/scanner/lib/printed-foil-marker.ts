import {
  contourToPoints,
  detectPrintedFoilMarkerOnCard,
  printedFoilMarkerSourceBounds,
  type CardContour,
  type PrintedFoilMarkerDetection,
  type ScanOrientation,
} from "@magic-vault/shared";

export function detectPrintedFoilMarker(
  frame: HTMLCanvasElement,
  cardContour: CardContour | null,
  orientation: ScanOrientation,
  gameKey: string | undefined,
): PrintedFoilMarkerDetection | null {
  if (!cardContour) return null;
  const cardCorners = contourToPoints(cardContour);
  const bounds = printedFoilMarkerSourceBounds(cardCorners, orientation, gameKey);
  if (!bounds) return null;
  const left = Math.max(0, bounds.x);
  const top = Math.max(0, bounds.y);
  const right = Math.min(frame.width, bounds.x + bounds.width);
  const bottom = Math.min(frame.height, bounds.y + bounds.height);
  if (right <= left || bottom <= top) return null;
  const ctx = frame.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  return detectPrintedFoilMarkerOnCard(
    ctx.getImageData(left, top, right - left, bottom - top),
    cardCorners.map((point) => ({ x: point.x - left, y: point.y - top })),
    orientation,
    gameKey,
  );
}
